import { MigrationInterface, QueryRunner } from 'typeorm';

const categoryIds = {
  restaurants: '437b24fd-f7e1-49a7-bb49-2d3dd5bd9354',
  foodDelivery: 'a76aaf70-a157-4b9c-a1cb-48a4d087420c',
  coffeeSnacks: '3a26cc6f-77a2-4472-9910-12e6b18ed424',
  shopping: 'b5af9190-68cb-488a-a85e-0271943c201a',
  clothing: '6e5457cf-f1f6-4505-a2cb-11f3f87364cb',
  personalCare: 'faea64b2-0b5e-48c7-9e62-a69c93d293b1',
  health: 'fc7a1f3e-1a72-4435-a65d-bd363449d3ef',
  home: 'eead17bf-ea5a-4d64-b5c4-8a91d292db3f',
  parking: '9e7f18c0-40a8-45b1-95a3-4ebff04b0d86',
  car: '159a7c40-a365-44cb-b1dc-750bd2d80a17',
  travel: 'fdcaea67-25ef-4337-8820-d4a8f1c5a7b8',
  publicServices: '81593333-b357-4834-8b62-83043d204698',
  entertainment: '5974b592-57e6-4a1e-847a-1996493ecc7e',
  personTransfers: 'd936f8e8-8ca4-42fb-809b-7dd1a8d0669c',
  insurance: 'c5760315-16b6-4633-a085-b235da0a2b92',
  cash: 'f974f944-5aac-4dfe-ab31-5c7db6d1edc5',
};

const rules = [
  ['d437c6ed-cf8c-4e10-8cef-6ddfd0dd0b90', 'DEMO RESTAURANT', categoryIds.restaurants],
  ['bf2d70ea-4ad8-4658-aa29-93c77f4ee093', 'DEMO FOOD DELIVERY', categoryIds.foodDelivery],
  ['23441320-ee9f-4a51-b881-063242c3d231', 'DEMO INSURANCE', categoryIds.insurance],
  ['f2bd8363-7b57-4d75-ae38-a6a131f40d9b', 'DEMO PUBLIC SERVICE', categoryIds.publicServices],
  ['5ae7b77f-f6db-423d-a7bb-477b67979558', 'DEMO HOUSEHOLD SERVICE', categoryIds.home],
  ['2093c17a-a729-4a13-a792-0463756a7760', 'DEMO HOTEL', categoryIds.travel],
  ['caa4155c-19d9-4c41-bc70-74d41c588694', 'DEMO CLOTHING', categoryIds.clothing],
  ['6b458be5-4e97-44a8-b0a0-4067714c5a77', 'DEMO PERSONAL CARE', categoryIds.personalCare],
  ['546bb626-98e8-4443-9e69-ad0d91875f06', 'DEMO HEALTH', categoryIds.health],
  ['5f9b7a84-902b-40b3-8297-28648816ec6e', 'DEMO GARAGE', categoryIds.car],
  ['6954ab2a-68bd-4655-95e5-d87670ed78bb', 'DEMO SHOPPING', categoryIds.shopping],
  ['95c27d85-5cdb-4f26-92b7-0f7a47e39c6b', 'DEMO PARKING', categoryIds.parking],
  ['2cfa3062-c29e-4d7c-b700-a4ef15e19ca5', 'DEMO ENTERTAINMENT', categoryIds.entertainment],
  ['7dc8f36e-8b2c-44f5-b3e2-1c96d2e74b35', 'DEMO PERSON TRANSFER', categoryIds.personTransfers],
  ['9830dd0b-d8d3-4a23-b497-f57d2ae2ea40', 'DEMO CASH WITHDRAWAL', categoryIds.cash],
] as const;

export class AddZkbUncategorizedRulesFromLocalDb1760000005000
  implements MigrationInterface
{
  name = 'AddZkbUncategorizedRulesFromLocalDb1760000005000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO "categories" ("id", "name", "color", "icon", "isActive")
      VALUES
        ('${categoryIds.insurance}', 'Insurance', '#0F766E', 'umbrella', 1),
        ('${categoryIds.cash}', 'Cash Withdrawal', '#525252', 'banknote', 1)
    `);

    for (const [id, pattern, categoryId] of rules) {
      await queryRunner.query(`
        INSERT INTO "category_rules"
          ("id", "source", "field", "operator", "pattern", "caseSensitive", "priority", "enabled", "categoryId")
        VALUES
          (
            '${id}',
            'ZKB',
            'description',
            'contains',
            '${pattern.replaceAll("'", "''")}',
            0,
            40,
            1,
            '${categoryId}'
          )
      `);

      await queryRunner.query(`
        UPDATE "transactions"
        SET
          "categoryId" = '${categoryId}',
          "categorizationRuleId" = '${id}',
          "categorizationStatus" = 'auto_rule',
          "categorizationConfidence" = 1,
          "updatedAt" = CURRENT_TIMESTAMP
        WHERE
          "source" = 'ZKB'
          AND "categorizationStatus" = 'uncategorized'
          AND lower(coalesce("description", '')) LIKE '%' || lower('${pattern.replaceAll("'", "''")}') || '%'
      `);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const ruleIds = rules.map(([id]) => `'${id}'`).join(', ');

    await queryRunner.query(`
      UPDATE "transactions"
      SET
        "categoryId" = NULL,
        "categorizationRuleId" = NULL,
        "categorizationStatus" = 'uncategorized',
        "categorizationConfidence" = NULL,
        "updatedAt" = CURRENT_TIMESTAMP
      WHERE "categorizationRuleId" IN (${ruleIds})
    `);

    await queryRunner.query(`
      DELETE FROM "category_rules"
      WHERE "id" IN (${ruleIds})
    `);

    await queryRunner.query(`
      DELETE FROM "categories"
      WHERE "id" IN (
        '${categoryIds.insurance}',
        '${categoryIds.cash}'
      )
    `);
  }
}
