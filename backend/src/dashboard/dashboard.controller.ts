import { Controller, Get, Query } from '@nestjs/common';
import { DashboardService } from './dashboard.service';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  async summary(
    @Query('memberScope') memberScope?: string,
    @Query('memberId') memberId?: string,
    @Query('period') period?: string,
  ) {
    return this.dashboardService.summary({
      memberScope: memberScope ?? 'household',
      memberId,
      period,
    });
  }
}
