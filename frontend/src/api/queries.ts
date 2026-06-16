import { useQuery } from "@tanstack/react-query";

import { apiRequest, toQueryString } from "./http";
import type {
  Asset,
  CatalogOption,
  BudgetProgress,
  CategorySpendingPoint,
  DashboardSummary,
  ExpectedIncomeSetup,
  ForecastProjection,
  FixedCommitments,
  HouseholdMember,
  LargeExpense,
  Liability,
  ManualSpecialPayment,
  MemberScope,
  MonthlyCashflowPoint,
  PaginatedResponse,
  SavingsConsistency,
  SecondPillarProjection,
  SecondPillarSetup,
  ThirdPillarContribution,
  CategoryTrend,
  ThirdPillarProjection,
  ThirdPillarSetup,
  Transaction,
  TransactionsSummary,
  UncategorizedSummary,
} from "./types";

export const queryKeys = {
  householdMembers: ["household-members"] as const,
  dashboardSummary: (scope: MemberScope, memberId: string | null, period: string) =>
    ["dashboard-summary", scope, memberId, period] as const,
  transactions: (params: TransactionsQuery) => ["transactions", params] as const,
  transactionsSummary: (params: TransactionsQuery) => ["transactions-summary", params] as const,
  uncategorizedSummary: ["transactions", "uncategorized-summary"] as const,
  assets: (ownerId: string | null) => ["assets", ownerId] as const,
  liabilities: (ownerId: string | null) => ["liabilities", ownerId] as const,
  categories: ["categories"] as const,
  monthlyCashflow: (params: AnalyticsQuery) => ["analytics", "monthly-cashflow", params] as const,
  categorySpending: (params: AnalyticsQuery) => ["analytics", "category-spending", params] as const,
  fixedCommitments: (params: AnalyticsQuery) => ["analytics", "fixed-commitments", params] as const,
  categoryTrend: (params: AnalyticsQuery) => ["analytics", "category-trend", params] as const,
  largeExpenses: (params: AnalyticsQuery) => ["analytics", "large-expenses", params] as const,
  savingsConsistency: (params: AnalyticsQuery) => ["analytics", "savings-consistency", params] as const,
  budgetProgress: (params: AnalyticsQuery) => ["analytics", "budget-progress", params] as const,
  forecast: (params: AnalyticsQuery) => ["analytics", "forecast", params] as const,
  expectedIncomeSetup: (ownerId: string | null) => ["income", "expected", ownerId] as const,
  manualSpecialPayments: (ownerId: string | null) => ["income", "special-payments", ownerId] as const,
  secondPillarSetup: (ownerId: string | null) => ["pension", "second-pillar", ownerId] as const,
  secondPillarProjection: (params: AnalyticsQuery) => ["pension", "second-pillar-projection", params] as const,
  thirdPillarSetup: (ownerId: string | null) => ["pension", "third-pillar", ownerId] as const,
  thirdPillarContributions: (ownerId: string | null) => ["pension", "third-pillar-contributions", ownerId] as const,
  thirdPillarProjection: (params: AnalyticsQuery) => ["pension", "third-pillar-projection", params] as const,
};

export type AnalyticsQuery = {
  memberScope: MemberScope;
  memberId?: string | null;
  months?: number;
  endPeriod?: string;
  startDate?: string;
  endDate?: string;
  allTime?: boolean;
  granularity?: "auto" | "day" | "week" | "month";
  incomeBasis?: "actual" | "actual_plus_expected";
  period?: string;
  limit?: number;
  lookbackMonths?: number;
  horizonMonths?: number;
};

export type TransactionsQuery = {
  page?: number;
  limit?: number;
  dateFrom?: string;
  dateTo?: string;
  memberId?: string | null;
  ownerId?: string | null;
  categoryId?: string | null;
  categoryIds?: string;
  categorizationStatus?: string;
  categorizationStatuses?: string;
  periods?: string;
  year?: string;
  cashflowType?: string;
  search?: string;
};

export function useHouseholdMembers() {
  return useQuery({
    queryKey: queryKeys.householdMembers,
    queryFn: () => apiRequest<HouseholdMember[]>("/household-members"),
  });
}

