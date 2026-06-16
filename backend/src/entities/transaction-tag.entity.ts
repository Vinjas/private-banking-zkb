import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Tag } from './tag.entity';
import { Transaction } from './transaction.entity';

@Entity('transaction_tags')
@Index(['transactionId', 'tagId'], { unique: true })
export class TransactionTag {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar' })
  transactionId: string;

  @ManyToOne(() => Transaction, (transaction) => transaction.transactionTags, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'transactionId' })
  transaction: Transaction;

  @Column({ type: 'varchar' })
  tagId: string;

  @ManyToOne(() => Tag, (tag) => tag.transactionTags, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'tagId' })
  tag: Tag;

  @CreateDateColumn()
  createdAt: Date;
}
