import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddEditableAssets1760000011000 implements MigrationInterface {
  name = 'AddEditableAssets1760000011000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "assets" (
        "id" varchar PRIMARY KEY NOT NULL,
        "ownerId" varchar,
        "name" varchar(120) NOT NULL,
        "assetType" varchar(80) NOT NULL,
        "currency" varchar(3) NOT NULL DEFAULT ('CHF'),
        "includeInNetWorth" boolean NOT NULL DEFAULT (1),
        "isActive" boolean NOT NULL DEFAULT (1),
        "notes" text,
        "createdAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        "updatedAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        CONSTRAINT "FK_assets_ownerId"
          FOREIGN KEY ("ownerId")
          REFERENCES "household_members" ("id")
          ON DELETE SET NULL
          ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_assets_owner_type_active" ON "assets" ("ownerId", "assetType", "isActive")`,
    );

    await queryRunner.query(`
      CREATE TABLE "asset_valuations" (
        "id" varchar PRIMARY KEY NOT NULL,
        "assetId" varchar NOT NULL,
        "valuationDate" date NOT NULL,
        "valueMinor" integer NOT NULL,
        "currency" varchar(3) NOT NULL DEFAULT ('CHF'),
        "valuationMethod" varchar(40) NOT NULL DEFAULT ('manual'),
        "confidenceBps" integer,
        "sourceSnapshotId" varchar,
        "notes" text,
        "createdAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        "updatedAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        CONSTRAINT "FK_asset_valuations_assetId"
          FOREIGN KEY ("assetId")
          REFERENCES "assets" ("id")
          ON DELETE CASCADE
          ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_asset_valuations_asset_date" ON "asset_valuations" ("assetId", "valuationDate")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_asset_valuations_date" ON "asset_valuations" ("valuationDate")`,
    );

    await queryRunner.query(`
      INSERT INTO "assets"
        ("id", "ownerId", "name", "assetType", "currency", "includeInNetWorth", "isActive", "notes")
      SELECT
        'asset:' || "id",
        "ownerId",
        "name",
        "assetType",
        "currency",
        1,
        1,
        'Migrated from legacy asset snapshot.'
      FROM "asset_snapshots"
    `);

    await queryRunner.query(`
      INSERT INTO "asset_valuations"
        (
          "id",
          "assetId",
          "valuationDate",
          "valueMinor",
          "currency",
          "valuationMethod",
          "confidenceBps",
          "sourceSnapshotId",
          "notes"
        )
      SELECT
        'valuation:' || "id",
        'asset:' || "id",
        "snapshotDate",
        "valueMinor",
        "currency",
        'legacy_snapshot',
        NULL,
        "id",
        "notes"
      FROM "asset_snapshots"
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_asset_valuations_date"`);
    await queryRunner.query(`DROP INDEX "IDX_asset_valuations_asset_date"`);
    await queryRunner.query(`DROP TABLE "asset_valuations"`);
    await queryRunner.query(`DROP INDEX "IDX_assets_owner_type_active"`);
    await queryRunner.query(`DROP TABLE "assets"`);
  }
}
