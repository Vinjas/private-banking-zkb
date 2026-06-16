import { CategorizationStatus } from '../../entities/transaction.entity';

export interface TransactionResponseDto {
  id: string;
  bookingDate: string;
  valueDate: string | null;
  description: string;
  merchant: string | null;
  amountMinor: number;
  amount: number;
  currency: string;
  balanceAfterMinor: number | null;
  balanceAfter: number | null;
  ownerId: string | null;
  categoryId: string | null;
  categoryName: string | null;
  categoryColor: string | null;
  categoryIcon: string | null;
  categorizationStatus: CategorizationStatus;
  categorizationRuleId: string | null;
  splits: Array<{
    id: string;
    ownerId: string;
    ownerName: string | null;
    shareBps: number | null;
    amountMinor: number;
    amount: number;
    currency: string;
    splitType: string;
    notes: string | null;
  }>;
  tags: Array<{
    id: string;
    name: string;
    color: string | null;
    icon: string | null;
  }>;
}

export interface UncategorizedSummaryDto {
  merchantOrDescription: string;
  count: number;
  amountMinor: number;
  amount: number;
}
