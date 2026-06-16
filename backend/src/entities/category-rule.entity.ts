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
import { Category } from './category.entity';

export type CategoryRuleField =
  | 'description'
  | 'merchant'
  | 'paymentPurpose'
  | 'details';

export type CategoryRuleOperator =
  | 'contains'
  | 'starts_with'
  | 'ends_with'
  | 'equals'
  | 'regex';

@Entity('category_rules')
@Index(['source', 'priority'])
export class CategoryRule {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 64, nullable: true })
  source: string | null;

  @Column({ type: 'varchar', length: 40 })
  field: CategoryRuleField;

  @Column({ type: 'varchar', length: 40 })
  operator: CategoryRuleOperator;

  @Column({ type: 'varchar', length: 255 })
  pattern: string;

  @Column({ type: 'boolean', default: false })
  caseSensitive: boolean;

  @Column({ type: 'integer', default: 100 })
  priority: number;

  @Column({ type: 'boolean', default: true })
  enabled: boolean;

  @Column({ type: 'varchar' })
  categoryId: string;

  @ManyToOne(() => Category, (category) => category.rules, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'categoryId' })
  category: Category;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

