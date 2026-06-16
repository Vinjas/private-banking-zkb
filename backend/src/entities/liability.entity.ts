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
import { HouseholdMember } from './household-member.entity';
import { LiabilityValuation } from './liability-valuation.entity';

@Entity('liabilities')
@Index(['ownerId', 'liabilityType', 'isActive'])
export class Liability {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', nullable: true })
  ownerId: string | null;

  @ManyToOne(() => HouseholdMember, (owner) => owner.liabilities, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'ownerId' })
  owner: HouseholdMember | null;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 80 })
  liabilityType: string;

  @Column({ type: 'varchar', length: 3, default: 'CHF' })
  currency: string;

  @Column({ type: 'boolean', default: true })
  includeInNetWorth: boolean;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @OneToMany(() => LiabilityValuation, (valuation) => valuation.liability)
  valuations: LiabilityValuation[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
