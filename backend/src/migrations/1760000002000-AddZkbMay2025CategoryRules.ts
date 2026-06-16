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
};

const rules = [
  {
    id: '63e53773-d532-481d-bf15-b0f5b9d89d44',
    pattern: 'DEMO MARKET',
    categoryId: categoryIds.groceries,
  },
  {
    id: '2944a3e4-d743-4f1e-9542-5306693ac49d',
    pattern: 'DEMO DISCOUNT GROCER',
    categoryId: categoryIds.groceries,
  },
  {
    id: '412eb038-7cc9-4d61-97b7-9dd3682b92de',
    pattern: 'DEMO HEALTH INSURANCE',
    categoryId: categoryIds.health,
  },
  {
    id: '808d1c2b-7cd3-45c2-b369-c11aed1f0b9e',
    pattern: 'DEMO PHARMACY',
    categoryId: categoryIds.health,
  },
  {
    id: '26cda889-4f20-4f30-829b-448b196ba807',
    pattern: 'DEMO MOBILE',
    categoryId: categoryIds.telecom,
  },
  {
    id: 'c1c6e247-8d4e-403e-aa21-e5b8728fb375',
    pattern: 'DEMO UTILITIES',
    categoryId: categoryIds.utilities,
  },
  {
    id: 'c98fa31e-22bd-44d8-9f25-c085b8769c2a',
    pattern: 'DEMO HOUSING COOPERATIVE',
    categoryId: categoryIds.housing,
  },
  {
    id: 'df6f27ff-5cfc-4b8b-8267-d5c2b678b198',
    pattern: 'DEMO RENT',
    field: 'paymentPurpose',
    categoryId: categoryIds.housing,
  },
  {
    id: 'e588d3c3-7547-4594-9364-f7fcf0165e99',
    pattern: 'DEMO WORKPLACE',
    categoryId: categoryIds.income,
  },
  {
    id: '05d2a0d9-1906-4c5d-865f-28cef3de96f2',
    pattern: 'Credit salary',
    categoryId: categoryIds.income,
  },
  {
    id: 'b3df0a9a-915f-4f65-a2d5-0d7021548a30',
    pattern: 'DEMO WALLET TRANSFER',
    categoryId: categoryIds.transfers,
  },
  {
    id: '24d42318-5a05-48fc-95eb-f123371ee83b',
    pattern: 'DEMO PERSON TRANSFER',
    categoryId: categoryIds.transfers,
  },
  {
    id: '8eb21af0-e1ce-4a61-9893-d4c26b443473',
    pattern: 'DEMO FAST FOOD',
    categoryId: categoryIds.restaurants,
  },
  {
    id: 'f23a0f0c-e711-469e-9e80-aad1967b1bd1',
    pattern: 'DEMO CAFE',
    categoryId: categoryIds.restaurants,
  },
  {
    id: '603127fc-c237-449b-8cf6-511f2bc3eafb',
    pattern: 'DEMO FOOD DELIVERY',
    categoryId: categoryIds.restaurants,
  },
  {
    id: '884e8188-4fe5-49a2-8d95-00e3c6c20d23',
    pattern: 'DEMO SANDWICH',
    categoryId: categoryIds.restaurants,
  },
  {
    id: '6d387aa6-395c-48ef-8828-831be57e9c51',
    pattern: 'DEMO LUNCH',
    categoryId: categoryIds.restaurants,
  },
  {
    id: 'd312f74b-044b-4068-bf79-2486ed91e07e',
    pattern: 'DEMO RESTAURANT',
    categoryId: categoryIds.restaurants,
  },
  {
    id: 'dc4d02d2-e7a1-4887-8e17-70d56384e810',
    pattern: 'DEMO PARKING',
    categoryId: categoryIds.transport,
  },
  {
    id: '83604834-07e7-47e1-a279-e52f2b793904',
    pattern: 'Parking',
    categoryId: categoryIds.transport,
  },
  {
    id: '2a0abed1-a57c-48b5-82c4-688981eb807b',
    pattern: 'DEMO GARAGE',
    categoryId: categoryIds.transport,
  },
  {
    id: '7ef0da13-23d9-40c2-90e3-e4ae9f6c5c8b',
    pattern: 'DEMO ONLINE SHOP',
    categoryId: categoryIds.shopping,
  },
  {
    id: '6767553b-0935-4d81-92c5-24987ffdfb0e',
    pattern: 'DEMO HOME STORE',
    categoryId: categoryIds.shopping,
  },
  {
    id: 'c5ed91a7-5b53-4dd5-9002-24f37eefb311',
    pattern: 'DEMO SPORTS STORE',
    categoryId: categoryIds.shopping,
  },
  {
    id: 'a042691d-5c4d-4434-8c64-2a6e2c86233e',
    pattern: 'DEMO SHOE STORE',
    categoryId: categoryIds.shopping,
  },
  {
    id: '350d9aa0-2e4a-439b-9347-0b59e82d64e9',
    pattern: 'DEMO FASHION STORE',
    categoryId: categoryIds.shopping,
  },
  {
    id: 'a26a6e4b-4d1e-4d36-abf8-363c81e80729',
    pattern: 'DEMO GENERAL STORE',
    categoryId: categoryIds.shopping,
  },
  {
    id: 'e80fae10-1d14-457d-b87a-8a4dab262a71',
    pattern: 'DEMO GARDEN STORE',
    categoryId: categoryIds.shopping,
  },
  {
    id: '8fb5a86e-08cc-4574-b02f-2227e9e4d57c',
    pattern: 'DEMO SUBSCRIPTION',
    categoryId: categoryIds.subscriptions,
  },
  {
    id: '5c0b42ef-17a5-4c19-ae36-9baad5e8f054',
    pattern: 'DEMO HAIR SALON',
    categoryId: categoryIds.personalCare,
  },
  {
    id: 'b1f2416f-efc5-4995-b842-3123fda5beef',
    pattern: 'DEMO BARBER',
    categoryId: categoryIds.personalCare,
  },
  {
    id: '12b6d9cd-cac0-4f71-9386-9d4f50ec6be6',
    pattern: 'DEMO ENTERTAINMENT',
    categoryId: categoryIds.entertainment,
  },
] as const;

