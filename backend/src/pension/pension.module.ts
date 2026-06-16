import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HouseholdMember } from '../entities/household-member.entity';
import { PensionCertificate } from '../entities/pension-certificate.entity';
import { PensionMovement } from '../entities/pension-movement.entity';
import { PensionPlan } from '../entities/pension-plan.entity';
import { PensionProjectionAssumption } from '../entities/pension-projection-assumption.entity';
import { PensionSnapshot } from '../entities/pension-snapshot.entity';
import { PensionController } from './pension.controller';
import { PensionService } from './pension.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      HouseholdMember,
      PensionCertificate,
      PensionMovement,
      PensionPlan,
      PensionProjectionAssumption,
      PensionSnapshot,
    ]),
  ],
  controllers: [PensionController],
  providers: [PensionService],
})
export class PensionModule {}
