// One-time copy of local MongoDB data to Atlas
require("dotenv").config();
const mongoose = require("mongoose");

const LOCAL = "mongodb://127.0.0.1:27017/stockdb";
const ATLAS = process.env.MONGO_URI;

const COLLECTIONS = [
  "products",
  "sales",
  "invoices",
  "reviews",
  "suppliers",
  "purchaseorders",
  "customers",
  "counters",
  "users",
];

async function main() {
  console.log("Connecting local...");
  const local = await mongoose
    .createConnection(LOCAL, { serverSelectionTimeoutMS: 5000 })
    .asPromise();
  console.log("Local connected:", local.name);

  console.log("Connecting Atlas...");
  const atlas = await mongoose
    .createConnection(ATLAS, { serverSelectionTimeoutMS: 30000 })
    .asPromise();
  console.log("Atlas connected:", atlas.name);

  const localCols = (await local.db.listCollections().toArray()).map(
    (c) => c.name,
  );
  for (const name of new Set([...COLLECTIONS, ...localCols])) {
    if (!localCols.includes(name)) {
      console.log(`- ${name}: not in local, skipped`);
      continue;
    }
    const docs = await local.db.collection(name).find({}).toArray();
    if (!docs.length) {
      console.log(`- ${name}: empty, skipped`);
      continue;
    }
    const coll = atlas.db.collection(name);
    // keep existing docs that are not in local (upsert by _id)
    const bulk = docs.map((d) => ({
      replaceOne: { filter: { _id: d._id }, replacement: d, upsert: true },
    }));
    const res = await coll.bulkWrite(bulk, { ordered: false });
    console.log(
      `- ${name}: copied ${docs.length} docs (upserted ${res.upsertedCount})`,
    );
  }

  await local.close();
  await atlas.close();
  console.log("DONE ✅");
}

main().catch((e) => {
  console.error("ERROR:", e.message);
  process.exit(1);
});
