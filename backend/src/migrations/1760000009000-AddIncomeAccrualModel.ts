import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddIncomeAccrualModel1760000009000
  implements MigrationInterface
{
  name = 'AddIncomeAccrualModel1760000009000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "income_sources" (
        "id" varchar PRIMARY KEY NOT NULL,
        "name" varchar(120) NOT NULL,
        "sourceType" varchar(40) NOT NULL,
        "currency" varchar(3) NOT NULL DEFAULT ('CHF'),
        "isActive" boolean NOT NULL DEFAULT (1),
        "notes" text,
        "createdAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        "updatedAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP)
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_income_sources_type_active" ON "income_sources" ("sourceType", "isActive")`,
    );

    await queryRunner.query(`
      CREATE TABLE "income_accrual_rules" (
        "id" varchar PRIMARY KEY NOT NULL,
        "sourceId" varchar NOT NULL,
        "linkedPensionPlanId" varchar,
        "name" varchar(120) NOT NULL,
        "componentType" varchar(40) NOT NULL,
        "amountBasis" varchar(40) NOT NULL,
        "grossAmountMinor" integer,
        "netAmountMinor" integer,
        "annualAmountMinor" integer,
        "formulaKey" varchar(160),
        "accrualMode" varchar(40) NOT NULL,
        "paymentFrequency" varchar(40) NOT NULL,
        "paymentMonth" integer,
        "paymentDay" integer,
        "startDate" date NOT NULL,
        "endDate" date,
        "includeInCashflow" boolean NOT NULL DEFAULT (0),
        "includeInAccruedIncome" boolean NOT NULL DEFAULT (1),
        "includeInNetWorth" boolean NOT NULL DEFAULT (0),
        "confidenceBps" integer,
        "currency" varchar(3) NOT NULL DEFAULT ('CHF'),
        "isActive" boolean NOT NULL DEFAULT (1),
        "notes" text,
        "createdAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        "updatedAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        CONSTRAINT "FK_income_accrual_rules_sourceId"
          FOREIGN KEY ("sourceId")
          REFERENCES "income_sources" ("id")
          ON DELETE CASCADE
          ON UPDATE NO ACTION,
        CONSTRAINT "FK_income_accrual_rules_linkedPensionPlanId"
          FOREIGN KEY ("linkedPensionPlanId")
          REFERENCES "pension_plans" ("id")
          ON DELETE SET NULL
          ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_income_accrual_rules_source_active" ON "income_accrual_rules" ("sourceId", "isActive")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_income_accrual_rules_component_active" ON "income_accrual_rules" ("componentType", "isActive")`,
    );

    await queryRunner.query(`
      CREATE TABLE "income_accrual_entries" (
        "id" varchar PRIMARY KEY NOT NULL,
        "sourceId" varchar NOT NULL,
        "ruleId" varchar NOT NULL,
        "periodKey" varchar(7) NOT NULL,
        "periodStart" date NOT NULL,
        "cashAmountMinor" integer NOT NULL DEFAULT (0),
        "accruedAmountMinor" integer NOT NULL DEFAULT (0),
        "expectedPaymentAmountMinor" integer NOT NULL DEFAULT (0),
        "confidenceBps" integer,
        "currency" varchar(3) NOT NULL DEFAULT ('CHF'),
        "generatedAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        "notes" text,
        "createdAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        "updatedAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        CONSTRAINT "FK_income_accrual_entries_sourceId"
          FOREIGN KEY ("sourceId")
          REFERENCES "income_sources" ("id")
          ON DELETE CASCADE
          ON UPDATE NO ACTION,
        CONSTRAINT "FK_income_accrual_entries_ruleId"
          FOREIGN KEY ("ruleId")
          REFERENCES "income_accrual_rules" ("id")
          ON DELETE CASCADE
          ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_income_accrual_entries_period_source" ON "income_accrual_entries" ("periodKey", "sourceId")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_income_accrual_entries_rule_period" ON "income_accrual_entries" ("ruleId", "periodKey")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "IDX_income_accrual_entries_rule_period"`,
    );
    await queryRunner.query(
      `DROP INDEX "IDX_income_accrual_entries_period_source"`,
    );
    await queryRunner.query(`DROP TABLE "income_accrual_entries"`);
    await queryRunner.query(
      `DROP INDEX "IDX_income_accrual_rules_component_active"`,
    );
    await queryRunner.query(
      `DROP INDEX "IDX_income_accrual_rules_source_active"`,
    );
    await queryRunner.query(`DROP TABLE "income_accrual_rules"`);
    await queryRunner.query(`DROP INDEX "IDX_income_sources_type_active"`);
    await queryRunner.query(`DROP TABLE "income_sources"`);
  }
}
