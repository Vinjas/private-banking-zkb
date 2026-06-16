import { MigrationInterface, QueryRunner } from 'typeorm';

const primaryMemberId = '10d72077-1f1e-45ff-9f02-2b5a77fdc4c0';
const planId = '8c9f2a19-98cb-472c-9f03-8e9b67f9b7b1';
const certificateId = 'ff1fb866-5d56-42d3-80b0-824786b8d356';
const assumptionId = 'dca801b4-1199-4124-9447-af8e4ec7f9cc';
const startSnapshotId = 'cb2147d6-b4f7-4fa1-a8b8-19d5944287a9';
const currentSnapshotId = '9e851dcb-4375-4eb6-9d38-43820725352b';
const movementId = '53e617a2-026b-4843-a2e9-a2900221825e';

export class SeedSecondPillarCertificate202605251760000013000
  implements MigrationInterface
{
  name = 'SeedSecondPillarCertificate202605251760000013000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE "pension_plans"
      SET
        "provider" = 'Second Pillar',
        "employer" = NULL,
        "personnelNumber" = NULL,
        "insuranceNumber" = NULL,
        "retirementDate" = '2059-07-01',
        "degreeOccupationBps" = 10000,
        "currency" = 'CHF',
        "isActive" = 1,
        "notes" = 'Seeded from sanitized pension certificate values generated on 2026-05-25. Personal identifiers were intentionally omitted.',
        "ownerId" = '${primaryMemberId}'
      WHERE "id" = '${planId}'
    `);

    await queryRunner.query(`
      INSERT INTO "pension_plans"
        (
          "id",
          "provider",
          "employer",
          "ownerId",
          "personnelNumber",
          "insuranceNumber",
          "inceptionDate",
          "retirementDate",
          "degreeOccupationBps",
          "currency",
          "isActive",
          "notes"
        )
      SELECT
        '${planId}',
        'Second Pillar',
        NULL,
        '${primaryMemberId}',
        NULL,
        NULL,
        '2025-09-01',
        '2059-07-01',
        10000,
        'CHF',
        1,
        'Seeded from sanitized pension certificate values generated on 2026-05-25. Personal identifiers were intentionally omitted.'
      WHERE NOT EXISTS (SELECT 1 FROM "pension_plans" WHERE "id" = '${planId}')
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
          '2026-05-25',
          '2026-05-25',
          1285000,
          771000,
          840000,
          0,
          5500,
          5000000,
          0,
          0,
          NULL,
          '{"employeeMonthlyContributionMinor":28000,"employerMonthlyContributionMinor":42000}'
        )
      ON CONFLICT ("planId", "statementDate") DO UPDATE SET
        "certificateDate" = excluded."certificateDate",
        "savingsCapitalTotalMinor" = excluded."savingsCapitalTotalMinor",
        "savingsCapitalLobMinor" = excluded."savingsCapitalLobMinor",
        "annualSavingsContributionMinor" = excluded."annualSavingsContributionMinor",
        "annualIncomingOutgoingMinor" = excluded."annualIncomingOutgoingMinor",
        "annualInterestMinor" = excluded."annualInterestMinor",
        "maximumPurchaseMinor" = excluded."maximumPurchaseMinor",
        "residentialWithdrawalPossible" = excluded."residentialWithdrawalPossible",
        "existingPledge" = excluded."existingPledge",
        "rawText" = NULL,
        "notes" = excluded."notes"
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
          '2026-05-25',
          9600000,
          8400000,
          400,
          600,
          840000,
          250,
          'Synthetic second pillar assumptions for local demo data only. Monthly contribution fields are stored on the certificate notes.'
        )
    `);

    await queryRunner.query(`
      INSERT INTO "pension_snapshots"
        ("id", "snapshotDate", "provider", "pillarType", "ownerId", "valueMinor", "currency", "notes")
      VALUES
        (
          '${startSnapshotId}',
          '2026-01-01',
          'Second Pillar',
          'second_pillar',
          '${primaryMemberId}',
          965000,
          'CHF',
          'Synthetic second pillar capital at the start of the certificate year.'
        ),
        (
          '${currentSnapshotId}',
          '2026-05-25',
          'Second Pillar',
          'second_pillar',
          '${primaryMemberId}',
          1285000,
          'CHF',
          'Synthetic second pillar capital for demo use.'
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
          '${movementId}',
          '${planId}',
          '2026-05-25',
          'adjustment',
          840000,
          'CHF',
          COALESCE(
            (SELECT "id" FROM "pension_certificates" WHERE "planId" = '${planId}' AND "statementDate" = '2026-05-25'),
            '${certificateId}'
          ),
          'Synthetic annual second pillar savings contribution.'
        )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DELETE FROM "pension_movements" WHERE "id" = '${movementId}'`);
    await queryRunner.query(`DELETE FROM "pension_snapshots" WHERE "id" IN ('${startSnapshotId}', '${currentSnapshotId}')`);
    await queryRunner.query(`DELETE FROM "pension_projection_assumptions" WHERE "id" = '${assumptionId}'`);
    await queryRunner.query(`DELETE FROM "pension_certificates" WHERE "id" = '${certificateId}'`);
  }
}
