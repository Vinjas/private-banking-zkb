import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HouseholdMember } from '../entities/household-member.entity';
import { HouseholdController } from './household.controller';
import { HouseholdService } from './household.service';

@Module({
  imports: [TypeOrmModule.forFeature([HouseholdMember])],
  controllers: [HouseholdController],
  providers: [HouseholdService],
})
export class HouseholdModule {}
