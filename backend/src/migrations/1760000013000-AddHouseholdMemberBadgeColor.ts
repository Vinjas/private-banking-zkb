import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddHouseholdMemberBadgeColor1760000013000
  implements MigrationInterface
{
  name = 'AddHouseholdMemberBadgeColor1760000013000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const hasBadgeColor = await queryRunner.hasColumn(
      'household_members',
      'badgeColor',
    );

    if (!hasBadgeColor) {
      await queryRunner.query(
        `ALTER TABLE "household_members" ADD COLUMN "badgeColor" varchar(20)`,
      );
    }

    await queryRunner.query(`
      UPDATE "household_members"
      SET "badgeColor" = '#60a5fa'
      WHERE lower("role") = 'primary'
    `);

    await queryRunner.query(`
      UPDATE "household_members"
      SET "badgeColor" = '#f472b6'
      WHERE lower("role") IN ('partner', 'spouse')
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const hasBadgeColor = await queryRunner.hasColumn(
      'household_members',
      'badgeColor',
    );

    if (hasBadgeColor) {
      await queryRunner.query(
        `ALTER TABLE "household_members" DROP COLUMN "badgeColor"`,
      );
    }
  }
}
