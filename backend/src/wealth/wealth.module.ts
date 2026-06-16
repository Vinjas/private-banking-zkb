import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AssetValuation } from '../entities/asset-valuation.entity';
import { Asset } from '../entities/asset.entity';
import { LiabilityValuation } from '../entities/liability-valuation.entity';
import { Liability } from '../entities/liability.entity';
import { AssetsController } from './assets.controller';
import { AssetsService } from './assets.service';
import { LiabilitiesController } from './liabilities.controller';
import { LiabilitiesService } from './liabilities.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Asset,
      AssetValuation,
      Liability,
      LiabilityValuation,
    ]),
  ],
  controllers: [AssetsController, LiabilitiesController],
  providers: [AssetsService, LiabilitiesService],
})
export class WealthModule {}
