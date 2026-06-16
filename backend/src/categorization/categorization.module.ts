import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CategoryRule } from '../entities/category-rule.entity';
import { Transaction } from '../entities/transaction.entity';
import { CategorizationService } from '../imports/services/categorization.service';
import { CategorizationController } from './categorization.controller';

@Module({
  imports: [TypeOrmModule.forFeature([CategoryRule, Transaction])],
  controllers: [CategorizationController],
  providers: [CategorizationService],
  exports: [CategorizationService],
})
export class CategorizationModule {}

