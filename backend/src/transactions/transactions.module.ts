import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category } from '../entities/category.entity';
import { Tag } from '../entities/tag.entity';
import { TransactionSplit } from '../entities/transaction-split.entity';
import { TransactionTag } from '../entities/transaction-tag.entity';
import { Transaction } from '../entities/transaction.entity';
import { TransactionsController } from './transactions.controller';
import { TransactionsService } from './transactions.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Category,
      Tag,
      Transaction,
      TransactionSplit,
      TransactionTag,
    ]),
  ],
  controllers: [TransactionsController],
  providers: [TransactionsService],
})
export class TransactionsModule {}
