import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSecondPillarPensionModel1760000007000
  implements MigrationInterface
{
  name = 'AddSecondPillarPensionModel1760000007000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "pension_plans" (
        "id" varchar PRIMARY KEY NOT NULL,
        "provider" varchar(120) NOT NULL,
        "employer" varchar(120),
        "personnelNumber" varchar(80),
        "insuranceNumber" varchar(80),
        "inceptionDate" date,
        "retirementDate" date,
        "degreeOccupationBps" integer,
        "currency" varchar(3) NOT NULL DEFAULT ('CHF'),
        "isActive" boolean NOT NULL DEFAULT (1),
        "notes" text,
        "createdAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        "updatedAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP)
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_pension_plans_provider_employer_personnel" ON "pension_plans" ("provider", "employer", "personnelNumber")`,
    );

    await queryRunner.query(`
      CREATE TABLE "pension_certificates" (
        "id" varchar PRIMARY KEY NOT NULL,
        "planId" varchar NOT NULL,
        "certificateDate" date NOT NULL,
        "statementDate" date NOT NULL,
        "savingsCapitalTotalMinor" integer,
        "savingsCapitalLobMinor" integer,
        "annualSavingsContributionMinor" integer,
        "annualIncomingOutgoingMinor" integer,
        "annualInterestMinor" integer,
        "maximumPurchaseMinor" integer,
        "residentialWithdrawalPossible" boolean,
        "existingPledge" boolean,
        "rawText" text,
        "notes" text,
        "createdAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        "updatedAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        CONSTRAINT "FK_pension_certificates_planId"
          FOREIGN KEY ("planId")
          REFERENCES "pension_plans" ("id")
          ON DELETE CASCADE
          ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_pension_certificates_plan_statement" ON "pension_certificates" ("planId", "statementDate")`,
    );

    await queryRunner.query(`
      CREATE TABLE "pension_movements" (
        "id" varchar PRIMARY KEY NOT NULL,
        "planId" varchar NOT NULL,
        "movementDate" date NOT NULL,
        "movementType" varchar(48) NOT NULL,
        "amountMinor" integer NOT NULL,
        "currency" varchar(3) NOT NULL DEFAULT ('CHF'),
        "sourceCertificateId" varchar,
        "remarks" text,
        "createdAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        "updatedAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        CONSTRAINT "FK_pension_movements_planId"
          FOREIGN KEY ("planId")
          REFERENCES "pension_plans" ("id")
          ON DELETE CASCADE
          ON UPDATE NO ACTION,
        CONSTRAINT "FK_pension_movements_sourceCertificateId"
          FOREIGN KEY ("sourceCertificateId")
          REFERENCES "pension_certificates" ("id")
          ON DELETE SET NULL
          ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_pension_movements_plan_date" ON "pension_movements" ("planId", "movementDate")`,
    );

    await queryRunner.query(`
      CREATE TABLE "pension_projection_assumptions" (
        "id" varchar PRIMARY KEY NOT NULL,
        "planId" varchar NOT NULL,
        "validFrom" date NOT NULL,
        "annualSalaryMinor" integer,
        "insuredSalaryMinor" integer,
        "employeeContributionRateBps" integer,
        "employerContributionRateBps" integer,
        "annualSavingsContributionMinor" integer,
        "expectedAnnualInterestRateBps" integer,
        "notes" text,
        "createdAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        "updatedAt" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        CONSTRAINT "FK_pension_projection_assumptions_planId"
          FOREIGN KEY ("planId")
          REFERENCES "pension_plans" ("id")
          ON DELETE CASCADE
          ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_pension_projection_assumptions_plan_validFrom" ON "pension_projection_assumptions" ("planId", "validFrom")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "IDX_pension_projection_assumptions_plan_validFrom"`,
    );
    await queryRunner.query(`DROP TABLE "pension_projection_assumptions"`);
    await queryRunner.query(`DROP INDEX "IDX_pension_movements_plan_date"`);
    await queryRunner.query(`DROP TABLE "pension_movements"`);
    await queryRunner.query(
      `DROP INDEX "IDX_pension_certificates_plan_statement"`,
    );
    await queryRunner.query(`DROP TABLE "pension_certificates"`);
    await queryRunner.query(
      `DROP INDEX "IDX_pension_plans_provider_employer_personnel"`,
    );
    await queryRunner.query(`DROP TABLE "pension_plans"`);
  }
}

