import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { IncomeService } from './income.service';

@Controller('income')
export class IncomeController {
  constructor(private readonly incomeService: IncomeService) {}

  @Get('expected')
  async getExpected(@Query('ownerId') ownerId?: string) {
    return this.incomeService.getExpectedSetup(ownerId ?? null);
  }

  @Put('expected')
  async saveExpected(@Body() body: Record<string, unknown>) {
    return this.incomeService.saveExpectedSetup(body);
  }

  @Get('special-payments')
  async listSpecialPayments(@Query('ownerId') ownerId?: string) {
    return this.incomeService.listSpecialPayments(ownerId ?? null);
  }

  @Post('special-payments')
  async createSpecialPayment(@Body() body: Record<string, unknown>) {
    return this.incomeService.createSpecialPayment(body);
  }

  @Patch('special-payments/:id')
  async updateSpecialPayment(
    @Param('id') id: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.incomeService.updateSpecialPayment(id, body);
  }

  @Delete('special-payments/:id')
  async deleteSpecialPayment(@Param('id') id: string) {
    return this.incomeService.deleteSpecialPayment(id);
  }
}