export class AddZkbMay2025CategoryRules1760000002000
  implements MigrationInterface
{
  name = 'AddZkbMay2025CategoryRules1760000002000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO "categories" ("id", "name", "color", "icon", "isActive")
      VALUES
        ('${categoryIds.utilities}', 'Utilities', '#0F766E', 'bolt', 1),
        ('${categoryIds.personalCare}', 'Personal Care', '#BE185D', 'scissors', 1),
        ('${categoryIds.entertainment}', 'Entertainment', '#7C3AED', 'ticket', 1)
    `);

    for (const rule of rules) {
      await queryRunner.query(`
        INSERT INTO "category_rules"
          ("id", "source", "field", "operator", "pattern", "caseSensitive", "priority", "enabled", "categoryId")
        VALUES
          (
            '${rule.id}',
            'ZKB',
            '${'field' in rule ? rule.field : 'description'}',
            'contains',
            '${rule.pattern.replaceAll("'", "''")}',
            0,
            20,
            1,
            '${rule.categoryId}'
          )
      `);

      const field = 'field' in rule ? rule.field : 'description';
      await queryRunner.query(`
        UPDATE "transactions"
        SET
          "categoryId" = '${rule.categoryId}',
          "categorizationRuleId" = '${rule.id}',
          "categorizationStatus" = 'auto_rule',
          "categorizationConfidence" = 1,
          "updatedAt" = CURRENT_TIMESTAMP
        WHERE
          "source" = 'ZKB'
          AND "categorizationStatus" = 'uncategorized'
          AND lower(coalesce("${field}", '')) LIKE '%' || lower('${rule.pattern.replaceAll("'", "''")}') || '%'
      `);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const ruleIds = rules.map((rule) => `'${rule.id}'`).join(', ');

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
        '${categoryIds.utilities}',
        '${categoryIds.personalCare}',
        '${categoryIds.entertainment}'
      )
    `);
  }
}
