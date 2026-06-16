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
import { Liability } from './liability.entity';

@Entity('liability_valuations')
@Index(['liabilityId', 'valuationDate'], { unique: true })
@Index(['valuationDate'])
export class LiabilityValuation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar' })
  liabilityId: string;

  @ManyToOne(() => Liability, (liability) => liability.valuations, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'liabilityId' })
  liability: Liability;

  @Column({ type: 'date' })
  valuationDate: string;

  @Column({ type: 'integer' })
  valueMinor: number;

  @Column({ type: 'varchar', length: 3, default: 'CHF' })
  currency: string;

  @Column({ type: 'varchar', length: 40, default: 'manual' })
  valuationMethod: string;

  @Column({ type: 'integer', nullable: true })
  confidenceBps: number | null;

  @Column({ type: 'varchar', nullable: true })
  sourceSnapshotId: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
