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

@Entity('dashboard_views')
@Index(['memberScope', 'isDefault'])
export class DashboardView {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 40 })
  memberScope: string;

  @Column({ type: 'varchar', nullable: true })
  memberId: string | null;

  @ManyToOne(() => HouseholdMember, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'memberId' })
  member: HouseholdMember | null;

  @Column({ type: 'varchar', length: 40, default: 'current_month' })
  dateRangePreset: string;

  @Column({ type: 'boolean', default: true })
  includeCashflow: boolean;

  @Column({ type: 'boolean', default: true })
  includeAccruals: boolean;

  @Column({ type: 'boolean', default: true })
  includePension: boolean;

  @Column({ type: 'boolean', default: true })
  includeAssets: boolean;

  @Column({ type: 'boolean', default: true })
  includeLiabilities: boolean;

  @Column({ type: 'boolean', default: false })
  isDefault: boolean;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
