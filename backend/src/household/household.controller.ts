import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { HouseholdService } from './household.service';

@Controller('household-members')
export class HouseholdController {
  constructor(private readonly householdService: HouseholdService) {}

  @Get()
  async list() {
    return this.householdService.list();
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() body: Record<string, unknown>) {
    return this.householdService.update(id, body);
  }
}
