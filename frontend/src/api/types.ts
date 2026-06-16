export type MemberScope = "household" | "member";

export type HouseholdMember = {
  id: string;
  displayName: string;
  role: string;
  currency: string;
  isActive: boolean;
  badgeColor: string | null;
  notes: string | null;
};

export type MoneySummary = {
  amountMinor: number;
  amount: number;
};

export type DashboardSummary = {
  memberScope: MemberScope;
  memberId: string | null;
  period: string;
  startDate: string;
  endDate: string;
  cashflow: {
    incomeMinor: number;
    income: number;
    expensesMinor: number;
    expenses: number;
    netCashflowMinor: number;
    netCashflow: number;
  };
  currentCashBalance: MoneySummary;
  accruedIncome: MoneySummary;
  economicIncome: MoneySummary;
  netWorth: {
    assetsMinor: number;
    assets: number;
    liabilitiesMinor: number;
    liabilities: number;
    pensionMinor: number;
    pension: number;
    totalMinor: number;
    total: number;
  };
};

export type Transaction = {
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
  categorizationStatus: "uncategorized" | "auto_rule" | "manual" | "ai_suggested";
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
};

export type PaginatedResponse<T> = {
  items: T[];
  page: number;
  limit: number;
  total: number;
};

export type UncategorizedSummary = {
  merchantOrDescription: string;
  count: number;
  amountMinor: number;
  amount: number;
};

export type TransactionsSummary = {
  count: number;
  incomeMinor: number;
  income: number;
  expensesMinor: number;
  expenses: number;
  netMinor: number;
  net: number;
};

export type MonthlyCashflowPoint = {
  period: string;
  incomeMinor: number;
  income: number;
  expensesMinor: number;
  expenses: number;
  netCashflowMinor: number;
  netCashflow: number;
  accruedIncomeMinor: number;
  accruedIncome: number;
  economicIncomeMinor: number;
  economicIncome: number;
  balanceMinor: number | null;
  balance: number | null;
  savingsRate: number | null;
};

export type CategorySpendingPoint = {
  categoryId: string | null;
  categoryName: string;
  categoryColor: string | null;
  categoryIcon: string | null;
  count: number;
  amountMinor: number;
  amount: number;
  share: number;
};

export type SavingsConsistency = {
  startDate: string;
  endDate: string;
  months: SavingsConsistencyMonth[];
  activeMonthCount: number;
  savedMonthCount: number;
  currentStreakMonths: number;
  consistencyRate: number | null;
  averageSavingsMinor: number;
  averageSavings: number;
  averageSavingsRate: number | null;
  latestPeriod: string | null;
  latestSavingsMinor: number | null;
  latestSavings: number | null;
  latestDeviationMinor: number | null;
  latestDeviation: number | null;
  latestSavingsRate: number | null;
  latestSavingsRateDeviation: number | null;
};

export type SavingsConsistencyMonth = {
  period: string;
  incomeMinor: number;
  income: number;
  expensesMinor: number;
  expenses: number;
  netCashflowMinor: number;
  netCashflow: number;
  economicIncomeMinor: number;
  economicIncome: number;
  savingsRate: number | null;
  saved: boolean;
};

export type FixedCommitments = {
  startDate: string;
  endDate: string;
  totalExpensesMinor: number;
  totalExpenses: number;
  fixedCommitmentsMinor: number;
  fixedCommitments: number;
  variableExpensesMinor: number;
  variableExpenses: number;
  fixedShare: number | null;
  categories: Array<CategorySpendingPoint>;
  months: Array<{
    period: string;
    fixedCommitmentsMinor: number;
    fixedCommitments: number;
    totalExpensesMinor: number;
    totalExpenses: number;
    fixedShare: number | null;
  }>;
};

export type CategoryTrend = {
  startDate: string;
  endDate: string;
  categories: Array<{
    categoryId: string | null;
    categoryName: string;
    categoryColor: string | null;
    categoryIcon: string | null;
  }>;
  months: Array<Record<string, string | number>>;
};

export type LargeExpense = {
  transactionId: string;
  bookingDate: string;
  description: string;
  merchant: string | null;
  categoryName: string;
  categoryColor: string | null;
  categoryIcon: string | null;
  amountMinor: number;
  amount: number;
};

export type BudgetProgress = {
  budgetId: string;
  budgetName: string;
  period: string;
  totalLimitMinor: number;
  totalLimit: number;
  spentMinor: number;
  spent: number;
  remainingMinor: number;
  remaining: number;
  progress: number | null;
  savingsTargetMinor: number;
  savingsTarget: number;
};

