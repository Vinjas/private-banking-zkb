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
import { PensionCertificate } from './pension-certificate.entity';
import { PensionPlan } from './pension-plan.entity';

export type PensionMovementType =
  | 'vested_benefits_transfer'
  | 'employee_contribution'
  | 'employer_contribution'
  | 'interest'
  | 'purchase'
  | 'withdrawal'
  | 'adjustment';

@Entity('pension_movements')
@Index(['planId', 'movementDate'])
export class PensionMovement {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar' })
  planId: string;

  @ManyToOne(() => PensionPlan, (plan) => plan.movements, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'planId' })
  plan: PensionPlan;

  @Column({ type: 'date' })
  movementDate: string;

  @Column({ type: 'varchar', length: 48 })
  movementType: PensionMovementType;

  @Column({ type: 'integer' })
  amountMinor: number;

  @Column({ type: 'varchar', length: 3, default: 'CHF' })
  currency: string;

  @Column({ type: 'varchar', nullable: true })
  sourceCertificateId: string | null;

  @ManyToOne(() => PensionCertificate, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'sourceCertificateId' })
  sourceCertificate: PensionCertificate | null;

  @Column({ type: 'text', nullable: true })
  remarks: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

