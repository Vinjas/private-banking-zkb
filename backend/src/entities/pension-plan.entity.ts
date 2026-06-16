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
import { PensionCertificate } from './pension-certificate.entity';
import { PensionMovement } from './pension-movement.entity';
import { PensionProjectionAssumption } from './pension-projection-assumption.entity';

@Entity('pension_plans')
@Index(['provider', 'employer', 'personnelNumber'])
export class PensionPlan {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 120 })
  provider: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  employer: string | null;

  @Column({ type: 'varchar', nullable: true })
  ownerId: string | null;

  @ManyToOne(() => HouseholdMember, (owner) => owner.pensionPlans, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'ownerId' })
  owner: HouseholdMember | null;

  @Column({ type: 'varchar', length: 80, nullable: true })
  personnelNumber: string | null;

  @Column({ type: 'varchar', length: 80, nullable: true })
  insuranceNumber: string | null;

  @Column({ type: 'date', nullable: true })
  inceptionDate: string | null;

  @Column({ type: 'date', nullable: true })
  retirementDate: string | null;

  @Column({ type: 'integer', nullable: true })
  degreeOccupationBps: number | null;

  @Column({ type: 'varchar', length: 3, default: 'CHF' })
  currency: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @OneToMany(() => PensionCertificate, (certificate) => certificate.plan)
  certificates: PensionCertificate[];

  @OneToMany(() => PensionMovement, (movement) => movement.plan)
  movements: PensionMovement[];

  @OneToMany(() => PensionProjectionAssumption, (assumption) => assumption.plan)
  projectionAssumptions: PensionProjectionAssumption[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
