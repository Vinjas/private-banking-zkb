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
import { HouseholdMember } from './household-member.entity';
import { Transaction } from './transaction.entity';

@Entity('transaction_splits')
@Index(['transactionId', 'ownerId'], { unique: true })
@Index(['ownerId', 'splitType'])
export class TransactionSplit {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar' })
  transactionId: string;

  @ManyToOne(() => Transaction, (transaction) => transaction.splits, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'transactionId' })
  transaction: Transaction;

  @Column({ type: 'varchar' })
  ownerId: string;

  @ManyToOne(() => HouseholdMember, (owner) => owner.transactionSplits, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'ownerId' })
  owner: HouseholdMember;

  @Column({ type: 'integer', nullable: true })
  shareBps: number | null;

  @Column({ type: 'integer' })
  amountMinor: number;

  @Column({ type: 'varchar', length: 3, default: 'CHF' })
  currency: string;

  @Column({ type: 'varchar', length: 40, default: 'personal' })
  splitType: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
