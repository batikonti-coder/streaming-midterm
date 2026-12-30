// Checks the loaded data. Every number after "wrong" must be 0.
//   mongosh "mongodb://localhost:27017/streaming" data/check_references.js

// Counts the documents whose reference points to a document that does not exist.
function countOrphans(collection, field, target) {
  const result = db.getCollection(collection).aggregate([
    { $lookup: { from: target, localField: field, foreignField: "_id", as: "found" } },
    { $match: { found: { $size: 0 } } },
    { $count: "total" }
  ]).toArray();
  return result.length ? result[0].total : 0;
}

for (const name of ["titles", "users", "watch_history", "ratings"]) {
  print(`${name}: ${db.getCollection(name).countDocuments()} documents`);
}

for (const collection of ["watch_history", "ratings"]) {
  print(`${collection}.userId without a user, wrong: ${countOrphans(collection, "userId", "users")}`);
  print(`${collection}.titleId without a title, wrong: ${countOrphans(collection, "titleId", "titles")}`);
}

// titleName must be equal to titles.name, and progressMin must not be longer than the movie.
const history = db.watch_history.aggregate([
  { $lookup: { from: "titles", localField: "titleId", foreignField: "_id", as: "title" } },
  { $unwind: "$title" },
  { $group: {
    _id: null,
    names: { $sum: { $cond: [{ $ne: ["$titleName", "$title.name"] }, 1, 0] } },
    minutes: { $sum: { $cond: [{ $gt: ["$progressMin", "$title.durationMin"] }, 1, 0] } }
  } }
]).toArray()[0];
print(`titleName different from titles.name, wrong: ${history.names}`);
print(`progressMin longer than the movie, wrong: ${history.minutes}`);

// ratingAvg and ratingCount in titles must match the ratings collection.
const ratings = db.titles.aggregate([
  { $lookup: { from: "ratings", localField: "_id", foreignField: "titleId", as: "r" } },
  { $match: { $expr: { $or: [
    { $ne: ["$ratingCount", { $size: "$r" }] },
    { $gt: [{ $abs: { $subtract: ["$ratingAvg", { $ifNull: [{ $avg: "$r.score" }, 0] }] } }, 0.001] }
  ] } } }
]).toArray();
print(`titles with a wrong ratingAvg or ratingCount, wrong: ${ratings.length}`);
