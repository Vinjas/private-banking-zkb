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
  other: '955fbf91-25d8-4b15-b40c-946e0a62ff4f',
};

const ruleIds = {
  demoGroceries: '0e5d0aa8-358b-4b75-b938-50ce52720f0d',
  demoTransport: '42783a87-9f56-4660-bd4a-8211e42c545f',
  demoTelecom: '547e158d-6f32-4aac-ac06-d15fe911243d',
  demoIncome: '05d2a0d9-1906-4c5d-865f-28cef3de96f2',
};

export class SeedBaseCategories1760000001000 implements MigrationInterface {
  name = 'SeedBaseCategories1760000001000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO "categories" ("id", "name", "color", "icon", "isActive")
      VALUES
        ('${categoryIds.groceries}', 'Groceries', '#2F7D5C', 'shopping-basket', 1),
        ('${categoryIds.transport}', 'Transport', '#2B6CB0', 'train', 1),
        ('${categoryIds.telecom}', 'Telecom', '#805AD5', 'phone', 1),
        ('${categoryIds.housing}', 'Housing', '#975A16', 'home', 1),
        ('${categoryIds.income}', 'Income', '#2F855A', 'circle-dollar-sign', 1),
        ('${categoryIds.health}', 'Health', '#C53030', 'heart-pulse', 1),
        ('${categoryIds.restaurants}', 'Restaurants', '#DD6B20', 'utensils', 1),
        ('${categoryIds.shopping}', 'Shopping', '#B83280', 'shopping-bag', 1),
        ('${categoryIds.subscriptions}', 'Subscriptions', '#4A5568', 'repeat', 1),
        ('${categoryIds.transfers}', 'Transfers', '#718096', 'arrow-left-right', 1),
        ('${categoryIds.other}', 'Other', '#525252', 'tag', 1)
    `);

    await queryRunner.query(`
      INSERT INTO "category_rules"
        ("id", "source", "field", "operator", "pattern", "caseSensitive", "priority", "enabled", "categoryId")
      VALUES
        ('${ruleIds.demoGroceries}', 'ZKB', 'description', 'contains', 'DEMO GROCERY', 0, 10, 1, '${categoryIds.groceries}'),
        ('${ruleIds.demoTransport}', 'ZKB', 'description', 'contains', 'DEMO RAIL', 0, 10, 1, '${categoryIds.transport}'),
        ('${ruleIds.demoTelecom}', 'ZKB', 'description', 'contains', 'DEMO TELECOM', 0, 10, 1, '${categoryIds.telecom}'),
        ('${ruleIds.demoIncome}', 'ZKB', 'description', 'contains', 'Credit salary: Demo', 0, 10, 1, '${categoryIds.income}')
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM "category_rules"
      WHERE "id" IN (
        '${ruleIds.demoGroceries}',
        '${ruleIds.demoTransport}',
        '${ruleIds.demoTelecom}',
        '${ruleIds.demoIncome}'
      )
    `);

    await queryRunner.query(`
      DELETE FROM "categories"
      WHERE "id" IN (
        '${categoryIds.groceries}',
        '${categoryIds.transport}',
        '${categoryIds.telecom}',
        '${categoryIds.housing}',
        '${categoryIds.income}',
        '${categoryIds.health}',
        '${categoryIds.restaurants}',
        '${categoryIds.shopping}',
        '${categoryIds.subscriptions}',
        '${categoryIds.transfers}',
        '${categoryIds.other}'
      )
    `);
  }
}
