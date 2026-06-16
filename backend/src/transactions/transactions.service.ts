import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository, SelectQueryBuilder } from 'typeorm';
import { Category } from '../entities/category.entity';
import { Tag } from '../entities/tag.entity';
import { TransactionSplit } from '../entities/transaction-split.entity';
import { TransactionTag } from '../entities/transaction-tag.entity';
import { Transaction } from '../entities/transaction.entity';
import {
  TransactionResponseDto,
  UncategorizedSummaryDto,
} from './dto/transaction-response.dto';

type TransactionQuery = Record<string, string | undefined>;

@Injectable()
export class TransactionsService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    @InjectRepository(Tag)
    private readonly tagRepository: Repository<Tag>,
    @InjectRepository(Transaction)
    private readonly transactionRepository: Repository<Transaction>,
    @InjectRepository(TransactionSplit)
    private readonly transactionSplitRepository: Repository<TransactionSplit>,
    @InjectRepository(TransactionTag)
    private readonly transactionTagRepository: Repository<TransactionTag>,
  ) {}

  async list(query: TransactionQuery) {
    const limit = this.parseLimit(query.limit);
    const page = this.parsePage(query.page);

    const builder = this.transactionRepository
      .createQueryBuilder('tx')
      .leftJoinAndSelect('tx.category', 'category')
      .leftJoinAndSelect('tx.splits', 'splits')
      .leftJoinAndSelect('splits.owner', 'splitOwner')
      .leftJoinAndSelect('tx.transactionTags', 'transactionTags')
      .leftJoinAndSelect('transactionTags.tag', 'tag')
      .orderBy('tx.bookingDate', 'DESC')
      .addOrderBy('tx.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    this.applyFilters(builder, query);

    const [transactions, total] = await builder.getManyAndCount();

    return {
      items: transactions.map((transaction) => this.toResponse(transaction)),
      page,
      limit,
      total,
    };
  }

  async getUncategorized(limit: number): Promise<TransactionResponseDto[]> {
    const transactions = await this.transactionRepository.find({
      where: {
        categorizationStatus: 'uncategorized',
      },
      relations: {
        category: true,
        splits: { owner: true },
        transactionTags: { tag: true },
      },
      order: {
        bookingDate: 'DESC',
        createdAt: 'DESC',
      },
      take: limit,
    });

    return transactions.map((transaction) => this.toResponse(transaction));
  }

  async summary(query: TransactionQuery) {
    const builder = this.transactionRepository
      .createQueryBuilder('tx')
      .select('count(*)', 'count')
      .addSelect(
        'coalesce(sum(CASE WHEN tx.amountMinor > 0 THEN tx.amountMinor ELSE 0 END), 0)',
        'incomeMinor',
      )
      .addSelect(
        'coalesce(sum(CASE WHEN tx.amountMinor < 0 THEN -tx.amountMinor ELSE 0 END), 0)',
        'expensesMinor',
      )
      .addSelect('coalesce(sum(tx.amountMinor), 0)', 'netMinor');

    this.applyRequiredFilterJoins(builder, query);
    this.applyFilters(builder, query);

    const row = (await builder.getRawOne()) as
      | {
          count: string | number;
          incomeMinor: string | number;
          expensesMinor: string | number;
          netMinor: string | number;
        }
      | undefined;

    return this.toSummaryResponse({
      count: Number(row?.count ?? 0),
      incomeMinor: Number(row?.incomeMinor ?? 0),
      expensesMinor: Number(row?.expensesMinor ?? 0),
      netMinor: Number(row?.netMinor ?? 0),
    });
  }

  private toSummaryResponse(summary: {
    count: number;
    incomeMinor: number;
    expensesMinor: number;
    netMinor: number;
  }) {
    return {
      count: summary.count,
      incomeMinor: summary.incomeMinor,
      income: this.toMajor(summary.incomeMinor),
      expensesMinor: summary.expensesMinor,
      expenses: this.toMajor(summary.expensesMinor),
      netMinor: summary.netMinor,
      net: this.toMajor(summary.netMinor),
    };
  }

  async getUncategorizedSummary(limit: number): Promise<UncategorizedSummaryDto[]> {
    const rows = (await this.transactionRepository.query(
      `
        SELECT
          coalesce("merchant", "description") AS "merchantOrDescription",
          count(*) AS "count",
          sum("amountMinor") AS "amountMinor"
        FROM "transactions"
        WHERE "categorizationStatus" = 'uncategorized'
        GROUP BY coalesce("merchant", "description")
        ORDER BY count(*) DESC, abs(sum("amountMinor")) DESC
        LIMIT ?
      `,
      [limit],
    )) as Array<{
      merchantOrDescription: string;
      count: number;
      amountMinor: number;
    }>;

    return rows.map((row) => ({
      merchantOrDescription: row.merchantOrDescription,
      count: Number(row.count),
      amountMinor: Number(row.amountMinor),
      amount: this.toMajor(Number(row.amountMinor)),
    }));
  }

  async update(id: string, body: Record<string, unknown>) {
    const transaction = await this.getTransactionOrThrow(id);

    if (body.categoryId !== undefined) {
      transaction.categoryId = await this.parseCategoryId(body.categoryId);
      transaction.categorizationRuleId = null;
      transaction.categorizationConfidence = null;
      transaction.categorizationStatus =
        transaction.categoryId === null ? 'uncategorized' : 'manual';
    }

    if (body.ownerId !== undefined) {
      transaction.ownerId = this.parseNullableString(body.ownerId, 'ownerId');
    }

    if (body.merchant !== undefined) {
      transaction.merchant = this.parseNullableString(body.merchant, 'merchant');
    }

    if (body.paymentPurpose !== undefined) {
      transaction.paymentPurpose = this.parseNullableString(
        body.paymentPurpose,
        'paymentPurpose',
      );
    }

    if (body.details !== undefined) {
      transaction.details = this.parseNullableString(body.details, 'details');
    }

    const savedTransaction = await this.transactionRepository.save(transaction);
    return this.getTransactionResponse(savedTransaction.id);
  }

  async updateOwner(id: string, body: Record<string, unknown>) {
    if (body.ownerId === undefined) {
      throw new BadRequestException('ownerId is required.');
    }

    return this.update(id, { ownerId: body.ownerId });
  }

  async replaceSplits(id: string, body: Record<string, unknown>) {
    const transaction = await this.getTransactionOrThrow(id);

    if (!Array.isArray(body.splits)) {
      throw new BadRequestException('splits must be an array.');
    }

    const splits = body.splits.map((split, index) =>
      this.parseSplit(split, index, transaction.currency),
    );

    const total = splits.reduce((sum, split) => sum + split.amountMinor, 0);

    if (total !== transaction.amountMinor) {
      throw new BadRequestException(
        `Split total ${total} must equal transaction amount ${transaction.amountMinor}.`,
      );
    }

    await this.dataSource.transaction(async (manager) => {
      await manager.delete(TransactionSplit, { transactionId: id });
      await manager.save(
        TransactionSplit,
        splits.map((split) =>
          this.transactionSplitRepository.create({
            transactionId: id,
            ownerId: split.ownerId,
            shareBps: split.shareBps,
            amountMinor: split.amountMinor,
            currency: split.currency,
            splitType: split.splitType,
            notes: split.notes,
          }),
        ),
      );
    });

    return this.getTransactionResponse(id);
  }

  async replaceTags(id: string, body: Record<string, unknown>) {
    await this.getTransactionOrThrow(id);

    if (!Array.isArray(body.tagIds)) {
      throw new BadRequestException('tagIds must be an array.');
    }

    const tagIds = body.tagIds.map((tagId, index) =>
      this.parseString(tagId, `tagIds[${index}]`),
    );

    const uniqueTagIds = [...new Set(tagIds)];

    if (uniqueTagIds.length > 0) {
      const count = await this.tagRepository
        .createQueryBuilder('tag')
        .where('tag.id IN (:...tagIds)', { tagIds: uniqueTagIds })
        .getCount();

      if (count !== uniqueTagIds.length) {
        throw new BadRequestException('One or more tagIds do not exist.');
      }
    }

    await this.dataSource.transaction(async (manager) => {
      await manager.delete(TransactionTag, { transactionId: id });

      if (uniqueTagIds.length > 0) {
        await manager.save(
          TransactionTag,
          uniqueTagIds.map((tagId) =>
            this.transactionTagRepository.create({
              transactionId: id,
              tagId,
            }),
          ),
        );
      }
    });

    return this.getTransactionResponse(id);
  }

  async delete(id: string) {
    const transaction = await this.getTransactionOrThrow(id);

    await this.transactionRepository.remove(transaction);

    return {
      id,
      deleted: true,
    };
  }

  private applyFilters(
    builder: SelectQueryBuilder<Transaction>,
    query: TransactionQuery,
  ) {
    const alias = builder.alias;

    if (query.dateFrom) {
      builder.andWhere(`${alias}.bookingDate >= :dateFrom`, {
        dateFrom: query.dateFrom,
      });
    }

    if (query.dateTo) {
      builder.andWhere(`${alias}.bookingDate <= :dateTo`, {
        dateTo: query.dateTo,
      });
    }

    const periods = this.parseCsvList(query.periods);
    if (periods.length > 0) {
      builder.andWhere(
        `strftime('%Y-%m', ${alias}.bookingDate) IN (:...periods)`,
        { periods },
      );
    }

    if (query.year) {
      builder.andWhere(`strftime('%Y', ${alias}.bookingDate) = :year`, {
        year: query.year,
      });
    }

    const categoryIds = this.parseCsvList(query.categoryIds);
    if (categoryIds.length > 0) {
      builder.andWhere(`${alias}.categoryId IN (:...categoryIds)`, {
        categoryIds,
      });
    }

    if (query.categoryId) {
      builder.andWhere(`${alias}.categoryId = :categoryId`, {
        categoryId: query.categoryId,
      });
    }

    if (query.ownerId) {
      builder.andWhere(`${alias}.ownerId = :ownerId`, {
        ownerId: query.ownerId,
      });
    }

    if (query.memberId) {
      builder.andWhere(
        `(
          ${alias}.ownerId = :memberId
          OR EXISTS (
            SELECT 1
            FROM transaction_splits memberSplit
            WHERE memberSplit.transactionId = ${alias}.id
              AND memberSplit.ownerId = :memberId
          )
        )`,
        { memberId: query.memberId },
      );
    }

    if (query.categorizationStatus) {
      builder.andWhere(
        `${alias}.categorizationStatus = :categorizationStatus`,
        {
          categorizationStatus: query.categorizationStatus,
        },
      );
    }

    const categorizationStatuses = this.parseCsvList(query.categorizationStatuses);
    if (categorizationStatuses.length > 0) {
      builder.andWhere(
        `${alias}.categorizationStatus IN (:...categorizationStatuses)`,
        { categorizationStatuses },
      );
    }

    if (query.cashflowType === 'income') {
      builder.andWhere(`${alias}.amountMinor > 0`);
    }

    if (query.cashflowType === 'expense') {
      builder.andWhere(`${alias}.amountMinor < 0`);
    }

    if (query.search) {
      builder.andWhere(
        `
          (
            lower(${alias}.description) LIKE :search
            OR lower(coalesce(${alias}.merchant, '')) LIKE :search
            OR lower(coalesce(${alias}.paymentPurpose, '')) LIKE :search
            OR lower(coalesce(${alias}.details, '')) LIKE :search
          )
        `,
        { search: `%${query.search.toLowerCase()}%` },
      );
    }

    if (query.tagId) {
      builder.andWhere('tag.id = :tagId', { tagId: query.tagId });
    }
  }

  private applyRequiredFilterJoins(
    builder: SelectQueryBuilder<Transaction>,
    query: TransactionQuery,
  ) {
    if (query.tagId) {
      builder.innerJoin(`${builder.alias}.transactionTags`, 'transactionTags');
      builder.innerJoin('transactionTags.tag', 'tag');
    }
  }

  private async getTransactionResponse(id: string) {
    const transaction = await this.transactionRepository.findOne({
      where: { id },
      relations: {
        category: true,
        splits: { owner: true },
        transactionTags: { tag: true },
      },
    });

    if (!transaction) {
      throw new NotFoundException(`Transaction ${id} was not found.`);
    }

    return this.toResponse(transaction);
  }

  private async getTransactionOrThrow(id: string): Promise<Transaction> {
    const transaction = await this.transactionRepository.findOneBy({ id });

    if (!transaction) {
      throw new NotFoundException(`Transaction ${id} was not found.`);
    }

    return transaction;
  }

  private async parseCategoryId(value: unknown): Promise<string | null> {
    const categoryId = this.parseNullableString(value, 'categoryId');

    if (categoryId === null) {
      return null;
    }

    const exists = await this.categoryRepository.existsBy({ id: categoryId });

    if (!exists) {
      throw new BadRequestException(`Category ${categoryId} does not exist.`);
    }

    return categoryId;
  }

  private parseSplit(
    value: unknown,
    index: number,
    fallbackCurrency: string,
  ): {
    ownerId: string;
    shareBps: number | null;
    amountMinor: number;
    currency: string;
    splitType: string;
    notes: string | null;
  } {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      throw new BadRequestException(`splits[${index}] must be an object.`);
    }

    const split = value as Record<string, unknown>;

    return {
      ownerId: this.parseString(split.ownerId, `splits[${index}].ownerId`),
      shareBps:
        split.shareBps === undefined || split.shareBps === null
          ? null
          : this.parseInteger(split.shareBps, `splits[${index}].shareBps`),
      amountMinor: this.parseInteger(
        split.amountMinor,
        `splits[${index}].amountMinor`,
      ),
      currency:
        this.parseNullableString(split.currency, `splits[${index}].currency`) ??
        fallbackCurrency,
      splitType:
        this.parseNullableString(split.splitType, `splits[${index}].splitType`) ??
        'personal',
      notes: this.parseNullableString(split.notes, `splits[${index}].notes`),
    };
  }

  private toResponse(transaction: Transaction): TransactionResponseDto {
    return {
      id: transaction.id,
      bookingDate: transaction.bookingDate,
      valueDate: transaction.valueDate,
      description: transaction.description,
      merchant: transaction.merchant,
      amountMinor: transaction.amountMinor,
      amount: this.toMajor(transaction.amountMinor),
      currency: transaction.currency,
      balanceAfterMinor: transaction.balanceAfterMinor,
      balanceAfter:
        transaction.balanceAfterMinor === null
          ? null
          : this.toMajor(transaction.balanceAfterMinor),
      ownerId: transaction.ownerId,
      categoryId: transaction.categoryId,
      categoryName: transaction.category?.name ?? null,
      categoryColor: transaction.category?.color ?? null,
      categoryIcon: transaction.category?.icon ?? null,
      categorizationStatus: transaction.categorizationStatus,
      categorizationRuleId: transaction.categorizationRuleId,
      splits:
        transaction.splits?.map((split) => ({
          id: split.id,
          ownerId: split.ownerId,
          ownerName: split.owner?.displayName ?? null,
          shareBps: split.shareBps,
          amountMinor: split.amountMinor,
          amount: this.toMajor(split.amountMinor),
          currency: split.currency,
          splitType: split.splitType,
          notes: split.notes,
        })) ?? [],
      tags:
        transaction.transactionTags?.map((transactionTag) => ({
          id: transactionTag.tag.id,
          name: transactionTag.tag.name,
          color: transactionTag.tag.color,
          icon: transactionTag.tag.icon,
        })) ?? [],
    };
  }

  private parseLimit(value: string | undefined): number {
    const parsedValue = Number(value ?? 100);

    if (!Number.isInteger(parsedValue) || parsedValue < 1) {
      return 100;
    }

    return Math.min(parsedValue, 500);
  }

  private parsePage(value: string | undefined): number {
    const parsedValue = Number(value ?? 1);

    if (!Number.isInteger(parsedValue) || parsedValue < 1) {
      return 1;
    }

    return parsedValue;
  }

  private parseString(value: unknown, fieldName: string): string {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new BadRequestException(`${fieldName} must be a non-empty string.`);
    }

    return value.trim();
  }

  private parseCsvList(value: string | undefined): string[] {
    return (
      value
        ?.split(',')
        .map((item) => item.trim())
        .filter((item) => item.length > 0) ?? []
    );
  }

  private parseNullableString(value: unknown, fieldName: string): string | null {
    if (value === null) {
      return null;
    }

    if (typeof value !== 'string') {
      throw new BadRequestException(`${fieldName} must be a string or null.`);
    }

    return value.trim() || null;
  }

  private parseInteger(value: unknown, fieldName: string): number {
    if (typeof value !== 'number' || !Number.isInteger(value)) {
      throw new BadRequestException(`${fieldName} must be an integer.`);
    }

    return value;
  }

  private toMajor(amountMinor: number): number {
    return amountMinor / 100;
  }
}
