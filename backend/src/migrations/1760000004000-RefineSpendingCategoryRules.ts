import { MigrationInterface, QueryRunner } from 'typeorm';

const categoryIds = {
  restaurants: '437b24fd-f7e1-49a7-bb49-2d3dd5bd9354',
  shopping: 'b5af9190-68cb-488a-a85e-0271943c201a',
  transfers: '3fdb50db-6180-4248-97bd-e6a631db035d',
  transport: '5cbef3ea-c0df-466d-bb61-0177f05060c9',
  health: 'fc7a1f3e-1a72-4435-a65d-bd363449d3ef',
  subscriptions: '0523376f-0ee2-4816-bd20-0f80db4c2446',
  foodDelivery: 'a76aaf70-a157-4b9c-a1cb-48a4d087420c',
  coffeeSnacks: '3a26cc6f-77a2-4472-9910-12e6b18ed424',
  clothing: '6e5457cf-f1f6-4505-a2cb-11f3f87364cb',
  electronics: '5656ea7a-8f19-4b08-997d-621a7e818c74',
  parking: '9e7f18c0-40a8-45b1-95a3-4ebff04b0d86',
  car: '159a7c40-a365-44cb-b1dc-750bd2d80a17',
  publicTransport: '8406d18d-6482-4d1a-b467-46d1028db92e',
  healthInsurance: '07c978e8-e96c-40e7-9695-1d1fe9c163f9',
  pharmacy: '014ace51-6cd1-4e1d-9c78-257bf635689c',
  ownTransfers: '1f1e43f4-67f7-45c1-b5ff-08d0695ca90e',
  personTransfers: 'd936f8e8-8ca4-42fb-809b-7dd1a8d0669c',
  softwareSubscriptions: '06901e15-1eaa-4efc-8217-311dc812b772',
};

const ruleCategoryUpdates = [
  ['603127fc-c237-449b-8cf6-511f2bc3eafb', categoryIds.foodDelivery],
  ['3df4d812-97bb-46fa-afd9-097313c9607f', categoryIds.foodDelivery],
  ['69b77837-b24d-488d-a985-bad6174d7ce0', categoryIds.foodDelivery],
  ['9fe3d75d-76b0-4182-9438-4d3ec80e37c7', categoryIds.foodDelivery],
  ['f23a0f0c-e711-469e-9e80-aad1967b1bd1', categoryIds.coffeeSnacks],
  ['6d387aa6-395c-48ef-8828-831be57e9c51', categoryIds.coffeeSnacks],
  ['851bfaba-4e06-4c8f-9628-fb55e9d20714', categoryIds.coffeeSnacks],
  ['96b18c20-6d87-4d97-94d8-6e917486086d', categoryIds.coffeeSnacks],
  ['63f457d1-91b9-495b-a30b-96f5e0d14108', categoryIds.coffeeSnacks],
  ['306f5a8b-3db6-45de-b74a-a599e7f2a3e2', categoryIds.clothing],
  ['2b3aa51f-fb6a-4787-82fd-cbbdf7b2ade9', categoryIds.clothing],
  ['a042691d-5c4d-4434-8c64-2a6e2c86233e', categoryIds.clothing],
  ['350d9aa0-2e4a-439b-9347-0b59e82d64e9', categoryIds.clothing],
  ['48764ac6-823b-43a9-8697-ef6ff95374b3', categoryIds.clothing],
  ['2a8d155e-e3d9-4612-8d2c-e6a73f51fa8e', categoryIds.clothing],
  ['14d46876-fbdf-41cc-a61f-b14457bba97d', categoryIds.clothing],
  ['e9658517-5955-4b31-8d31-7c5eff94f581', categoryIds.electronics],
  ['62ab34c6-5b60-46b6-89f6-3849870de912', categoryIds.electronics],
  ['7ef0da13-23d9-40c2-90e3-e4ae9f6c5c8b', categoryIds.electronics],
  ['00c02a2f-aa6e-43e2-bf98-559c14383af5', categoryIds.softwareSubscriptions],
  ['8fb5a86e-08cc-4574-b02f-2227e9e4d57c', categoryIds.softwareSubscriptions],
  ['dc4d02d2-e7a1-4887-8e17-70d56384e810', categoryIds.parking],
  ['83604834-07e7-47e1-a279-e52f2b793904', categoryIds.parking],
  ['08575689-a75d-469f-837a-1856290230c5', categoryIds.parking],
  ['c059adf6-2fb1-474e-a851-02f048cbf56e', categoryIds.parking],
  ['6fd06507-e8c0-4303-bcab-76218cb2b2bd', categoryIds.parking],
  ['8bfbd8ef-0d80-4b41-ace5-220fc6857ccd', categoryIds.parking],
  ['325fdd4f-c37c-487e-ad66-c4a19cfc840a', categoryIds.parking],
  ['d909ebaf-7db7-4b83-b070-df5da40819fc', categoryIds.parking],
  ['a7394c0c-0985-4276-8889-68c92f5171c8', categoryIds.parking],
  ['2a0abed1-a57c-48b5-82c4-688981eb807b', categoryIds.car],
  ['d0d46ae6-dcd7-416a-92c6-061d4f1369c5', categoryIds.car],
  ['ae19b50a-aa70-49f5-9cb3-2806550a1c6c', categoryIds.car],
  ['42783a87-9f56-4660-bd4a-8211e42c545f', categoryIds.publicTransport],
  ['e1a470c0-87a0-4c84-8e14-c96768397abf', categoryIds.publicTransport],
  ['412eb038-7cc9-4d61-97b7-9dd3682b92de', categoryIds.healthInsurance],
  ['808d1c2b-7cd3-45c2-b369-c11aed1f0b9e', categoryIds.pharmacy],
  ['0661886f-7655-4366-bb1f-cf3564204451', categoryIds.pharmacy],
  ['1cb7ce85-e27f-4bdf-90de-419f3b8086e1', categoryIds.pharmacy],
  ['b3df0a9a-915f-4f65-a2d5-0d7021548a30', categoryIds.ownTransfers],
  ['24d42318-5a05-48fc-95eb-f123371ee83b', categoryIds.personTransfers],
] as const;

