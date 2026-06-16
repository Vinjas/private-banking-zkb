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
import { RecurringExpenseRule } from './recurring-expense-rule.entity';

@Entity('recurring_expense_entries')
@Index(['periodKey', 'ruleId'], { unique: true })
@Index(['expectedDate'])
export class RecurringExpenseEntry {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar' })
  ruleId: string;

  @ManyToOne(() => RecurringExpenseRule, (rule) => rule.entries, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'ruleId' })
  rule: RecurringExpenseRule;

  @Column({ type: 'varchar', length: 7 })
  periodKey: string;

  @Column({ type: 'date' })
  expectedDate: string;

  @Column({ type: 'integer' })
  expectedAmountMinor: number;

  @Column({ type: 'varchar', length: 3, default: 'CHF' })
  currency: string;

  @Column({ type: 'varchar', nullable: true })
  matchedTransactionId: string | null;

  @Column({ type: 'varchar', length: 40, default: 'expected' })
  status: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
