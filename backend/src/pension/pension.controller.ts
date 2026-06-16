import { Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common';
import { PensionService } from './pension.service';

@Controller('pension')
export class PensionController {
  constructor(private readonly pensionService: PensionService) {}

  @Get('second-pillar')
  async getSecondPillar(@Query('ownerId') ownerId?: string) {
    return this.pensionService.getSecondPillar(ownerId ?? null);
  }

  @Put('second-pillar')
  async saveSecondPillar(@Body() body: Record<string, unknown>) {
    return this.pensionService.saveSecondPillar(body);
  }

  @Get('second-pillar/projection')
  async secondPillarProjection(@Query() query: Record<string, string | undefined>) {
    return this.pensionService.secondPillarProjection(query);
  }

  @Get('third-pillar')
  async getThirdPillar(@Query('ownerId') ownerId?: string) {
    return this.pensionService.getThirdPillar(ownerId ?? null);
  }

  @Put('third-pillar')
  async saveThirdPillar(@Body() body: Record<string, unknown>) {
    return this.pensionService.saveThirdPillar(body);
  }

  @Get('third-pillar/projection')
  async thirdPillarProjection(@Query() query: Record<string, string | undefined>) {
    return this.pensionService.thirdPillarProjection(query);
  }

  @Get('third-pillar/contributions')
  async thirdPillarContributions(@Query('ownerId') ownerId?: string) {
    return this.pensionService.listThirdPillarContributions(ownerId ?? null);
  }

  @Post('third-pillar/contributions')
  async createThirdPillarContribution(@Body() body: Record<string, unknown>) {
    return this.pensionService.createThirdPillarContribution(body);
  }

  @Delete('third-pillar/contributions/:id')
  async deleteThirdPillarContribution(@Param('id') id: string) {
    return this.pensionService.deleteThirdPillarContribution(id);
  }
}
