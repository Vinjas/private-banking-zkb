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

@Entity('pension_certificates')
@Index(['planId', 'statementDate'], { unique: true })
export class PensionCertificate {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar' })
  planId: string;

  @ManyToOne(() => PensionPlan, (plan) => plan.certificates, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'planId' })
  plan: PensionPlan;

  @Column({ type: 'date' })
  certificateDate: string;

  @Column({ type: 'date' })
  statementDate: string;

  @Column({ type: 'integer', nullable: true })
  savingsCapitalTotalMinor: number | null;

  @Column({ type: 'integer', nullable: true })
  savingsCapitalLobMinor: number | null;

  @Column({ type: 'integer', nullable: true })
  annualSavingsContributionMinor: number | null;

  @Column({ type: 'integer', nullable: true })
  annualIncomingOutgoingMinor: number | null;

  @Column({ type: 'integer', nullable: true })
  annualInterestMinor: number | null;

  @Column({ type: 'integer', nullable: true })
  maximumPurchaseMinor: number | null;

  @Column({ type: 'boolean', nullable: true })
  residentialWithdrawalPossible: boolean | null;

  @Column({ type: 'boolean', nullable: true })
  existingPledge: boolean | null;

  @Column({ type: 'text', nullable: true })
  rawText: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

