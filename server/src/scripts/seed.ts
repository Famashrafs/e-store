import { products } from "../data/products";
import { connectToDatabase, disconnectFromDatabase } from "../db/connect";
import { ProductModel } from "../models/productModel";

/**
 * Loads the catalog into MongoDB. Safe to re-run: products are upserted by
 * their id, so seeding twice does not duplicate anything.
 */
async function seed(): Promise<void> {
  await connectToDatabase();

  const operations = products.map((product) => ({
    updateOne: {
      filter: { id: product.id },
      update: { $set: product },
      upsert: true,
    },
  }));

  const result = await ProductModel.bulkWrite(operations);

  console.log(
    `Seeded ${products.length} products (${result.upsertedCount} inserted, ${result.modifiedCount} updated)`
  );

  await disconnectFromDatabase();
}

seed().catch((error: unknown) => {
  console.error("Seeding failed:", error);
  process.exit(1);
});
