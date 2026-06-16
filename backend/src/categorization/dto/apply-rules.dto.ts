export interface ApplyRulesRequestDto {
  source?: string;
  onlyUncategorized?: boolean;
}

export interface ApplyRulesResponseDto {
  scanned: number;
  categorized: number;
  remainingUncategorized: number;
}

