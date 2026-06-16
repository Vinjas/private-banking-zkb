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
import { Asset } from './asset.entity';

@Entity('asset_valuations')
@Index(['assetId', 'valuationDate'], { unique: true })
@Index(['valuationDate'])
export class AssetValuation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar' })
  assetId: string;

  @ManyToOne(() => Asset, (asset) => asset.valuations, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'assetId' })
  asset: Asset;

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
