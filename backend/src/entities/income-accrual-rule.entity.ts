import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { IncomeAccrualEntry } from './income-accrual-entry.entity';
import { IncomeSource } from './income-source.entity';
import { PensionPlan } from './pension-plan.entity';

@Entity('income_accrual_rules')
@Index(['sourceId', 'isActive'])
@Index(['componentType', 'isActive'])
export class IncomeAccrualRule {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar' })
  sourceId: string;

  @ManyToOne(() => IncomeSource, (source) => source.accrualRules, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'sourceId' })
  source: IncomeSource;

  @Column({ type: 'varchar', nullable: true })
  linkedPensionPlanId: string | null;

  @ManyToOne(() => PensionPlan, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'linkedPensionPlanId' })
  linkedPensionPlan: PensionPlan | null;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 40 })
  componentType: string;

  @Column({ type: 'varchar', length: 40 })
  amountBasis: string;

  @Column({ type: 'integer', nullable: true })
  grossAmountMinor: number | null;

  @Column({ type: 'integer', nullable: true })
  netAmountMinor: number | null;

  @Column({ type: 'integer', nullable: true })
  annualAmountMinor: number | null;

  @Column({ type: 'varchar', length: 160, nullable: true })
  formulaKey: string | null;

  @Column({ type: 'varchar', length: 40 })
  accrualMode: string;

  @Column({ type: 'varchar', length: 40 })
  paymentFrequency: string;

  @Column({ type: 'integer', nullable: true })
  paymentMonth: number | null;

  @Column({ type: 'integer', nullable: true })
  paymentDay: number | null;

  @Column({ type: 'date' })
  startDate: string;

  @Column({ type: 'date', nullable: true })
  endDate: string | null;

  @Column({ type: 'boolean', default: false })
  includeInCashflow: boolean;

  @Column({ type: 'boolean', default: true })
  includeInAccruedIncome: boolean;

  @Column({ type: 'boolean', default: false })
  includeInNetWorth: boolean;

  @Column({ type: 'integer', nullable: true })
  confidenceBps: number | null;

  @Column({ type: 'varchar', length: 3, default: 'CHF' })
  currency: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @OneToMany(() => IncomeAccrualEntry, (entry) => entry.rule)
  accrualEntries: IncomeAccrualEntry[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
