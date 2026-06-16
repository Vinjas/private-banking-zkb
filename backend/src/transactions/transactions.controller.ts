import { Body, Controller, Delete, Get, Param, Patch, Put, Query } from '@nestjs/common';
import {
  TransactionResponseDto,
  UncategorizedSummaryDto,
} from './dto/transaction-response.dto';
import { TransactionsService } from './transactions.service';

@Controller('transactions')
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Get()
  async list(@Query() query: Record<string, string | undefined>) {
    return this.transactionsService.list(query);
  }

  @Get('summary')
  async summary(@Query() query: Record<string, string | undefined>) {
    return this.transactionsService.summary(query);
  }

  @Get('uncategorized')
  async getUncategorized(
    @Query('limit') limit?: string,
  ): Promise<TransactionResponseDto[]> {
    return this.transactionsService.getUncategorized(this.parseLimit(limit));
  }

  @Get('uncategorized/summary')
  async getUncategorizedSummary(
    @Query('limit') limit?: string,
  ): Promise<UncategorizedSummaryDto[]> {
    return this.transactionsService.getUncategorizedSummary(this.parseLimit(limit));
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.transactionsService.update(id, body);
  }

  @Patch(':id/owner')
  async updateOwner(
    @Param('id') id: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.transactionsService.updateOwner(id, body);
  }

  @Put(':id/splits')
  async replaceSplits(
    @Param('id') id: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.transactionsService.replaceSplits(id, body);
  }

  @Put(':id/tags')
  async replaceTags(
    @Param('id') id: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.transactionsService.replaceTags(id, body);
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    return this.transactionsService.delete(id);
  }

  private parseLimit(value: string | undefined): number {
    const parsedValue = Number(value ?? 100);

    if (!Number.isInteger(parsedValue) || parsedValue < 1) {
      return 100;
    }

    return Math.min(parsedValue, 500);
  }
}
