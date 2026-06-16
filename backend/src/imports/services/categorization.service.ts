import { Injectable } from '@nestjs/common';
import { EntityManager, IsNull, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import {
  CategoryRule,
  CategoryRuleField,
} from '../../entities/category-rule.entity';
import { Transaction } from '../../entities/transaction.entity';

interface CategorizationResult {
  categoryId: string;
  ruleId: string;
}

@Injectable()
export class CategorizationService {
  constructor(
    @InjectRepository(CategoryRule)
    private readonly categoryRuleRepository: Repository<CategoryRule>,
    @InjectRepository(Transaction)
    private readonly transactionRepository: Repository<Transaction>,
  ) {}

  async getEnabledRules(
    source: string,
    manager?: EntityManager,
  ): Promise<CategoryRule[]> {
    const repository = manager
      ? manager.getRepository(CategoryRule)
      : this.categoryRuleRepository;

    return repository.find({
      where: [
        { enabled: true, source },
        { enabled: true, source: IsNull() },
      ],
      order: {
        priority: 'ASC',
        createdAt: 'ASC',
      },
    });
  }

  categorizeTransaction(
    transaction: Transaction,
    rules: CategoryRule[],
  ): CategorizationResult | null {
    for (const rule of rules) {
      const value = this.getTransactionField(transaction, rule.field);

      if (!value) {
        continue;
      }

      if (this.matches(value, rule)) {
        return {
          categoryId: rule.categoryId,
          ruleId: rule.id,
        };
      }
    }

    return null;
  }

  async applyRulesToTransactions(options: {
    source: string;
    onlyUncategorized: boolean;
  }): Promise<{
    scanned: number;
    categorized: number;
    remainingUncategorized: number;
  }> {
    const rules = await this.getEnabledRules(options.source);
    const transactions = await this.transactionRepository.find({
      where: {
        source: options.source,
        ...(options.onlyUncategorized
          ? { categorizationStatus: 'uncategorized' as const }
          : {}),
      },
      order: {
        bookingDate: 'DESC',
      },
    });

    let categorized = 0;

    for (const transaction of transactions) {
      if (!options.onlyUncategorized && transaction.categorizationStatus === 'manual') {
        continue;
      }

      const categorization = this.categorizeTransaction(transaction, rules);

      if (!categorization) {
        continue;
      }

      transaction.categoryId = categorization.categoryId;
      transaction.categorizationRuleId = categorization.ruleId;
      transaction.categorizationStatus = 'auto_rule';
      transaction.categorizationConfidence = 1;
      categorized += 1;
    }

    if (categorized > 0) {
      await this.transactionRepository.save(
        transactions.filter(
          (transaction) => transaction.categorizationStatus === 'auto_rule',
        ),
      );
    }

    const remainingUncategorized = await this.transactionRepository.count({
      where: {
        source: options.source,
        categorizationStatus: 'uncategorized',
      },
    });

    return {
      scanned: transactions.length,
      categorized,
      remainingUncategorized,
    };
  }

  private getTransactionField(
    transaction: Transaction,
    field: CategoryRuleField,
  ): string | null {
    switch (field) {
      case 'description':
        return transaction.description;
      case 'merchant':
        return transaction.merchant;
      case 'paymentPurpose':
        return transaction.paymentPurpose;
      case 'details':
        return transaction.details;
    }
  }

  private matches(value: string, rule: CategoryRule): boolean {
    const candidate = rule.caseSensitive ? value : value.toLowerCase();
    const pattern = rule.caseSensitive ? rule.pattern : rule.pattern.toLowerCase();

    switch (rule.operator) {
      case 'contains':
        return candidate.includes(pattern);
      case 'starts_with':
        return candidate.startsWith(pattern);
      case 'ends_with':
        return candidate.endsWith(pattern);
      case 'equals':
        return candidate === pattern;
      case 'regex':
        return new RegExp(rule.pattern, rule.caseSensitive ? '' : 'i').test(value);
    }
  }
}
