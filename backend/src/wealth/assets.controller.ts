import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { AssetsService } from './assets.service';

@Controller('assets')
export class AssetsController {
  constructor(private readonly assetsService: AssetsService) {}

  @Get()
  async list(@Query('ownerId') ownerId?: string) {
    return this.assetsService.list(ownerId);
  }

  @Post()
  async create(@Body() body: Record<string, unknown>) {
    return this.assetsService.create(body);
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() body: Record<string, unknown>) {
    return this.assetsService.update(id, body);
  }

  @Post(':id/valuations')
  async addValuation(
    @Param('id') id: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.assetsService.addValuation(id, body);
  }
}
