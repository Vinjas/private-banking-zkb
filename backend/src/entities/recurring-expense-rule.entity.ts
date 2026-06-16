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
import { Category } from './category.entity';
import { HouseholdMember } from './household-member.entity';
import { RecurringExpenseEntry } from './recurring-expense-entry.entity';

@Entity('recurring_expense_rules')
@Index(['ownerId', 'isActive'])
@Index(['categoryId', 'isActive'])
export class RecurringExpenseRule {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', nullable: true })
  ownerId: string | null;

  @ManyToOne(() => HouseholdMember, (owner) => owner.recurringExpenseRules, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'ownerId' })
  owner: HouseholdMember | null;

  @Column({ type: 'varchar', nullable: true })
  categoryId: string | null;

  @ManyToOne(() => Category, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'categoryId' })
  category: Category | null;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'integer' })
  expectedAmountMinor: number;

  @Column({ type: 'varchar', length: 3, default: 'CHF' })
  currency: string;

  @Column({ type: 'varchar', length: 40 })
  frequency: string;

  @Column({ type: 'integer', nullable: true })
  paymentDay: number | null;

  @Column({ type: 'integer', nullable: true })
  paymentMonth: number | null;

  @Column({ type: 'date' })
  startDate: string;

  @Column({ type: 'date', nullable: true })
  endDate: string | null;

  @Column({ type: 'integer', nullable: true })
  confidenceBps: number | null;

  @Column({ type: 'boolean', default: true })
  includeInForecast: boolean;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @OneToMany(() => RecurringExpenseEntry, (entry) => entry.rule)
  entries: RecurringExpenseEntry[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
