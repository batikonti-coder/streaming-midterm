// Loads titles, users and ratings with insertMany. watch_history is loaded with mongoimport.
//   node --env-file=.env data/insert_many.js
const fs = require("fs");
const path = require("path");
const { MongoClient, BSON } = require("mongodb");

const COLLECTIONS = ["titles", "users", "ratings"];

// EJSON.parse turns {"$oid": ...} and {"$date": ...} into real ObjectId and Date values.
function readDocuments(name) {
  const text = fs.readFileSync(path.join(__dirname, `${name}.json`), "utf8");
  return BSON.EJSON.parse(text);
}

async function main() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is not set. Copy .env.example to .env");
  const client = new MongoClient(process.env.MONGODB_URI);
  try {
    const db = client.db();
    for (const name of COLLECTIONS) {
      const result = await db.collection(name).insertMany(readDocuments(name));
      console.log(`${name}: ${result.insertedCount} documents inserted`);
    }
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error("Loading failed:", error.message);
  process.exitCode = 1;
});
