import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CategorizationModule } from '../categorization/categorization.module';
import { Account } from '../entities/account.entity';
import { ImportBatch } from '../entities/import-batch.entity';
import { TransactionSplit } from '../entities/transaction-split.entity';
import { Transaction } from '../entities/transaction.entity';
import { ImportsService } from './imports.service';
import { ImportsController } from './imports.controller';
import { ZkbCsvParser } from './zkb/zkb-csv.parser';

@Module({
  imports: [
    CategorizationModule,
    TypeOrmModule.forFeature([Account, ImportBatch, Transaction, TransactionSplit]),
  ],
  controllers: [ImportsController],
  providers: [ImportsService, ZkbCsvParser],
})
export class ImportsModule {}