export type ForecastProjection = {
  today: string;
  startPeriod: string;
  endDate: string;
  horizonMonths: number;
  lookbackMonths: number;
  lookbackStart: string;
  lookbackEnd: string;
  incomeBasis: "actual" | "actual_plus_expected";
  currentBalanceMinor: number;
  currentBalance: number;
  currentUnpaidAccruedMinor: number;
  currentUnpaidAccrued: number;
  currentTheoreticalBalanceMinor: number;
  currentTheoreticalBalance: number;
  averageMonthlyIncomeMinor: number;
  averageMonthlyIncome: number;
  averageMonthlyExpensesMinor: number;
  averageMonthlyExpenses: number;
  observedAverageMonthlyExpensesMinor: number;
  observedAverageMonthlyExpenses: number;
  averageFixedMonthlyExpensesMinor: number;
  averageFixedMonthlyExpenses: number;
  averageVariableMonthlyExpensesMinor: number;
  averageVariableMonthlyExpenses: number;
  targetMonthlySavingsMinor: number;
  targetMonthlySavings: number;
  salaryPaymentDay: number;
  averageExpenseCategories: Array<{
    categoryId: string | null;
    categoryName: string;
    categoryColor: string | null;
    categoryIcon: string | null;
    averageMonthlyAmountMinor: number;
    averageMonthlyAmount: number;
    totalAmountMinor: number;
    totalAmount: number;
  }>;
  points: Array<{
    period: string;
    projectedIncomeMinor: number;
    projectedIncome: number;
    projectedExpensesMinor: number;
    projectedExpenses: number;
    expectedPaymentMinor: number;
    expectedPayment: number;
    expectedPayments: ForecastExpectedPayment[];
    thirdPillarContributionMinor: number;
    thirdPillarContribution: number;
    thirdPillarContributions: ForecastExpectedPayment[];
    accruedExpectedMinor: number;
    accruedExpected: number;
    projectedRealBalanceMinor: number;
    projectedRealBalance: number;
    projectedCashBalanceMinor: number;
    projectedCashBalance: number;
    theoreticalBalanceMinor: number;
    theoreticalBalance: number;
  }>;
};

export type ForecastExpectedPayment = {
  id: string;
  type: string;
  name: string;
  expectedDate: string;
  amountMinor: number;
  amount: number;
  currency: string;
  sourceType: string;
  notes: string | null;
  editable: boolean;
};

export type ExpectedIncomeSetup = {
  ownerId: string | null;
  currency: string;
  startDate: string;
  monthlySalaryNetMinor: number;
  monthlySalaryNet: number;
  monthlySalaryPaymentDay: number;
  thirteenthSalaryNetMinor: number;
  thirteenthSalaryNet: number;
  thirteenthPaymentMonth: number;
  bonusAnnualBaseNetMinor: number;
  bonusAnnualBaseNet: number;
  bonusPercentBps: number;
  bonusPercent: number;
  bonusFixedNetMinor: number;
  bonusFixedNet: number;
  bonusPaymentMonth: number;
  bonusAnnualNetMinor: number;
  bonusAnnualNet: number;
};

export type ExpectedIncomeSetupPayload = {
  ownerId?: string | null;
  currency?: string;
  startDate: string;
  monthlySalaryNet: number;
  monthlySalaryPaymentDay: number;
  thirteenthSalaryNet: number;
  thirteenthPaymentMonth: number;
  bonusAnnualBaseNet: number;
  bonusPercent: number;
  bonusFixedNet: number;
  bonusPaymentMonth: number;
};

export type ManualSpecialPayment = {
  id: string;
  ownerId: string | null;
  name: string;
  expectedDate: string;
  amountMinor: number;
  amount: number;
  currency: string;
  notes: string | null;
};

export type ManualSpecialPaymentPayload = {
  ownerId?: string | null;
  currency?: string;
  name: string;
  expectedDate: string;
  amount: number;
  notes?: string | null;
};

export type SecondPillarSetup = {
  ownerId: string | null;
  currency: string;
  certificateDate: string;
  statementDate: string;
  capitalStartDate: string;
  savingsCapitalStartMinor: number;
  savingsCapitalStart: number;
  savingsCapitalTotalMinor: number;
  savingsCapitalTotal: number;
  savingsCapitalLobMinor: number | null;
  savingsCapitalLob: number | null;
  annualSavingsContributionMinor: number;
  annualSavingsContribution: number;
  monthlySavingsContributionMinor: number;
  monthlySavingsContribution: number;
  annualInterestMinor: number | null;
  annualInterest: number | null;
  maximumPurchaseMinor: number | null;
  maximumPurchase: number | null;
  annualSalaryMinor: number | null;
  annualSalary: number | null;
  insuredSalaryMinor: number | null;
  insuredSalary: number | null;
  employeeMonthlyContributionMinor: number;
  employeeMonthlyContribution: number;
  employerMonthlyContributionMinor: number;
  employerMonthlyContribution: number;
  totalMonthlyContributionMinor: number;
  totalMonthlyContribution: number;
  expectedAnnualInterestRateBps: number;
  expectedAnnualInterestRate: number;
  retirementDate: string | null;
  degreeOccupationBps: number | null;
};

