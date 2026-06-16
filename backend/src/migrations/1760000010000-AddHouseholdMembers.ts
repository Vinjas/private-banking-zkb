import { MigrationInterface, QueryRunner } from 'typeorm';

const primaryMemberId = '10d72077-1f1e-45ff-9f02-2b5a77fdc4c0';
const spouseMemberId = '8edb9318-7a31-4c2e-a41d-ef397135c3f2';

export class AddHouseholdMembers1760000010000 implements MigrationInterface {
  name = 'AddHouseholdMembers1760000010000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "household_members" (
        "id" varchar PRIMARY KEY NOT NULL,
        "displayName" varchar(120) NOT NULL,
        "role" varchar(40) NOT NULL,
        "currency" varchar(3) NOT NULL DEFAULT ('CHF'),
        "isActive" boolean NOT NULL DEFAULT (1),
        "notes" text,
        "createdAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        "updatedAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP)
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_household_members_role_active" ON "household_members" ("role", "isActive")`,
    );

    await queryRunner.query(`
      INSERT INTO "household_members"
        ("id", "displayName", "role", "currency", "isActive", "notes")
      VALUES
        (
          '${primaryMemberId}',
          'Member A',
          'primary',
          'CHF',
          1,
          'Default household member. Existing historical data is assigned here.'
        ),
        (
          '${spouseMemberId}',
          'Member B',
          'partner',
          'CHF',
          1,
          'Second household member placeholder for future configuration.'
        )
    `);

    const ownerTables = [
      'accounts',
      'transactions',
      'income_sources',
      'asset_snapshots',
      'liability_snapshots',
      'pension_plans',
      'pension_snapshots',
    ];

    for (const table of ownerTables) {
      await queryRunner.query(
        `ALTER TABLE "${table}" ADD COLUMN "ownerId" varchar DEFAULT ('${primaryMemberId}')`,
      );
      await queryRunner.query(
        `CREATE INDEX "IDX_${table}_ownerId" ON "${table}" ("ownerId")`,
      );
      await queryRunner.query(
        `UPDATE "${table}" SET "ownerId" = '${primaryMemberId}' WHERE "ownerId" IS NULL`,
      );
    }

    await queryRunner.query(`
      CREATE TABLE "transaction_splits" (
        "id" varchar PRIMARY KEY NOT NULL,
        "transactionId" varchar NOT NULL,
        "ownerId" varchar NOT NULL,
        "shareBps" integer,
        "amountMinor" integer NOT NULL,
        "currency" varchar(3) NOT NULL DEFAULT ('CHF'),
        "splitType" varchar(40) NOT NULL DEFAULT ('personal'),
        "notes" text,
        "createdAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        "updatedAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        CONSTRAINT "FK_transaction_splits_transactionId"
          FOREIGN KEY ("transactionId")
          REFERENCES "transactions" ("id")
          ON DELETE CASCADE
          ON UPDATE NO ACTION,
        CONSTRAINT "FK_transaction_splits_ownerId"
          FOREIGN KEY ("ownerId")
          REFERENCES "household_members" ("id")
          ON DELETE CASCADE
          ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_transaction_splits_transaction_owner" ON "transaction_splits" ("transactionId", "ownerId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_transaction_splits_owner_type" ON "transaction_splits" ("ownerId", "splitType")`,
    );

    await queryRunner.query(`
      INSERT INTO "transaction_splits"
        ("id", "transactionId", "ownerId", "shareBps", "amountMinor", "currency", "splitType", "notes")
      SELECT
        "id" || ':${primaryMemberId}',
        "id",
        '${primaryMemberId}',
        10000,
        "amountMinor",
        "currency",
        'personal',
        'Initial full allocation to Member A.'
      FROM "transactions"
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_transaction_splits_owner_type"`);
    await queryRunner.query(
      `DROP INDEX "IDX_transaction_splits_transaction_owner"`,
    );
    await queryRunner.query(`DROP TABLE "transaction_splits"`);

    const ownerTables = [
      'accounts',
      'transactions',
      'income_sources',
      'asset_snapshots',
      'liability_snapshots',
      'pension_plans',
      'pension_snapshots',
    ];

    for (const table of ownerTables) {
      await queryRunner.query(`DROP INDEX "IDX_${table}_ownerId"`);
    }

    await queryRunner.query(`DROP INDEX "IDX_household_members_role_active"`);
    await queryRunner.query(`DROP TABLE "household_members"`);

    // SQLite cannot drop added columns without rebuilding each table. Keeping
    // nullable ownerId columns is acceptable if this migration is reverted
    // during local experimentation.
  }
}
