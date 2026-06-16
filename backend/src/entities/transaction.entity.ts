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
import { Account } from './account.entity';
import { CategoryRule } from './category-rule.entity';
import { Category } from './category.entity';
import { HouseholdMember } from './household-member.entity';
import { ImportBatch } from './import-batch.entity';
import { TransactionSplit } from './transaction-split.entity';
import { TransactionTag } from './transaction-tag.entity';

export type CategorizationStatus =
  | 'uncategorized'
  | 'auto_rule'
  | 'manual'
  | 'ai_suggested';

@Entity('transactions')
@Index(['bookingDate'])
@Index(['categoryId'])
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 64 })
  importIdentityHash: string;

  @Column({ type: 'varchar', length: 64 })
  source: string;

  @Column({ type: 'date' })
  bookingDate: string;

  @Column({ type: 'date', nullable: true })
  valueDate: string | null;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'varchar', length: 180, nullable: true })
  merchant: string | null;

  @Column({ type: 'integer' })
  amountMinor: number;

  @Column({ type: 'varchar', length: 3 })
  currency: string;

  @Column({ type: 'integer', nullable: true })
  balanceAfterMinor: number | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  externalReference: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  referenceNumber: string | null;

  @Column({ type: 'text', nullable: true })
  paymentPurpose: string | null;

  @Column({ type: 'text', nullable: true })
  details: string | null;

  @Column({ type: 'varchar', length: 32, default: 'uncategorized' })
  categorizationStatus: CategorizationStatus;

  @Column({ type: 'real', nullable: true })
  categorizationConfidence: number | null;

  @Column({ type: 'varchar', nullable: true })
  accountId: string | null;

  @ManyToOne(() => Account, (account) => account.transactions, { nullable: true })
  @JoinColumn({ name: 'accountId' })
  account: Account | null;

  @Column({ type: 'varchar', nullable: true })
  ownerId: string | null;

  @ManyToOne(() => HouseholdMember, (owner) => owner.transactions, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'ownerId' })
  owner: HouseholdMember | null;

  @Column({ type: 'varchar' })
  importBatchId: string;

  @ManyToOne(() => ImportBatch, (importBatch) => importBatch.transactions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'importBatchId' })
  importBatch: ImportBatch;

  @Column({ type: 'varchar', nullable: true })
  categoryId: string | null;

  @ManyToOne(() => Category, (category) => category.transactions, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'categoryId' })
  category: Category | null;

  @Column({ type: 'varchar', nullable: true })
  categorizationRuleId: string | null;

  @ManyToOne(() => CategoryRule, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'categorizationRuleId' })
  categorizationRule: CategoryRule | null;

  @OneToMany(() => TransactionSplit, (split) => split.transaction)
  splits: TransactionSplit[];

  @OneToMany(() => TransactionTag, (transactionTag) => transactionTag.transaction)
  transactionTags: TransactionTag[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
