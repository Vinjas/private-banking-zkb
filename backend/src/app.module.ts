import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AnalyticsModule } from './analytics/analytics.module';
import { CatalogModule } from './catalog/catalog.module';
import { CategorizationModule } from './categorization/categorization.module';
import { dataSourceOptions } from './config/typeorm.config';
import { DashboardModule } from './dashboard/dashboard.module';
import { HouseholdModule } from './household/household.module';
import { IncomeModule } from './income/income.module';
import { ImportsModule } from './imports/imports.module';
import { PensionModule } from './pension/pension.module';
import { TransactionsModule } from './transactions/transactions.module';
import { WealthModule } from './wealth/wealth.module';

@Module({
  imports: [
    TypeOrmModule.forRoot(dataSourceOptions),
    AnalyticsModule,
    CatalogModule,
    CategorizationModule,
    DashboardModule,
    HouseholdModule,
    IncomeModule,
    ImportsModule,
    PensionModule,
    TransactionsModule,
    WealthModule,
  ],
})
export class AppModule {}
