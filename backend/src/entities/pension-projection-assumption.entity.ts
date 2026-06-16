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
import { PensionPlan } from './pension-plan.entity';

@Entity('pension_projection_assumptions')
@Index(['planId', 'validFrom'])
export class PensionProjectionAssumption {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar' })
  planId: string;

  @ManyToOne(() => PensionPlan, (plan) => plan.projectionAssumptions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'planId' })
  plan: PensionPlan;

  @Column({ type: 'date' })
  validFrom: string;

  @Column({ type: 'integer', nullable: true })
  annualSalaryMinor: number | null;

  @Column({ type: 'integer', nullable: true })
  insuredSalaryMinor: number | null;

  @Column({ type: 'integer', nullable: true })
  employeeContributionRateBps: number | null;

  @Column({ type: 'integer', nullable: true })
  employerContributionRateBps: number | null;

  @Column({ type: 'integer', nullable: true })
  annualSavingsContributionMinor: number | null;

  @Column({ type: 'integer', nullable: true })
  expectedAnnualInterestRateBps: number | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

