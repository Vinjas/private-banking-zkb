import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1760000000000 implements MigrationInterface {
  name = 'InitialSchema1760000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "accounts" (
        "id" varchar PRIMARY KEY NOT NULL,
        "source" varchar(64) NOT NULL,
        "name" varchar(160) NOT NULL,
        "currency" varchar(3) NOT NULL DEFAULT ('CHF'),
        "externalId" varchar(80),
        "isActive" boolean NOT NULL DEFAULT (1),
        "createdAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        "updatedAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP)
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_accounts_source_name" ON "accounts" ("source", "name")`,
    );

    await queryRunner.query(`
      CREATE TABLE "import_batches" (
        "id" varchar PRIMARY KEY NOT NULL,
        "source" varchar(64) NOT NULL,
        "originalFileName" varchar(255) NOT NULL,
        "fileSha256" varchar(64) NOT NULL,
        "status" varchar(32) NOT NULL DEFAULT ('pending'),
        "rowsProcessed" integer NOT NULL DEFAULT (0),
        "transactionsCreated" integer NOT NULL DEFAULT (0),
        "duplicatesSkipped" integer NOT NULL DEFAULT (0),
        "autoCategorized" integer NOT NULL DEFAULT (0),
        "uncategorized" integer NOT NULL DEFAULT (0),
        "errorMessage" text,
        "createdAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        "updatedAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP)
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "categories" (
        "id" varchar PRIMARY KEY NOT NULL,
        "name" varchar(120) NOT NULL,
        "color" varchar(7),
        "icon" varchar(80),
        "isActive" boolean NOT NULL DEFAULT (1),
        "createdAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        "updatedAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP)
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_categories_name" ON "categories" ("name")`,
    );

    await queryRunner.query(`
      CREATE TABLE "category_rules" (
        "id" varchar PRIMARY KEY NOT NULL,
        "source" varchar(64),
        "field" varchar(40) NOT NULL,
        "operator" varchar(40) NOT NULL,
        "pattern" varchar(255) NOT NULL,
        "caseSensitive" boolean NOT NULL DEFAULT (0),
        "priority" integer NOT NULL DEFAULT (100),
        "enabled" boolean NOT NULL DEFAULT (1),
        "categoryId" varchar NOT NULL,
        "createdAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        "updatedAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        CONSTRAINT "FK_category_rules_categoryId"
          FOREIGN KEY ("categoryId")
          REFERENCES "categories" ("id")
          ON DELETE CASCADE
          ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_category_rules_source_priority" ON "category_rules" ("source", "priority")`,
    );

    await queryRunner.query(`
      CREATE TABLE "transactions" (
        "id" varchar PRIMARY KEY NOT NULL,
        "importIdentityHash" varchar(64) NOT NULL,
        "source" varchar(64) NOT NULL,
        "bookingDate" date NOT NULL,
        "valueDate" date,
        "description" text NOT NULL,
        "merchant" varchar(180),
        "amountMinor" integer NOT NULL,
        "currency" varchar(3) NOT NULL,
        "balanceAfterMinor" integer,
        "externalReference" varchar(120),
        "referenceNumber" varchar(120),
        "paymentPurpose" text,
        "details" text,
        "categorizationStatus" varchar(32) NOT NULL DEFAULT ('uncategorized'),
        "categorizationConfidence" real,
        "accountId" varchar,
        "importBatchId" varchar NOT NULL,
        "categoryId" varchar,
        "categorizationRuleId" varchar,
        "createdAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        "updatedAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        CONSTRAINT "FK_transactions_accountId"
          FOREIGN KEY ("accountId")
          REFERENCES "accounts" ("id")
          ON DELETE NO ACTION
          ON UPDATE NO ACTION,
        CONSTRAINT "FK_transactions_importBatchId"
          FOREIGN KEY ("importBatchId")
          REFERENCES "import_batches" ("id")
          ON DELETE CASCADE
          ON UPDATE NO ACTION,
        CONSTRAINT "FK_transactions_categoryId"
          FOREIGN KEY ("categoryId")
          REFERENCES "categories" ("id")
          ON DELETE SET NULL
          ON UPDATE NO ACTION,
        CONSTRAINT "FK_transactions_categorizationRuleId"
          FOREIGN KEY ("categorizationRuleId")
          REFERENCES "category_rules" ("id")
          ON DELETE SET NULL
          ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_transactions_importIdentityHash" ON "transactions" ("importIdentityHash")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_transactions_bookingDate" ON "transactions" ("bookingDate")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_transactions_categoryId" ON "transactions" ("categoryId")`,
    );

    await queryRunner.query(`
      CREATE TABLE "asset_snapshots" (
        "id" varchar PRIMARY KEY NOT NULL,
        "snapshotDate" date NOT NULL,
        "name" varchar(120) NOT NULL,
        "assetType" varchar(80) NOT NULL,
        "valueMinor" integer NOT NULL,
        "currency" varchar(3) NOT NULL DEFAULT ('CHF'),
        "notes" text,
        "createdAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        "updatedAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP)
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_asset_snapshots_snapshotDate" ON "asset_snapshots" ("snapshotDate")`,
    );

    await queryRunner.query(`
      CREATE TABLE "liability_snapshots" (
        "id" varchar PRIMARY KEY NOT NULL,
        "snapshotDate" date NOT NULL,
        "name" varchar(120) NOT NULL,
        "liabilityType" varchar(80) NOT NULL,
        "valueMinor" integer NOT NULL,
        "currency" varchar(3) NOT NULL DEFAULT ('CHF'),
        "notes" text,
        "createdAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        "updatedAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP)
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_liability_snapshots_snapshotDate" ON "liability_snapshots" ("snapshotDate")`,
    );

    await queryRunner.query(`
      CREATE TABLE "pension_snapshots" (
        "id" varchar PRIMARY KEY NOT NULL,
        "snapshotDate" date NOT NULL,
        "provider" varchar(120) NOT NULL,
        "pillarType" varchar(80) NOT NULL,
        "valueMinor" integer NOT NULL,
        "currency" varchar(3) NOT NULL DEFAULT ('CHF'),
        "notes" text,
        "createdAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        "updatedAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP)
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_pension_snapshots_snapshotDate" ON "pension_snapshots" ("snapshotDate")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_pension_snapshots_snapshotDate"`);
    await queryRunner.query(`DROP TABLE "pension_snapshots"`);
    await queryRunner.query(`DROP INDEX "IDX_liability_snapshots_snapshotDate"`);
    await queryRunner.query(`DROP TABLE "liability_snapshots"`);
    await queryRunner.query(`DROP INDEX "IDX_asset_snapshots_snapshotDate"`);
    await queryRunner.query(`DROP TABLE "asset_snapshots"`);
    await queryRunner.query(`DROP INDEX "IDX_transactions_categoryId"`);
    await queryRunner.query(`DROP INDEX "IDX_transactions_bookingDate"`);
    await queryRunner.query(`DROP INDEX "IDX_transactions_importIdentityHash"`);
    await queryRunner.query(`DROP TABLE "transactions"`);
    await queryRunner.query(`DROP INDEX "IDX_category_rules_source_priority"`);
    await queryRunner.query(`DROP TABLE "category_rules"`);
    await queryRunner.query(`DROP INDEX "IDX_categories_name"`);
    await queryRunner.query(`DROP TABLE "categories"`);
    await queryRunner.query(`DROP TABLE "import_batches"`);
    await queryRunner.query(`DROP INDEX "IDX_accounts_source_name"`);
    await queryRunner.query(`DROP TABLE "accounts"`);
  }
}

