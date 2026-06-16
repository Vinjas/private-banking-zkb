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
import { BudgetCategory } from './budget-category.entity';
import { HouseholdMember } from './household-member.entity';

@Entity('budgets')
@Index(['ownerId', 'periodKey'])
@Index(['memberScope', 'periodKey'])
export class Budget {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 40 })
  memberScope: string;

  @Column({ type: 'varchar', nullable: true })
  ownerId: string | null;

  @ManyToOne(() => HouseholdMember, (owner) => owner.budgets, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'ownerId' })
  owner: HouseholdMember | null;

  @Column({ type: 'varchar', length: 7 })
  periodKey: string;

  @Column({ type: 'date' })
  periodStart: string;

  @Column({ type: 'date', nullable: true })
  periodEnd: string | null;

  @Column({ type: 'integer', nullable: true })
  totalLimitMinor: number | null;

  @Column({ type: 'integer', nullable: true })
  savingsTargetMinor: number | null;

  @Column({ type: 'varchar', length: 3, default: 'CHF' })
  currency: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @OneToMany(() => BudgetCategory, (budgetCategory) => budgetCategory.budget)
  categories: BudgetCategory[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
