import { MigrationInterface, QueryRunner } from 'typeorm';

const categoryIds = {
  telecom: '105904da-782b-4695-8876-b1024d72f027',
  shopping: 'b5af9190-68cb-488a-a85e-0271943c201a',
  home: 'eead17bf-ea5a-4d64-b5c4-8a91d292db3f',
  publicTransport: '8406d18d-6482-4d1a-b467-46d1028db92e',
  foodDelivery: 'a76aaf70-a157-4b9c-a1cb-48a4d087420c',
  personalCare: 'faea64b2-0b5e-48c7-9e62-a69c93d293b1',
  travel: 'fdcaea67-25ef-4337-8820-d4a8f1c5a7b8',
  publicServices: '81593333-b357-4834-8b62-83043d204698',
  cash: 'f974f944-5aac-4dfe-ab31-5c7db6d1edc5',
  entertainment: '5974b592-57e6-4a1e-847a-1996493ecc7e',
  pharmacy: '014ace51-6cd1-4e1d-9c78-257bf635689c',
  car: '159a7c40-a365-44cb-b1dc-750bd2d80a17',
  parking: '9e7f18c0-40a8-45b1-95a3-4ebff04b0d86',
  softwareSubscriptions: '06901e15-1eaa-4efc-8217-311dc812b772',
};

const rules = [
  {
    id: '2ca6331a-9ef0-448e-bc9b-9aa02061b972',
    pattern: 'DEMO MOBILE',
    categoryId: categoryIds.telecom,
  },
  {
    id: '868e1add-5d69-4c67-bae7-56f6a65f4757',
    pattern: 'DEMO SOFTWARE',
    categoryId: categoryIds.softwareSubscriptions,
  },
  {
    id: '588a6aea-a373-47fb-b7b4-d8b43bd38201',
    pattern: 'DEMO HOME STORE',
    categoryId: categoryIds.home,
  },
  {
    id: '70a21fdd-db70-467e-bade-4b5197a38548',
    pattern: 'DEMO PUBLIC TRANSPORT',
    categoryId: categoryIds.publicTransport,
  },
  {
    id: '576cafc2-90c5-43e7-bd91-b9237e551eeb',
    pattern: 'DEMO FOOD DELIVERY',
    categoryId: categoryIds.foodDelivery,
  },
  {
    id: '1232158e-91a6-4667-b192-868863aaad9f',
    pattern: 'DEMO SHOPPING',
    categoryId: categoryIds.shopping,
  },
  {
    id: '32ea66ac-7150-45cd-ba7f-a8172975fee8',
    pattern: 'DEMO PERSONAL CARE',
    categoryId: categoryIds.personalCare,
  },
  {
    id: 'aebfa7d4-feb3-42b1-b629-f38d7ae2bcb5',
    pattern: 'DEMO TRAVEL',
    categoryId: categoryIds.travel,
  },
  {
    id: '94d5a913-cc1c-48ac-a985-0d927bc62e3c',
    pattern: 'DEMO PUBLIC SERVICE',
    categoryId: categoryIds.publicServices,
  },
  {
    id: '17c9dcd9-d700-4848-a354-68728c53ef55',
    pattern: 'DEMO CASH WITHDRAWAL',
    categoryId: categoryIds.cash,
  },
  {
    id: '73ee9807-9801-47ff-8140-85b322d07e9d',
    pattern: 'DEMO ENTERTAINMENT',
    categoryId: categoryIds.entertainment,
  },
  {
    id: '7f318a77-2a5c-4efb-bfda-da677c5fd559',
    pattern: 'DEMO PHARMACY',
    categoryId: categoryIds.pharmacy,
  },
  {
    id: '1410134f-5510-4910-8b34-21ed23b8a004',
    pattern: 'DEMO CAR SERVICE',
    categoryId: categoryIds.car,
  },
  {
    id: 'f81a291e-7b9e-4417-80d9-7cb5bdc1db69',
    pattern: 'DEMO PARKING',
    categoryId: categoryIds.parking,
  },
] as const;

export class AddZkb2024CategoryRules1760000014000
  implements MigrationInterface
{
  name = 'AddZkb2024CategoryRules1760000014000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const rule of rules) {
      await queryRunner.query(`
        INSERT INTO "category_rules"
          ("id", "source", "field", "operator", "pattern", "caseSensitive", "priority", "enabled", "categoryId")
        VALUES
          (
            '${rule.id}',
            'ZKB',
            'description',
            'contains',
            '${rule.pattern.replaceAll("'", "''")}',
            0,
            60,
            1,
            '${rule.categoryId}'
          )
      `);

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
          AND lower(coalesce("description", '')) LIKE '%' || lower('${rule.pattern.replaceAll("'", "''")}') || '%'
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
  }
}