export function useDashboardSummary(params: {
  memberScope: MemberScope;
  memberId: string | null;
  period: string;
}) {
  const query = toQueryString({
    memberScope: params.memberScope,
    memberId: params.memberScope === "member" ? params.memberId : null,
    period: params.period,
  });

  return useQuery({
    queryKey: queryKeys.dashboardSummary(params.memberScope, params.memberId, params.period),
    queryFn: () => apiRequest<DashboardSummary>(`/dashboard/summary${query}`),
    enabled: params.memberScope === "household" || Boolean(params.memberId),
  });
}

export function useTransactions(params: TransactionsQuery) {
  const query = toQueryString(params);

  return useQuery({
    queryKey: queryKeys.transactions(params),
    queryFn: () => apiRequest<PaginatedResponse<Transaction>>(`/transactions${query}`),
  });
}

export function useTransactionsSummary(params: TransactionsQuery, enabled: boolean) {
  const query = toQueryString(params);

  return useQuery({
    queryKey: queryKeys.transactionsSummary(params),
    queryFn: () => apiRequest<TransactionsSummary>(`/transactions/summary${query}`),
    enabled,
  });
}

export function useUncategorizedSummary(limit = 5) {
  return useQuery({
    queryKey: queryKeys.uncategorizedSummary,
    queryFn: () =>
      apiRequest<UncategorizedSummary[]>(
        `/transactions/uncategorized/summary${toQueryString({ limit })}`,
      ),
  });
}

export function useAssets(ownerId: string | null) {
  return useQuery({
    queryKey: queryKeys.assets(ownerId),
    queryFn: () => apiRequest<Asset[]>(`/assets${toQueryString({ ownerId })}`),
  });
}

export function useLiabilities(ownerId: string | null) {
  return useQuery({
    queryKey: queryKeys.liabilities(ownerId),
    queryFn: () => apiRequest<Liability[]>(`/liabilities${toQueryString({ ownerId })}`),
  });
}

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: () => apiRequest<CatalogOption[]>("/categories"),
  });
}

export function useMonthlyCashflow(params: AnalyticsQuery) {
  const query = toQueryString({
    ...params,
    memberId: params.memberScope === "member" ? params.memberId : null,
  });

  return useQuery({
    queryKey: queryKeys.monthlyCashflow(params),
    queryFn: () => apiRequest<MonthlyCashflowPoint[]>(`/analytics/monthly-cashflow${query}`),
    enabled: params.memberScope === "household" || Boolean(params.memberId),
  });
}

export function useCategorySpending(params: AnalyticsQuery) {
  const query = toQueryString({
    ...params,
    memberId: params.memberScope === "member" ? params.memberId : null,
  });

  return useQuery({
    queryKey: queryKeys.categorySpending(params),
    queryFn: () => apiRequest<CategorySpendingPoint[]>(`/analytics/category-spending${query}`),
    enabled: params.memberScope === "household" || Boolean(params.memberId),
  });
}

export function useFixedCommitments(params: AnalyticsQuery) {
  const query = toQueryString({
    ...params,
    memberId: params.memberScope === "member" ? params.memberId : null,
  });

  return useQuery({
    queryKey: queryKeys.fixedCommitments(params),
    queryFn: () => apiRequest<FixedCommitments>(`/analytics/fixed-commitments${query}`),
    enabled: params.memberScope === "household" || Boolean(params.memberId),
  });
}

export function useCategoryTrend(params: AnalyticsQuery) {
  const query = toQueryString({
    ...params,
    memberId: params.memberScope === "member" ? params.memberId : null,
  });

  return useQuery({
    queryKey: queryKeys.categoryTrend(params),
    queryFn: () => apiRequest<CategoryTrend>(`/analytics/category-trend${query}`),
    enabled: params.memberScope === "household" || Boolean(params.memberId),
  });
}

