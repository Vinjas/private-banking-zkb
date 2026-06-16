import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { IncomeAccrualEntry } from '../entities/income-accrual-entry.entity';
import { IncomeAccrualRule } from '../entities/income-accrual-rule.entity';
import { IncomeSource } from '../entities/income-source.entity';
import { IncomeController } from './income.controller';
import { IncomeService } from './income.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      IncomeSource,
      IncomeAccrualRule,
      IncomeAccrualEntry,
    ]),
  ],
  controllers: [IncomeController],
  providers: [IncomeService],
})
export class IncomeModule {}
