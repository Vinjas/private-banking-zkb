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

@Entity('pension_snapshots')
@Index(['snapshotDate'])
export class PensionSnapshot {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'date' })
  snapshotDate: string;

  @Column({ type: 'varchar', length: 120 })
  provider: string;

  @Column({ type: 'varchar', length: 80 })
  pillarType: string;

  @Column({ type: 'varchar', nullable: true })
  ownerId: string | null;

  @ManyToOne(() => HouseholdMember, (owner) => owner.pensionSnapshots, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'ownerId' })
  owner: HouseholdMember | null;

  @Column({ type: 'integer' })
  valueMinor: number;

  @Column({ type: 'varchar', length: 3, default: 'CHF' })
  currency: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