export type SecondPillarSetupPayload = {
  ownerId?: string | null;
  currency?: string;
  certificateDate: string;
  statementDate: string;
  capitalStartDate: string;
  savingsCapitalStart: number;
  savingsCapitalTotal: number;
  savingsCapitalLob?: number | null;
  annualSavingsContribution: number;
  annualInterest?: number | null;
  maximumPurchase?: number | null;
  annualSalary?: number | null;
  insuredSalary?: number | null;
  employeeMonthlyContribution?: number | null;
  employerMonthlyContribution?: number | null;
  expectedAnnualInterestRate?: number | null;
};

export type SecondPillarProjection = {
  startDate: string;
  endDate: string;
  granularity: "day" | "week" | "month";
  startValueMinor: number;
  startValue: number;
  currentValueMinor: number;
  currentValue: number;
  monthlyContributionMinor: number;
  monthlyContribution: number;
  points: Array<{
    period: string;
    valueMinor: number;
    value: number;
  }>;
};

export type ThirdPillarSetup = {
  ownerId: string | null;
  currency: string;
  statementDate: string;
  contributionStartDate: string;
  currentCapitalMinor: number;
  currentCapital: number;
  monthlyContributionMinor: number;
  monthlyContribution: number;
  annualContributionMinor: number;
  annualContribution: number;
  contributionDay: number;
  annualContributionLimitMinor: number | null;
  annualContributionLimit: number | null;
  expectedAnnualInterestRateBps: number;
  expectedAnnualInterestRate: number;
};

export type ThirdPillarSetupPayload = {
  ownerId?: string | null;
  currency?: string;
  statementDate: string;
  contributionStartDate: string;
  currentCapital: number;
  monthlyContribution: number;
  contributionDay: number;
  annualContributionLimit?: number | null;
  expectedAnnualInterestRate?: number | null;
};

export type ThirdPillarProjection = SecondPillarProjection;

export type ThirdPillarContribution = {
  id: string;
  ownerId: string | null;
  contributionDate: string;
  amountMinor: number;
  amount: number;
  currency: string;
  notes: string | null;
};

export type ThirdPillarContributionPayload = {
  ownerId?: string | null;
  currency?: string;
  contributionDate: string;
  amount: number;
  notes?: string | null;
};

export type CatalogOption = {
  id: string;
  name: string;
  color: string | null;
  icon: string | null;
  isActive: boolean;
};

export type Valuation = {
  id: string;
  valuationDate: string;
  valueMinor: number;
  value: number;
  currency: string;
  valuationMethod: string;
  confidenceBps: number | null;
  notes: string | null;
};

export type Asset = {
  id: string;
  ownerId: string | null;
  name: string;
  assetType: string;
  currency: string;
  includeInNetWorth: boolean;
  isActive: boolean;
  notes: string | null;
  latestValuation: (Valuation & { assetId: string }) | null;
};

export type AssetPayload = {
  ownerId?: string | null;
  name: string;
  assetType: string;
  value?: number;
  valuationDate?: string;
  valuationMethod?: string;
  currency?: string;
  includeInNetWorth?: boolean;
  isActive?: boolean;
  notes?: string | null;
};

export type AssetUpdatePayload = Partial<Omit<AssetPayload, "value" | "valuationDate" | "valuationMethod">>;

export type Liability = {
  id: string;
  ownerId: string | null;
  name: string;
  liabilityType: string;
  currency: string;
  includeInNetWorth: boolean;
  isActive: boolean;
  notes: string | null;
  latestValuation: (Valuation & { liabilityId: string }) | null;
};

export type LiabilityPayload = {
  ownerId?: string | null;
  name: string;
  liabilityType: string;
  value?: number;
  valuationDate?: string;
  valuationMethod?: string;
  currency?: string;
  includeInNetWorth?: boolean;
  isActive?: boolean;
  notes?: string | null;
};

export type LiabilityUpdatePayload = Partial<Omit<LiabilityPayload, "value" | "valuationDate" | "valuationMethod">>;

export type ValuationPayload = {
  value: number;
  valuationDate: string;
  valuationMethod?: string;
  currency?: string;
  notes?: string | null;
};

export type ImportSummary = {
  importId: string;
  rowsProcessed: number;
  transactionsCreated: number;
  duplicatesSkipped: number;
  autoCategorized: number;
  uncategorized: number;
  createdTransactions: ImportedTransactionPreview[];
  duplicateTransactions: ImportedTransactionPreview[];
};

export type ImportedTransactionPreview = {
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
};