export function useLargeExpenses(params: AnalyticsQuery) {
  const query = toQueryString({
    ...params,
    memberId: params.memberScope === "member" ? params.memberId : null,
  });

  return useQuery({
    queryKey: queryKeys.largeExpenses(params),
    queryFn: () => apiRequest<LargeExpense[]>(`/analytics/large-expenses${query}`),
    enabled: params.memberScope === "household" || Boolean(params.memberId),
  });
}

export function useSavingsConsistency(params: AnalyticsQuery) {
  const query = toQueryString({
    ...params,
    memberId: params.memberScope === "member" ? params.memberId : null,
  });

  return useQuery({
    queryKey: queryKeys.savingsConsistency(params),
    queryFn: () => apiRequest<SavingsConsistency>(`/analytics/savings-consistency${query}`),
    enabled: params.memberScope === "household" || Boolean(params.memberId),
  });
}

export function useBudgetProgress(params: AnalyticsQuery) {
  const query = toQueryString({
    ...params,
    memberId: params.memberScope === "member" ? params.memberId : null,
  });

  return useQuery({
    queryKey: queryKeys.budgetProgress(params),
    queryFn: () => apiRequest<BudgetProgress[]>(`/analytics/budget-progress${query}`),
    enabled: params.memberScope === "household" || Boolean(params.memberId),
  });
}

export function useForecastProjection(params: AnalyticsQuery) {
  const query = toQueryString({
    ...params,
    memberId: params.memberScope === "member" ? params.memberId : null,
  });

  return useQuery({
    queryKey: queryKeys.forecast(params),
    queryFn: () => apiRequest<ForecastProjection>(`/analytics/forecast${query}`),
    enabled: params.memberScope === "household" || Boolean(params.memberId),
  });
}

export function useExpectedIncomeSetup(ownerId: string | null) {
  const query = toQueryString({ ownerId });

  return useQuery({
    queryKey: queryKeys.expectedIncomeSetup(ownerId),
    queryFn: () => apiRequest<ExpectedIncomeSetup | null>(`/income/expected${query}`),
  });
}

export function useManualSpecialPayments(ownerId: string | null) {
  const query = toQueryString({ ownerId });

  return useQuery({
    queryKey: queryKeys.manualSpecialPayments(ownerId),
    queryFn: () => apiRequest<ManualSpecialPayment[]>(`/income/special-payments${query}`),
  });
}

export function useSecondPillarSetup(ownerId: string | null) {
  const query = toQueryString({ ownerId });

  return useQuery({
    queryKey: queryKeys.secondPillarSetup(ownerId),
    queryFn: () => apiRequest<SecondPillarSetup | null>(`/pension/second-pillar${query}`),
  });
}

export function useSecondPillarProjection(params: AnalyticsQuery) {
  const query = toQueryString({
    ...params,
    memberId: params.memberScope === "member" ? params.memberId : null,
  });

  return useQuery({
    queryKey: queryKeys.secondPillarProjection(params),
    queryFn: () => apiRequest<SecondPillarProjection>(`/pension/second-pillar/projection${query}`),
    enabled: params.memberScope === "household" || Boolean(params.memberId),
  });
}

export function useThirdPillarSetup(ownerId: string | null) {
  const query = toQueryString({ ownerId });

  return useQuery({
    queryKey: queryKeys.thirdPillarSetup(ownerId),
    queryFn: () => apiRequest<ThirdPillarSetup | null>(`/pension/third-pillar${query}`),
  });
}

export function useThirdPillarContributions(ownerId: string | null) {
  const query = toQueryString({ ownerId });

  return useQuery({
    queryKey: queryKeys.thirdPillarContributions(ownerId),
    queryFn: () => apiRequest<ThirdPillarContribution[]>(`/pension/third-pillar/contributions${query}`),
  });
}

export function useThirdPillarProjection(params: AnalyticsQuery) {
  const query = toQueryString({
    ...params,
    memberId: params.memberScope === "member" ? params.memberId : null,
  });

  return useQuery({
    queryKey: queryKeys.thirdPillarProjection(params),
    queryFn: () => apiRequest<ThirdPillarProjection>(`/pension/third-pillar/projection${query}`),
    enabled: params.memberScope === "household" || Boolean(params.memberId),
  });
}
