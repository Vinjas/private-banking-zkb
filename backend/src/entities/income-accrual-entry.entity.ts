import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { IncomeAccrualRule } from './income-accrual-rule.entity';
import { IncomeSource } from './income-source.entity';

@Entity('income_accrual_entries')
@Index(['periodKey', 'sourceId'])
@Index(['ruleId', 'periodKey'], { unique: true })
export class IncomeAccrualEntry {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar' })
  sourceId: string;

  @ManyToOne(() => IncomeSource, (source) => source.accrualEntries, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'sourceId' })
  source: IncomeSource;

  @Column({ type: 'varchar' })
  ruleId: string;

  @ManyToOne(() => IncomeAccrualRule, (rule) => rule.accrualEntries, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'ruleId' })
  rule: IncomeAccrualRule;

  @Column({ type: 'varchar', length: 7 })
  periodKey: string;

  @Column({ type: 'date' })
  periodStart: string;

  @Column({ type: 'integer', default: 0 })
  cashAmountMinor: number;

  @Column({ type: 'integer', default: 0 })
  accruedAmountMinor: number;

  @Column({ type: 'integer', default: 0 })
  expectedPaymentAmountMinor: number;

  @Column({ type: 'integer', nullable: true })
  confidenceBps: number | null;

  @Column({ type: 'varchar', length: 3, default: 'CHF' })
  currency: string;

  @Column({ type: 'datetime', default: () => 'CURRENT_TIMESTAMP' })
  generatedAt: Date;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
