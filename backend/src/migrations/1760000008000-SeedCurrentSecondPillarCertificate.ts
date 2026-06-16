import { MigrationInterface, QueryRunner } from 'typeorm';

const planId = '8c9f2a19-98cb-472c-9f03-8e9b67f9b7b1';
const certificateId = '57d00eac-0b29-4149-bf74-0c5dc5612af5';
const assumptionId = '935b7325-fd8f-43b9-a01e-f65bc19076dd';
const currentSnapshotId = 'de401b65-a12f-4335-a8e8-4d48e5db33c5';
const previousSnapshotId = '93a3453b-b14d-47af-9e67-5f745f226a69';

export class SeedCurrentSecondPillarCertificate1760000008000
  implements MigrationInterface
{
  name = 'SeedCurrentSecondPillarCertificate1760000008000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO "pension_plans"
        (
          "id",
          "provider",
          "employer",
          "inceptionDate",
          "retirementDate",
          "degreeOccupationBps",
          "currency",
          "isActive",
          "notes"
        )
      VALUES
        (
          '${planId}',
          'Second Pillar Provider',
          NULL,
          '2025-09-01',
          '2059-07-01',
          10000,
          'CHF',
          1,
          'Seeded from sanitized pension certificate values generated on 2026-05-11. Personal identifiers were intentionally omitted.'
        )
    `);

    await queryRunner.query(`
      INSERT INTO "pension_certificates"
        (
          "id",
          "planId",
          "certificateDate",
          "statementDate",
          "savingsCapitalTotalMinor",
          "savingsCapitalLobMinor",
          "annualSavingsContributionMinor",
          "annualIncomingOutgoingMinor",
          "annualInterestMinor",
          "maximumPurchaseMinor",
          "residentialWithdrawalPossible",
          "existingPledge",
          "rawText",
          "notes"
        )
      VALUES
        (
          '${certificateId}',
          '${planId}',
          '2026-05-11',
          '2026-05-11',
          1250000,
          750000,
          840000,
          0,
          5000,
          5000000,
          0,
          0,
          NULL,
          'Synthetic demo certificate values. No personal certificate text or real pension values are stored in this migration.'
        )
    `);

    await queryRunner.query(`
      INSERT INTO "pension_projection_assumptions"
        (
          "id",
          "planId",
          "validFrom",
          "annualSalaryMinor",
          "insuredSalaryMinor",
          "employeeContributionRateBps",
          "employerContributionRateBps",
          "annualSavingsContributionMinor",
          "expectedAnnualInterestRateBps",
          "notes"
        )
      VALUES
        (
          '${assumptionId}',
          '${planId}',
          '2026-05-11',
          9600000,
          8400000,
          400,
          600,
          840000,
          250,
          'Synthetic second pillar projection assumptions for local demo data only.'
        )
    `);

    await queryRunner.query(`
      INSERT INTO "pension_movements"
        (
          "id",
          "planId",
          "movementDate",
          "movementType",
          "amountMinor",
          "currency",
          "sourceCertificateId",
          "remarks"
        )
      VALUES
        (
          'b64bb375-03d2-431c-a482-fbf180564204',
          '${planId}',
          '2026-05-11',
          'adjustment',
          280000,
          'CHF',
          '${certificateId}',
          'Synthetic year-to-date savings capital increase.'
        ),
        (
          '782017e0-33be-4345-974b-bb45419fc7c8',
          '${planId}',
          '2026-05-11',
          'interest',
          5000,
          'CHF',
          '${certificateId}',
          'Synthetic year-to-date interest.'
        )
    `);

    await queryRunner.query(`
      INSERT INTO "pension_snapshots"
        ("id", "snapshotDate", "provider", "pillarType", "valueMinor", "currency", "notes")
      VALUES
        (
          '${previousSnapshotId}',
          '2026-01-01',
          'Second Pillar Provider',
          'second_pillar',
          965000,
          'CHF',
          'Synthetic savings capital at start of 2026.'
        ),
        (
          '${currentSnapshotId}',
          '2026-05-11',
          'Second Pillar Provider',
          'second_pillar',
          1250000,
          'CHF',
          'Synthetic vested benefits value for demo use.'
        )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM "pension_snapshots"
      WHERE "id" IN ('${previousSnapshotId}', '${currentSnapshotId}')
    `);

    await queryRunner.query(`
      DELETE FROM "pension_projection_assumptions"
      WHERE "id" = '${assumptionId}'
    `);

    await queryRunner.query(`
      DELETE FROM "pension_movements"
      WHERE "planId" = '${planId}'
    `);

    await queryRunner.query(`
      DELETE FROM "pension_certificates"
      WHERE "id" = '${certificateId}'
    `);

    await queryRunner.query(`
      DELETE FROM "pension_plans"
      WHERE "id" = '${planId}'
    `);
  }
}
