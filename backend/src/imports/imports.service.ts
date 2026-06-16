import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
import { Account } from '../entities/account.entity';
import { ImportBatch } from '../entities/import-batch.entity';
import { TransactionSplit } from '../entities/transaction-split.entity';
import { Transaction } from '../entities/transaction.entity';
import { ImportSummaryDto } from './dto/import-summary.dto';
import { CategorizationService } from './services/categorization.service';
import { NormalizedZkbTransaction, ZkbCsvParser } from './zkb/zkb-csv.parser';

const ZKB_SOURCE = 'ZKB';
const DEFAULT_ZKB_ACCOUNT_NAME = 'ZKB Account';
const DEFAULT_OWNER_ID = '10d72077-1f1e-45ff-9f02-2b5a77fdc4c0';

@Injectable()
export class ImportsService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly categorizationService: CategorizationService,
    private readonly zkbCsvParser: ZkbCsvParser,
    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
    @InjectRepository(ImportBatch)
    private readonly importBatchRepository: Repository<ImportBatch>,
    @InjectRepository(Transaction)
    private readonly transactionRepository: Repository<Transaction>,
    @InjectRepository(TransactionSplit)
    private readonly transactionSplitRepository: Repository<TransactionSplit>,
  ) {}

  async importZkbCsv(file: Express.Multer.File): Promise<ImportSummaryDto> {
    const parsedTransactions = await this.zkbCsvParser.parse(file.buffer);
    const fileSha256 = this.sha256(file.buffer);

    const importBatch = this.importBatchRepository.create({
      source: ZKB_SOURCE,
      originalFileName: file.originalname,
      fileSha256,
      status: 'pending',
      rowsProcessed: parsedTransactions.length,
    });

    return this.dataSource.transaction(async (manager) => {
      const savedImportBatch = await manager.save(ImportBatch, importBatch);
      const account = await this.findOrCreateDefaultZkbAccount(manager);
      const rules = await this.categorizationService.getEnabledRules(
        ZKB_SOURCE,
        manager,
      );

      const candidateResult = this.toTransactionCandidates(
        parsedTransactions,
        savedImportBatch,
        account,
      );
      const candidateTransactions = candidateResult.transactions;

      const existingHashes = new Set(
        (
          await manager.find(Transaction, {
            where: {
              importIdentityHash: In(
                candidateTransactions.map(
                  (transaction) => transaction.importIdentityHash,
                ),
              ),
            },
            select: {
              importIdentityHash: true,
            },
          })
        ).map((transaction) => transaction.importIdentityHash),
      );

      const newTransactions = candidateTransactions.filter(
        (transaction) => !existingHashes.has(transaction.importIdentityHash),
      );
      const duplicateTransactions = [
        ...candidateResult.internalDuplicates,
        ...candidateTransactions.filter((transaction) =>
          existingHashes.has(transaction.importIdentityHash),
        ),
      ];

      let autoCategorized = 0;
      let uncategorized = 0;
      let savedTransactions: Transaction[] = [];

      for (const transaction of newTransactions) {
        const categorization =
          this.categorizationService.categorizeTransaction(transaction, rules);

        if (categorization) {
          transaction.categoryId = categorization.categoryId;
          transaction.categorizationRuleId = categorization.ruleId;
          transaction.categorizationStatus = 'auto_rule';
          transaction.categorizationConfidence = 1;
          autoCategorized += 1;
        } else {
          transaction.categorizationStatus = 'uncategorized';
          uncategorized += 1;
        }
      }

      if (newTransactions.length > 0) {
        savedTransactions = await manager.save(Transaction, newTransactions);
        const splits = savedTransactions.map((transaction) =>
          this.transactionSplitRepository.create({
            transactionId: transaction.id,
            ownerId: DEFAULT_OWNER_ID,
            shareBps: 10000,
            amountMinor: transaction.amountMinor,
            currency: transaction.currency,
            splitType: 'personal',
            notes: 'Initial full allocation from import.',
          }),
        );
        await manager.save(TransactionSplit, splits);
      }

      savedImportBatch.status = 'completed';
      savedImportBatch.transactionsCreated = newTransactions.length;
      savedImportBatch.duplicatesSkipped = duplicateTransactions.length;
      savedImportBatch.autoCategorized = autoCategorized;
      savedImportBatch.uncategorized = uncategorized;

      const completedImportBatch = await manager.save(
        ImportBatch,
        savedImportBatch,
      );

      return {
        importId: completedImportBatch.id,
        rowsProcessed: completedImportBatch.rowsProcessed,
        transactionsCreated: completedImportBatch.transactionsCreated,
        duplicatesSkipped: completedImportBatch.duplicatesSkipped,
        autoCategorized: completedImportBatch.autoCategorized,
        uncategorized: completedImportBatch.uncategorized,
        createdTransactions: savedTransactions.map((transaction) =>
          this.toPreview(transaction),
        ),
        duplicateTransactions: duplicateTransactions.map((transaction) =>
          this.toPreview(transaction),
        ),
      };
    });
  }

  private async findOrCreateDefaultZkbAccount(
    manager: EntityManager,
  ): Promise<Account> {
    const existingAccount = await manager.findOne(Account, {
      where: {
        source: ZKB_SOURCE,
        name: DEFAULT_ZKB_ACCOUNT_NAME,
      },
    });

    if (existingAccount) {
      return existingAccount;
    }

    return manager.save(
      Account,
      this.accountRepository.create({
        source: ZKB_SOURCE,
        name: DEFAULT_ZKB_ACCOUNT_NAME,
        currency: 'CHF',
        ownerId: DEFAULT_OWNER_ID,
      }),
    );
  }

  private toTransactionCandidates(
    normalizedTransactions: NormalizedZkbTransaction[],
    importBatch: ImportBatch,
    account: Account,
  ): { transactions: Transaction[]; internalDuplicates: Transaction[] } {
    const baseHashes = normalizedTransactions.map((transaction) =>
      this.createTransactionHash(transaction, account),
    );
    const seenBaseHashes = new Set<string>();
    const transactions: Transaction[] = [];
    const internalDuplicates: Transaction[] = [];

    normalizedTransactions.forEach((transaction, index) => {
      const baseHash = baseHashes[index];
      const target = seenBaseHashes.has(baseHash)
        ? internalDuplicates
        : transactions;

      seenBaseHashes.add(baseHash);
      target.push(
        this.toTransactionEntity(transaction, importBatch, account, baseHash),
      );
    });

    return { transactions, internalDuplicates };
  }

  private toTransactionEntity(
    normalizedTransaction: NormalizedZkbTransaction,
    importBatch: ImportBatch,
    account: Account,
    importIdentityHash: string,
  ): Transaction {
    return this.transactionRepository.create({
      ...normalizedTransaction,
      importIdentityHash,
      source: ZKB_SOURCE,
      accountId: account.id,
      account,
      ownerId: DEFAULT_OWNER_ID,
      importBatchId: importBatch.id,
      importBatch,
      categoryId: null,
      category: null,
      categorizationRuleId: null,
      categorizationRule: null,
      categorizationConfidence: null,
      categorizationStatus: 'uncategorized',
    });
  }

  private createTransactionHash(
    transaction: NormalizedZkbTransaction,
    account: Account,
  ): string {
    return this.sha256(
      [
        ZKB_SOURCE,
        account.id,
        transaction.bookingDate,
        transaction.valueDate ?? '',
        transaction.amountMinor,
        transaction.currency,
        transaction.description,
        transaction.externalReference ?? '',
      ].join('|'),
    );
  }

  private sha256(value: Buffer | string): string {
    return createHash('sha256').update(value).digest('hex');
  }

  private toPreview(transaction: Transaction) {
    return {
      id: transaction.id,
      bookingDate: transaction.bookingDate,
      valueDate: transaction.valueDate,
      description: transaction.description,
      merchant: transaction.merchant,
      amountMinor: transaction.amountMinor,
      amount: transaction.amountMinor / 100,
      currency: transaction.currency,
      categorizationStatus: transaction.categorizationStatus,
      categoryId: transaction.categoryId,
    };
  }
}
