import { MigrationInterface, QueryRunner } from 'typeorm';

const categoryIds = {
  groceries: '1f9a24d2-0707-4b75-b938-50ce52720f0d',
  restaurants: '437b24fd-f7e1-49a7-bb49-2d3dd5bd9354',
  foodDelivery: 'a76aaf70-a157-4b9c-a1cb-48a4d087420c',
  coffeeSnacks: '3a26cc6f-77a2-4472-9910-12e6b18ed424',
  clothing: '6e5457cf-f1f6-4505-a2cb-11f3f87364cb',
  shopping: 'b5af9190-68cb-488a-a85e-0271943c201a',
  home: 'eead17bf-ea5a-4d64-b5c4-8a91d292db3f',
  parking: '9e7f18c0-40a8-45b1-95a3-4ebff04b0d86',
  publicTransport: '8406d18d-6482-4d1a-b467-46d1028db92e',
  publicServices: '81593333-b357-4834-8b62-83043d204698',
  entertainment: '5974b592-57e6-4a1e-847a-1996493ecc7e',
  softwareSubscriptions: '06901e15-1eaa-4efc-8217-311dc812b772',
};

const rules = [
  ['4d4cfb54-d6fd-460e-b1a4-b21287e6e1f2', 'DEMO GROCERY', categoryIds.groceries],
  ['e6ff75e1-5e5b-4acd-8a17-d69ee72e88f2', 'DEMO FOOD DELIVERY', categoryIds.foodDelivery],
  ['d239ea8c-d50d-4925-bbfb-85f593ded7d7', 'DEMO COFFEE', categoryIds.coffeeSnacks],
  ['2dc8fa6e-aab3-47df-855c-68a3a2b2781d', 'DEMO RESTAURANT', categoryIds.restaurants],
  ['3b93c921-7a89-4637-b1d8-b6d17a388b30', 'DEMO CLOTHING', categoryIds.clothing],
  ['8548ae0f-b2d1-4e5c-9319-f74768aedb5e', 'DEMO SHOPPING', categoryIds.shopping],
  ['d1503656-2904-4fe8-8721-99257de5778e', 'DEMO HOME STORE', categoryIds.home],
  ['3aa857d9-4d0d-4abf-ad16-b805ac6f8ddd', 'DEMO PARKING', categoryIds.parking],
  ['c8fa5114-c5b8-4cbe-b9f6-f3bfb5963f60', 'DEMO PUBLIC TRANSPORT', categoryIds.publicTransport],
  ['4c1b52e8-147a-4312-ad3c-0298a3df3a9f', 'DEMO PUBLIC SERVICE', categoryIds.publicServices],
  ['5a6f4f26-bdde-4348-a3c0-b84683640efa', 'DEMO SOFTWARE', categoryIds.softwareSubscriptions],
  ['1e089f39-facf-4389-91da-fcc25a3273b6', 'DEMO ENTERTAINMENT', categoryIds.entertainment],
] as const;

export class AddRemainingZkbUncategorizedRules1760000006000
  implements MigrationInterface
{
  name = 'AddRemainingZkbUncategorizedRules1760000006000';

  public async up(queryRunner: QueryRunner): Promise<void> {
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
            50,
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
  }
}