export class RefineSpendingCategoryRules1760000004000
  implements MigrationInterface
{
  name = 'RefineSpendingCategoryRules1760000004000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO "categories" ("id", "name", "color", "icon", "isActive")
      VALUES
        ('${categoryIds.foodDelivery}', 'Food Delivery', '#EA580C', 'bike', 1),
        ('${categoryIds.coffeeSnacks}', 'Coffee / Snacks', '#A16207', 'coffee', 1),
        ('${categoryIds.clothing}', 'Clothing', '#DB2777', 'shirt', 1),
        ('${categoryIds.electronics}', 'Electronics', '#4F46E5', 'laptop', 1),
        ('${categoryIds.parking}', 'Parking', '#475569', 'parking-circle', 1),
        ('${categoryIds.car}', 'Car', '#334155', 'car', 1),
        ('${categoryIds.publicTransport}', 'Public Transport', '#2563EB', 'train', 1),
        ('${categoryIds.healthInsurance}', 'Health Insurance', '#DC2626', 'shield-plus', 1),
        ('${categoryIds.pharmacy}', 'Pharmacy', '#BE123C', 'pill', 1),
        ('${categoryIds.ownTransfers}', 'Own Transfers', '#64748B', 'repeat-2', 1),
        ('${categoryIds.personTransfers}', 'Person Transfers', '#7C3AED', 'users', 1),
        ('${categoryIds.softwareSubscriptions}', 'Software Subscriptions', '#4B5563', 'badge-dollar-sign', 1)
    `);

    for (const [ruleId, categoryId] of ruleCategoryUpdates) {
      await queryRunner.query(`
        UPDATE "category_rules"
        SET "categoryId" = '${categoryId}', "updatedAt" = CURRENT_TIMESTAMP
        WHERE "id" = '${ruleId}'
      `);

      await queryRunner.query(`
        UPDATE "transactions"
        SET
          "categoryId" = '${categoryId}',
          "updatedAt" = CURRENT_TIMESTAMP
        WHERE
          "categorizationStatus" = 'auto_rule'
          AND "categorizationRuleId" = '${ruleId}'
      `);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const fallbackRules = [
      [categoryIds.foodDelivery, categoryIds.restaurants],
      [categoryIds.coffeeSnacks, categoryIds.restaurants],
      [categoryIds.clothing, categoryIds.shopping],
      [categoryIds.electronics, categoryIds.shopping],
      [categoryIds.softwareSubscriptions, categoryIds.subscriptions],
      [categoryIds.parking, categoryIds.transport],
      [categoryIds.car, categoryIds.transport],
      [categoryIds.publicTransport, categoryIds.transport],
      [categoryIds.healthInsurance, categoryIds.health],
      [categoryIds.pharmacy, categoryIds.health],
      [categoryIds.ownTransfers, categoryIds.transfers],
      [categoryIds.personTransfers, categoryIds.transfers],
    ] as const;

    for (const [specificCategoryId, fallbackCategoryId] of fallbackRules) {
      await queryRunner.query(`
        UPDATE "category_rules"
        SET "categoryId" = '${fallbackCategoryId}', "updatedAt" = CURRENT_TIMESTAMP
        WHERE "categoryId" = '${specificCategoryId}'
      `);

      await queryRunner.query(`
        UPDATE "transactions"
        SET "categoryId" = '${fallbackCategoryId}', "updatedAt" = CURRENT_TIMESTAMP
        WHERE
          "categorizationStatus" = 'auto_rule'
          AND "categoryId" = '${specificCategoryId}'
      `);
    }

    await queryRunner.query(`
      DELETE FROM "categories"
      WHERE "id" IN (
        '${categoryIds.foodDelivery}',
        '${categoryIds.coffeeSnacks}',
        '${categoryIds.clothing}',
        '${categoryIds.electronics}',
        '${categoryIds.parking}',
        '${categoryIds.car}',
        '${categoryIds.publicTransport}',
        '${categoryIds.healthInsurance}',
        '${categoryIds.pharmacy}',
        '${categoryIds.ownTransfers}',
        '${categoryIds.personTransfers}',
        '${categoryIds.softwareSubscriptions}'
      )
    `);
  }
}

