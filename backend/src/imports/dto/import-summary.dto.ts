export interface ImportedTransactionPreviewDto {
  id?: string;
  bookingDate: string;
  valueDate: string | null;
  description: string;
  merchant: string | null;
  amountMinor: number;
  amount: number;
  currency: string;
  categorizationStatus?: string;
  categoryId?: string | null;
}

export interface ImportSummaryDto {
  importId: string;
  rowsProcessed: number;
  transactionsCreated: number;
  duplicatesSkipped: number;
  autoCategorized: number;
  uncategorized: number;
  createdTransactions: ImportedTransactionPreviewDto[];
  duplicateTransactions: ImportedTransactionPreviewDto[];
}
