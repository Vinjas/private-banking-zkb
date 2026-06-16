import { Body, Controller, Post } from '@nestjs/common';
import {
  ApplyRulesRequestDto,
  ApplyRulesResponseDto,
} from './dto/apply-rules.dto';
import { CategorizationService } from '../imports/services/categorization.service';

@Controller('categorization')
export class CategorizationController {
  constructor(private readonly categorizationService: CategorizationService) {}

  @Post('apply-rules')
  async applyRules(
    @Body() body: ApplyRulesRequestDto,
  ): Promise<ApplyRulesResponseDto> {
    return this.categorizationService.applyRulesToTransactions({
      source: body.source ?? 'ZKB',
      onlyUncategorized: body.onlyUncategorized ?? true,
    });
  }
}

