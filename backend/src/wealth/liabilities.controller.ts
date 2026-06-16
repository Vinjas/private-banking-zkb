import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { LiabilitiesService } from './liabilities.service';

@Controller('liabilities')
export class LiabilitiesController {
  constructor(private readonly liabilitiesService: LiabilitiesService) {}

  @Get()
  async list(@Query('ownerId') ownerId?: string) {
    return this.liabilitiesService.list(ownerId);
  }

  @Post()
  async create(@Body() body: Record<string, unknown>) {
    return this.liabilitiesService.create(body);
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() body: Record<string, unknown>) {
    return this.liabilitiesService.update(id, body);
  }

  @Post(':id/valuations')
  async addValuation(
    @Param('id') id: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.liabilitiesService.addValuation(id, body);
  }
}
