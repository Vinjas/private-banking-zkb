import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Account } from './account.entity';
import { Asset } from './asset.entity';
import { AssetSnapshot } from './asset-snapshot.entity';
import { Budget } from './budget.entity';
import { IncomeSource } from './income-source.entity';
import { Liability } from './liability.entity';
import { LiabilitySnapshot } from './liability-snapshot.entity';
import { PensionPlan } from './pension-plan.entity';
import { PensionSnapshot } from './pension-snapshot.entity';
import { RecurringExpenseRule } from './recurring-expense-rule.entity';
import { TransactionSplit } from './transaction-split.entity';
import { Transaction } from './transaction.entity';

@Entity('household_members')
@Index(['role', 'isActive'])
export class HouseholdMember {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 120 })
  displayName: string;

  @Column({ type: 'varchar', length: 40 })
  role: string;

  @Column({ type: 'varchar', length: 3, default: 'CHF' })
  currency: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'varchar', length: 20, nullable: true })
  badgeColor: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @OneToMany(() => Account, (account) => account.owner)
  accounts: Account[];

  @OneToMany(() => Transaction, (transaction) => transaction.owner)
  transactions: Transaction[];

  @OneToMany(() => TransactionSplit, (split) => split.owner)
  transactionSplits: TransactionSplit[];

  @OneToMany(() => IncomeSource, (source) => source.owner)
  incomeSources: IncomeSource[];

  @OneToMany(() => Asset, (asset) => asset.owner)
  assets: Asset[];

  @OneToMany(() => AssetSnapshot, (snapshot) => snapshot.owner)
  assetSnapshots: AssetSnapshot[];

  @OneToMany(() => Liability, (liability) => liability.owner)
  liabilities: Liability[];

  @OneToMany(() => LiabilitySnapshot, (snapshot) => snapshot.owner)
  liabilitySnapshots: LiabilitySnapshot[];

  @OneToMany(() => Budget, (budget) => budget.owner)
  budgets: Budget[];

  @OneToMany(() => RecurringExpenseRule, (rule) => rule.owner)
  recurringExpenseRules: RecurringExpenseRule[];

  @OneToMany(() => PensionPlan, (plan) => plan.owner)
  pensionPlans: PensionPlan[];

  @OneToMany(() => PensionSnapshot, (snapshot) => snapshot.owner)
  pensionSnapshots: PensionSnapshot[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
