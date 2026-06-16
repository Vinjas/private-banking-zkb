import { MigrationInterface, QueryRunner } from 'typeorm';

const categoryIds = {
  groceries: '1f9a24d2-0707-4b75-b938-50ce52720f0d',
  transport: '5cbef3ea-c0df-466d-bb61-0177f05060c9',
  telecom: '105904da-782b-4695-8876-b1024d72f027',
  housing: '22c2d10f-669a-45f6-bdb5-b86cf2e4a4e6',
  income: '3a7e1e1d-b63d-40ce-89ff-63e04e30af4d',
  health: 'fc7a1f3e-1a72-4435-a65d-bd363449d3ef',
  restaurants: '437b24fd-f7e1-49a7-bb49-2d3dd5bd9354',
  shopping: 'b5af9190-68cb-488a-a85e-0271943c201a',
  subscriptions: '0523376f-0ee2-4816-bd20-0f80db4c2446',
  transfers: '3fdb50db-6180-4248-97bd-e6a631db035d',
  utilities: '960d8fdf-a01f-47e5-8b97-e879af89b4fc',
  personalCare: 'faea64b2-0b5e-48c7-9e62-a69c93d293b1',
  entertainment: '5974b592-57e6-4a1e-847a-1996493ecc7e',
  travel: 'fdcaea67-25ef-4337-8820-d4a8f1c5a7b8',
  publicServices: '81593333-b357-4834-8b62-83043d204698',
  home: 'eead17bf-ea5a-4d64-b5c4-8a91d292db3f',
  education: 'd14d4040-2564-4aa2-8b8b-489fbd5d67a6',
};

const rules = [
  ['3df4d812-97bb-46fa-afd9-097313c9607f', 'DEMO RESTAURANT', categoryIds.restaurants],
  ['e9658517-5955-4b31-8d31-7c5eff94f581', 'DEMO ELECTRONICS', categoryIds.shopping],
  ['43213b22-461d-436a-bfcb-e461be87e06a', 'DEMO FURNITURE', categoryIds.home],
  ['6971d878-bd5b-45e4-96eb-7975e204259e', 'DEMO GROCERY', categoryIds.groceries],
  ['d0d46ae6-dcd7-416a-92c6-061d4f1369c5', 'DEMO CAR SERVICE', categoryIds.transport],
  ['22176791-ae67-4af0-ad13-3ec57dcd5aa5', 'DEMO AIRLINE', categoryIds.travel],
  ['94388c65-94c4-4ce0-81e3-47d32a85e8f2', 'DEMO SALARY', categoryIds.income, 'paymentPurpose'],
  ['932543a7-66e5-4dae-aa78-7527cbd4986f', 'DEMO PUBLIC SERVICE', categoryIds.publicServices],
  ['ff5b3e54-fce6-43df-8b41-0a75ab6dc733', 'DEMO EDUCATION', categoryIds.education],
  ['97da9c89-b1d9-4380-a3d8-c5fffbd9946d', 'DEMO ENTERTAINMENT', categoryIds.entertainment],
] as const;

const merchantUpdates = [
  ['Debit eBill: Demo Telecom', 'Demo Telecom'],
  ['Debit eBill: Demo Insurance', 'Demo Insurance'],
  ['Debit eBill: Demo Utilities', 'Demo Utilities'],
  ['Debit Standing order: Demo Housing', 'Demo Housing Cooperative'],
] as const;

export class AddZkbLargeStatementCategoryRules1760000003000
  implements MigrationInterface
{
  name = 'AddZkbLargeStatementCategoryRules1760000003000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO "categories" ("id", "name", "color", "icon", "isActive")
      VALUES
        ('${categoryIds.travel}', 'Travel', '#0284C7', 'plane', 1),
        ('${categoryIds.publicServices}', 'Public Services', '#64748B', 'landmark', 1),
        ('${categoryIds.home}', 'Home', '#A16207', 'sofa', 1),
        ('${categoryIds.education}', 'Education', '#2563EB', 'graduation-cap', 1)
    `);

    for (const [startsWith, merchant] of merchantUpdates) {
      await queryRunner.query(`
        UPDATE "transactions"
        SET "merchant" = '${merchant.replaceAll("'", "''")}', "updatedAt" = CURRENT_TIMESTAMP
        WHERE
          "source" = 'ZKB'
          AND "description" LIKE '${startsWith.replaceAll("'", "''")}%'
      `);
    }

    for (const [id, pattern, categoryId, field = 'description'] of rules) {
      await queryRunner.query(`
        INSERT INTO "category_rules"
          ("id", "source", "field", "operator", "pattern", "caseSensitive", "priority", "enabled", "categoryId")
        VALUES
          (
            '${id}',
            'ZKB',
            '${field}',
            'contains',
            '${pattern.replaceAll("'", "''")}',
            0,
            30,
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
          AND lower(coalesce("${field}", '')) LIKE '%' || lower('${pattern.replaceAll("'", "''")}') || '%'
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
        '${categoryIds.travel}',
        '${categoryIds.publicServices}',
        '${categoryIds.home}',
        '${categoryIds.education}'
      )
    `);
  }
}
