import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Transaction } from './transaction.entity';

export type ImportStatus = 'pending' | 'completed' | 'failed';

@Entity('import_batches')
export class ImportBatch {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 64 })
  source: string;

  @Column({ type: 'varchar', length: 255 })
  originalFileName: string;

  @Column({ type: 'varchar', length: 64 })
  fileSha256: string;

  @Column({ type: 'varchar', length: 32, default: 'pending' })
  status: ImportStatus;

  @Column({ type: 'integer', default: 0 })
  rowsProcessed: number;

  @Column({ type: 'integer', default: 0 })
  transactionsCreated: number;

  @Column({ type: 'integer', default: 0 })
  duplicatesSkipped: number;

  @Column({ type: 'integer', default: 0 })
  autoCategorized: number;

  @Column({ type: 'integer', default: 0 })
  uncategorized: number;

  @Column({ type: 'text', nullable: true })
  errorMessage: string | null;

  @OneToMany(() => Transaction, (transaction) => transaction.importBatch)
  transactions: Transaction[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

