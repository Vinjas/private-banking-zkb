import { MigrationInterface, QueryRunner } from 'typeorm';

const primaryMemberId = '10d72077-1f1e-45ff-9f02-2b5a77fdc4c0';
const spouseMemberId = '8edb9318-7a31-4c2e-a41d-ef397135c3f2';

const dashboardViews = [
  ['f10fd58c-4d88-4c71-9e81-8c3310de953b', 'Hogar', 'household', null, 1],
  [
    'c8b2d1f2-9826-4d07-95e8-80110fbab322',
    'Member A',
    'member',
    primaryMemberId,
    0,
  ],
  [
    'ec63b38d-8f4e-44ec-bf7d-3ae51e31bfbd',
    'Member B',
    'member',
    spouseMemberId,
    0,
  ],
] as const;

const tags = [
  ['2b7249a2-43dc-4c03-bbda-8957e46d674e', 'one-off', '#64748B', 'asterisk'],
  [
    'ceef4e28-0866-45a0-84e4-5bf9156bc0cb',
    'reimbursable',
    '#0F766E',
    'receipt',
  ],
  ['7f31b7c4-4c1c-4633-8980-d7e65c6733e1', 'vacation', '#0284C7', 'plane'],
  ['e42df38a-7a91-4f29-a17a-f6a67cd6aa85', 'shared', '#7C3AED', 'users'],
  ['dfe942c4-35c4-4e81-9131-61ff3d77d584', 'car', '#A16207', 'car'],
] as const;

