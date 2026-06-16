import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { DataSourceOptions } from 'typeorm';
import { Account } from '../entities/account.entity';
import { AuditEvent } from '../entities/audit-event.entity';
import { AssetValuation } from '../entities/asset-valuation.entity';
import { Asset } from '../entities/asset.entity';
import { AssetSnapshot } from '../entities/asset-snapshot.entity';
import { BudgetCategory } from '../entities/budget-category.entity';
import { Budget } from '../entities/budget.entity';
import { CategoryRule } from '../entities/category-rule.entity';
import { Category } from '../entities/category.entity';
import { HouseholdMember } from '../entities/household-member.entity';
import { ImportBatch } from '../entities/import-batch.entity';
import { IncomeAccrualEntry } from '../entities/income-accrual-entry.entity';
import { IncomeAccrualRule } from '../entities/income-accrual-rule.entity';
import { IncomeSource } from '../entities/income-source.entity';
import { LiabilityValuation } from '../entities/liability-valuation.entity';
import { Liability } from '../entities/liability.entity';
import { LiabilitySnapshot } from '../entities/liability-snapshot.entity';
import { PensionSnapshot } from '../entities/pension-snapshot.entity';
import { PensionCertificate } from '../entities/pension-certificate.entity';
import { PensionMovement } from '../entities/pension-movement.entity';
import { PensionPlan } from '../entities/pension-plan.entity';
import { PensionProjectionAssumption } from '../entities/pension-projection-assumption.entity';
import { RecurringExpenseEntry } from '../entities/recurring-expense-entry.entity';
import { RecurringExpenseRule } from '../entities/recurring-expense-rule.entity';
import { Tag } from '../entities/tag.entity';
import { Transaction } from '../entities/transaction.entity';
import { TransactionSplit } from '../entities/transaction-split.entity';
import { TransactionTag } from '../entities/transaction-tag.entity';
import { DashboardView } from '../entities/dashboard-view.entity';

const configuredDatabasePath =
  process.env.SQLITE_DB_PATH ?? './data/private-banking.sqlite';
const databasePath =
  configuredDatabasePath === ':memory:'
    ? configuredDatabasePath
    : resolve(configuredDatabasePath);

if (databasePath !== ':memory:') {
  mkdirSync(dirname(databasePath), { recursive: true });
}

export const dataSourceOptions: DataSourceOptions = {
  type: 'better-sqlite3',
  database: databasePath,
  entities: [
    Account,
    AuditEvent,
    Asset,
    AssetSnapshot,
    AssetValuation,
    Budget,
    BudgetCategory,
    Category,
    CategoryRule,
    DashboardView,
    HouseholdMember,
    ImportBatch,
    IncomeAccrualEntry,
    IncomeAccrualRule,
    IncomeSource,
    Liability,
    LiabilitySnapshot,
    LiabilityValuation,
    PensionCertificate,
    PensionMovement,
    PensionPlan,
    PensionProjectionAssumption,
    PensionSnapshot,
    RecurringExpenseEntry,
    RecurringExpenseRule,
    Tag,
    Transaction,
    TransactionSplit,
    TransactionTag,
  ],
  migrations: [join(__dirname, '..', 'migrations', '*{.ts,.js}')],
  synchronize: false,
  migrationsRun: false,
  logging: process.env.TYPEORM_LOGGING === 'true',
};
