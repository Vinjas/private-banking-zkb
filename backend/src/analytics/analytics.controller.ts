import { Controller, Get, Query } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';

@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('monthly-cashflow')
  async monthlyCashflow(@Query() query: Record<string, string | undefined>) {
    return this.analyticsService.monthlyCashflow(query);
  }

  @Get('category-spending')
  async categorySpending(@Query() query: Record<string, string | undefined>) {
    return this.analyticsService.categorySpending(query);
  }

  @Get('fixed-commitments')
  async fixedCommitments(@Query() query: Record<string, string | undefined>) {
    return this.analyticsService.fixedCommitments(query);
  }

  @Get('category-trend')
  async categoryTrend(@Query() query: Record<string, string | undefined>) {
    return this.analyticsService.categoryTrend(query);
  }

  @Get('large-expenses')
  async largeExpenses(@Query() query: Record<string, string | undefined>) {
    return this.analyticsService.largeExpenses(query);
  }

  @Get('savings-consistency')
  async savingsConsistency(@Query() query: Record<string, string | undefined>) {
    return this.analyticsService.savingsConsistency(query);
  }

  @Get('budget-progress')
  async budgetProgress(@Query() query: Record<string, string | undefined>) {
    return this.analyticsService.budgetProgress(query);
  }

  @Get('forecast')
  async forecast(@Query() query: Record<string, string | undefined>) {
    return this.analyticsService.forecast(query);
  }
}