export class AddPlanningAndGovernanceModels1760000012000
  implements MigrationInterface
{
  name = 'AddPlanningAndGovernanceModels1760000012000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "liabilities" (
        "id" varchar PRIMARY KEY NOT NULL,
        "ownerId" varchar,
        "name" varchar(120) NOT NULL,
        "liabilityType" varchar(80) NOT NULL,
        "currency" varchar(3) NOT NULL DEFAULT ('CHF'),
        "includeInNetWorth" boolean NOT NULL DEFAULT (1),
        "isActive" boolean NOT NULL DEFAULT (1),
        "notes" text,
        "createdAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        "updatedAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        CONSTRAINT "FK_liabilities_ownerId"
          FOREIGN KEY ("ownerId")
          REFERENCES "household_members" ("id")
          ON DELETE SET NULL
          ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_liabilities_owner_type_active" ON "liabilities" ("ownerId", "liabilityType", "isActive")`,
    );

    await queryRunner.query(`
      CREATE TABLE "liability_valuations" (
        "id" varchar PRIMARY KEY NOT NULL,
        "liabilityId" varchar NOT NULL,
        "valuationDate" date NOT NULL,
        "valueMinor" integer NOT NULL,
        "currency" varchar(3) NOT NULL DEFAULT ('CHF'),
        "valuationMethod" varchar(40) NOT NULL DEFAULT ('manual'),
        "confidenceBps" integer,
        "sourceSnapshotId" varchar,
        "notes" text,
        "createdAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        "updatedAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        CONSTRAINT "FK_liability_valuations_liabilityId"
          FOREIGN KEY ("liabilityId")
          REFERENCES "liabilities" ("id")
          ON DELETE CASCADE
          ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_liability_valuations_liability_date" ON "liability_valuations" ("liabilityId", "valuationDate")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_liability_valuations_date" ON "liability_valuations" ("valuationDate")`,
    );

    await queryRunner.query(`
      INSERT INTO "liabilities"
        ("id", "ownerId", "name", "liabilityType", "currency", "includeInNetWorth", "isActive", "notes")
      SELECT
        'liability:' || "id",
        "ownerId",
        "name",
        "liabilityType",
        "currency",
        1,
        1,
        'Migrated from legacy liability snapshot.'
      FROM "liability_snapshots"
    `);

    await queryRunner.query(`
      INSERT INTO "liability_valuations"
        (
          "id",
          "liabilityId",
          "valuationDate",
          "valueMinor",
          "currency",
          "valuationMethod",
          "confidenceBps",
          "sourceSnapshotId",
          "notes"
        )
      SELECT
        'liability-valuation:' || "id",
        'liability:' || "id",
        "snapshotDate",
        "valueMinor",
        "currency",
        'legacy_snapshot',
        NULL,
        "id",
        "notes"
      FROM "liability_snapshots"
    `);

    await queryRunner.query(`
      CREATE TABLE "dashboard_views" (
        "id" varchar PRIMARY KEY NOT NULL,
        "name" varchar(120) NOT NULL,
        "memberScope" varchar(40) NOT NULL,
        "memberId" varchar,
        "dateRangePreset" varchar(40) NOT NULL DEFAULT ('current_month'),
        "includeCashflow" boolean NOT NULL DEFAULT (1),
        "includeAccruals" boolean NOT NULL DEFAULT (1),
        "includePension" boolean NOT NULL DEFAULT (1),
        "includeAssets" boolean NOT NULL DEFAULT (1),
        "includeLiabilities" boolean NOT NULL DEFAULT (1),
        "isDefault" boolean NOT NULL DEFAULT (0),
        "notes" text,
        "createdAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        "updatedAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        CONSTRAINT "FK_dashboard_views_memberId"
          FOREIGN KEY ("memberId")
          REFERENCES "household_members" ("id")
          ON DELETE SET NULL
          ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_dashboard_views_scope_default" ON "dashboard_views" ("memberScope", "isDefault")`,
    );

    for (const [id, name, memberScope, memberId, isDefault] of dashboardViews) {
      await queryRunner.query(`
        INSERT INTO "dashboard_views"
          (
            "id",
            "name",
            "memberScope",
            "memberId",
            "dateRangePreset",
            "includeCashflow",
            "includeAccruals",
            "includePension",
            "includeAssets",
            "includeLiabilities",
            "isDefault",
            "notes"
          )
        VALUES
          (
            '${id}',
            '${name}',
            '${memberScope}',
            ${memberId === null ? 'NULL' : `'${memberId}'`},
            'current_month',
            1,
            1,
            1,
            1,
            1,
            ${isDefault},
            'Seeded dashboard view.'
          )
      `);
    }

    await queryRunner.query(`
      CREATE TABLE "budgets" (
        "id" varchar PRIMARY KEY NOT NULL,
        "name" varchar(120) NOT NULL,
        "memberScope" varchar(40) NOT NULL,
        "ownerId" varchar,
        "periodKey" varchar(7) NOT NULL,
        "periodStart" date NOT NULL,
        "periodEnd" date,
        "totalLimitMinor" integer,
        "savingsTargetMinor" integer,
        "currency" varchar(3) NOT NULL DEFAULT ('CHF'),
        "isActive" boolean NOT NULL DEFAULT (1),
        "notes" text,
        "createdAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        "updatedAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        CONSTRAINT "FK_budgets_ownerId"
          FOREIGN KEY ("ownerId")
          REFERENCES "household_members" ("id")
          ON DELETE SET NULL
          ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_budgets_owner_period" ON "budgets" ("ownerId", "periodKey")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_budgets_scope_period" ON "budgets" ("memberScope", "periodKey")`,
    );

    await queryRunner.query(`
      CREATE TABLE "budget_categories" (
        "id" varchar PRIMARY KEY NOT NULL,
        "budgetId" varchar NOT NULL,
        "categoryId" varchar NOT NULL,
        "limitMinor" integer NOT NULL,
        "currency" varchar(3) NOT NULL DEFAULT ('CHF'),
        "rolloverEnabled" boolean NOT NULL DEFAULT (1),
        "notes" text,
        "createdAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        "updatedAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        CONSTRAINT "FK_budget_categories_budgetId"
          FOREIGN KEY ("budgetId")
          REFERENCES "budgets" ("id")
          ON DELETE CASCADE
          ON UPDATE NO ACTION,
        CONSTRAINT "FK_budget_categories_categoryId"
          FOREIGN KEY ("categoryId")
          REFERENCES "categories" ("id")
          ON DELETE CASCADE
          ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_budget_categories_budget_category" ON "budget_categories" ("budgetId", "categoryId")`,
    );

    await queryRunner.query(`
      CREATE TABLE "recurring_expense_rules" (
        "id" varchar PRIMARY KEY NOT NULL,
        "ownerId" varchar,
        "categoryId" varchar,
        "name" varchar(120) NOT NULL,
        "expectedAmountMinor" integer NOT NULL,
        "currency" varchar(3) NOT NULL DEFAULT ('CHF'),
        "frequency" varchar(40) NOT NULL,
        "paymentDay" integer,
        "paymentMonth" integer,
        "startDate" date NOT NULL,
        "endDate" date,
        "confidenceBps" integer,
        "includeInForecast" boolean NOT NULL DEFAULT (1),
        "isActive" boolean NOT NULL DEFAULT (1),
        "notes" text,
        "createdAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        "updatedAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        CONSTRAINT "FK_recurring_expense_rules_ownerId"
          FOREIGN KEY ("ownerId")
          REFERENCES "household_members" ("id")
          ON DELETE SET NULL
          ON UPDATE NO ACTION,
        CONSTRAINT "FK_recurring_expense_rules_categoryId"
          FOREIGN KEY ("categoryId")
          REFERENCES "categories" ("id")
          ON DELETE SET NULL
          ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_recurring_expense_rules_owner_active" ON "recurring_expense_rules" ("ownerId", "isActive")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_recurring_expense_rules_category_active" ON "recurring_expense_rules" ("categoryId", "isActive")`,
    );

    await queryRunner.query(`
      CREATE TABLE "recurring_expense_entries" (
        "id" varchar PRIMARY KEY NOT NULL,
        "ruleId" varchar NOT NULL,
        "periodKey" varchar(7) NOT NULL,
        "expectedDate" date NOT NULL,
        "expectedAmountMinor" integer NOT NULL,
        "currency" varchar(3) NOT NULL DEFAULT ('CHF'),
        "matchedTransactionId" varchar,
        "status" varchar(40) NOT NULL DEFAULT ('expected'),
        "notes" text,
        "createdAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        "updatedAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        CONSTRAINT "FK_recurring_expense_entries_ruleId"
          FOREIGN KEY ("ruleId")
          REFERENCES "recurring_expense_rules" ("id")
          ON DELETE CASCADE
          ON UPDATE NO ACTION,
        CONSTRAINT "FK_recurring_expense_entries_matchedTransactionId"
          FOREIGN KEY ("matchedTransactionId")
          REFERENCES "transactions" ("id")
          ON DELETE SET NULL
          ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_recurring_expense_entries_period_rule" ON "recurring_expense_entries" ("periodKey", "ruleId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_recurring_expense_entries_expected_date" ON "recurring_expense_entries" ("expectedDate")`,
    );

    await queryRunner.query(`
      CREATE TABLE "tags" (
        "id" varchar PRIMARY KEY NOT NULL,
        "name" varchar(80) NOT NULL,
        "color" varchar(7),
        "icon" varchar(80),
        "isActive" boolean NOT NULL DEFAULT (1),
        "createdAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        "updatedAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP)
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_tags_name" ON "tags" ("name")`,
    );

    for (const [id, name, color, icon] of tags) {
      await queryRunner.query(`
        INSERT INTO "tags" ("id", "name", "color", "icon", "isActive")
        VALUES ('${id}', '${name}', '${color}', '${icon}', 1)
      `);
    }

    await queryRunner.query(`
      CREATE TABLE "transaction_tags" (
        "id" varchar PRIMARY KEY NOT NULL,
        "transactionId" varchar NOT NULL,
        "tagId" varchar NOT NULL,
        "createdAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        CONSTRAINT "FK_transaction_tags_transactionId"
          FOREIGN KEY ("transactionId")
          REFERENCES "transactions" ("id")
          ON DELETE CASCADE
          ON UPDATE NO ACTION,
        CONSTRAINT "FK_transaction_tags_tagId"
          FOREIGN KEY ("tagId")
          REFERENCES "tags" ("id")
          ON DELETE CASCADE
          ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_transaction_tags_transaction_tag" ON "transaction_tags" ("transactionId", "tagId")`,
    );

    await queryRunner.query(`
      CREATE TABLE "audit_events" (
        "id" varchar PRIMARY KEY NOT NULL,
        "entityType" varchar(80) NOT NULL,
        "entityId" varchar NOT NULL,
        "action" varchar(80) NOT NULL,
        "actorType" varchar(80),
        "actorId" varchar,
        "beforeJson" text,
        "afterJson" text,
        "notes" text,
        "createdAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP)
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_audit_events_entity" ON "audit_events" ("entityType", "entityId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_audit_events_createdAt" ON "audit_events" ("createdAt")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_audit_events_createdAt"`);
    await queryRunner.query(`DROP INDEX "IDX_audit_events_entity"`);
    await queryRunner.query(`DROP TABLE "audit_events"`);
    await queryRunner.query(`DROP INDEX "IDX_transaction_tags_transaction_tag"`);
    await queryRunner.query(`DROP TABLE "transaction_tags"`);
    await queryRunner.query(`DROP INDEX "IDX_tags_name"`);
    await queryRunner.query(`DROP TABLE "tags"`);
    await queryRunner.query(
      `DROP INDEX "IDX_recurring_expense_entries_expected_date"`,
    );
    await queryRunner.query(
      `DROP INDEX "IDX_recurring_expense_entries_period_rule"`,
    );
    await queryRunner.query(`DROP TABLE "recurring_expense_entries"`);
    await queryRunner.query(
      `DROP INDEX "IDX_recurring_expense_rules_category_active"`,
    );
    await queryRunner.query(
      `DROP INDEX "IDX_recurring_expense_rules_owner_active"`,
    );
    await queryRunner.query(`DROP TABLE "recurring_expense_rules"`);
    await queryRunner.query(`DROP INDEX "IDX_budget_categories_budget_category"`);
    await queryRunner.query(`DROP TABLE "budget_categories"`);
    await queryRunner.query(`DROP INDEX "IDX_budgets_scope_period"`);
    await queryRunner.query(`DROP INDEX "IDX_budgets_owner_period"`);
    await queryRunner.query(`DROP TABLE "budgets"`);
    await queryRunner.query(`DROP INDEX "IDX_dashboard_views_scope_default"`);
    await queryRunner.query(`DROP TABLE "dashboard_views"`);
    await queryRunner.query(`DROP INDEX "IDX_liability_valuations_date"`);
    await queryRunner.query(
      `DROP INDEX "IDX_liability_valuations_liability_date"`,
    );
    await queryRunner.query(`DROP TABLE "liability_valuations"`);
    await queryRunner.query(`DROP INDEX "IDX_liabilities_owner_type_active"`);
    await queryRunner.query(`DROP TABLE "liabilities"`);
  }
}
