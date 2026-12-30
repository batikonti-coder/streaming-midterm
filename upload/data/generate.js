// Generates the data of the streaming database and saves it as Extended JSON.
// The seed is fixed, so every run creates exactly the same documents.
//   node data/generate.js
const fs = require("fs");
const path = require("path");
const { faker } = require("@faker-js/faker");
const { ObjectId, BSON } = require("mongodb");

const COUNT = { titles: 100, users: 200, watch_history: 3000, ratings: 300 };
const SERVICE_START = new Date("2026-01-05T00:00:00Z");
const HISTORY_START = new Date("2026-07-01T00:00:00Z");
const DATA_END = new Date("2026-12-29T22:00:00Z");
const DAY = 24 * 60 * 60 * 1000;

const GENRES = ["Drama", "Comedy", "Action", "Sci-Fi", "Thriller", "Romance",
  "Adventure", "Horror", "Animation", "Crime", "Fantasy", "Documentary"];
const ADJECTIVES = ["Silent", "Last", "Golden", "Broken", "Hidden", "Frozen", "Endless",
  "Lost", "Burning", "Quiet", "Secret", "Wild", "Distant", "Crimson", "Forgotten"];
const NOUNS = ["Steppe", "River", "City", "Signal", "Promise", "Garden", "Winter", "Mirror",
  "Station", "Horizon", "Letter", "Kingdom", "Shadow", "Island", "Orbit"];
const FEMALE = ["Aruzhan", "Aigerim", "Dana", "Madina", "Tomiris", "Kamila", "Zhanel", "Aliya"];
const MALE = ["Dias", "Alikhan", "Nurlan", "Timur", "Sanzhar", "Arman", "Daniyar", "Yerlan"];
const SURNAMES = ["Sarsenov", "Akhmetov", "Omarov", "Nurpeisov", "Kaliyev", "Serikov",
  "Ibraimov", "Zhumabekov", "Tulegenov", "Bekov"];

faker.seed(2217);

const randomInt = (min, max) => faker.number.int({ min, max });
const randomDate = (from, to) => faker.date.between({ from, to });
const later = (a, b) => (a > b ? a : b);

// The first 4 bytes of an ObjectId are the creation time, so sort({ _id: -1 }) means "newest first".
function idFromDate(date) {
  const seconds = Math.floor(date.getTime() / 1000).toString(16).padStart(8, "0");
  return new ObjectId(seconds + faker.string.hexadecimal({ length: 16, prefix: "", casing: "lower" }));
}

// Item number 0 gets the biggest weight: a few popular items and many rare ones.
function pickUneven(items, power) {
  const position = Math.floor(items.length * Math.pow(faker.number.float(), power));
  return items[Math.min(position, items.length - 1)];
}

function createTitles() {
  // The demo title and the demo user are the samples from Assignment 3. The queries use their ids.
  const titles = [{
    _id: new ObjectId("6770a1b2c3d4e5f607182901"),
    name: "Interstellar", releaseYear: 2014, durationMin: 169,
    genres: ["Sci-Fi", "Drama", "Adventure"], ratingAvg: 0, ratingCount: 0
  }];
  const names = faker.helpers.shuffle(
    ADJECTIVES.flatMap((adjective) => NOUNS.map((noun) => `The ${adjective} ${noun}`)));
  while (titles.length < COUNT.titles) {
    const atLaunch = titles.length < 70;
    const added = atLaunch
      ? new Date(SERVICE_START.getTime() + titles.length * 60000)
      : randomDate(SERVICE_START, DATA_END);
    titles.push({
      _id: idFromDate(added),
      name: names[titles.length],
      releaseYear: 2026 - Math.floor(45 * Math.pow(faker.number.float(), 2)),
      durationMin: randomInt(75, 180),
      genres: faker.helpers.arrayElements(GENRES, { min: 1, max: 3 }),
      ratingAvg: 0,
      ratingCount: 0
    });
  }
  return titles;
}

function createSubscription() {
  const status = faker.helpers.weightedArrayElement([
    { weight: 70, value: "active" }, { weight: 12, value: "canceled" }, { weight: 18, value: "expired" }]);
  const plan = faker.helpers.weightedArrayElement([
    { weight: 60, value: "basic" }, { weight: 28, value: "standard" }, { weight: 12, value: "premium" }]);
  const endsAt = status === "active"
    ? randomDate(new Date(DATA_END.getTime() + DAY), new Date(DATA_END.getTime() + 31 * DAY))
    : randomDate(new Date(DATA_END.getTime() - 60 * DAY), DATA_END);
  return { plan, status, endsAt };
}

function createUsers() {
  const users = [{
    _id: new ObjectId("6770a1b2c3d4e5f607182902"),
    name: "Aruzhan Sarsenova", email: "aruzhan@example.com", country: "Kazakhstan",
    createdAt: new Date("2026-03-15T10:00:00Z"),
    subscription: { plan: "standard", status: "active", endsAt: new Date("2027-01-15T00:00:00Z") }
  }];
  while (users.length < COUNT.users) {
    const isFemale = faker.datatype.boolean();
    const firstName = faker.helpers.arrayElement(isFemale ? FEMALE : MALE);
    const surname = faker.helpers.arrayElement(SURNAMES) + (isFemale ? "a" : "");
    const createdAt = randomDate(SERVICE_START, new Date(DATA_END.getTime() - 5 * DAY));
    users.push({
      _id: idFromDate(createdAt),
      name: `${firstName} ${surname}`,
      email: `${firstName}.${surname}${users.length}@example.com`.toLowerCase(),
      country: faker.helpers.weightedArrayElement([
        { weight: 85, value: "Kazakhstan" }, { weight: 8, value: "Kyrgyzstan" }, { weight: 7, value: "Uzbekistan" }]),
      createdAt,
      subscription: createSubscription()
    });
  }
  return users;
}

function createHistoryRecord(user, title) {
  const from = later(HISTORY_START, later(user.createdAt, title._id.getTimestamp()));
  // Math.sqrt moves the dates closer to today: the field holds the LAST viewing.
  const time = from.getTime() + (DATA_END - from) * Math.sqrt(faker.number.float());
  const completed = faker.datatype.boolean(0.65);
  return {
    _id: idFromDate(new Date(time)),
    userId: user._id,
    titleId: title._id,
    titleName: title.name,
    progressMin: completed ? title.durationMin : randomInt(1, title.durationMin - 5),
    completed,
    lastWatchedAt: new Date(time)
  };
}

function createHistory(users, titles) {
  const records = [{
    _id: new ObjectId("6770a1b2c3d4e5f607182903"),
    userId: users[0]._id, titleId: titles[0]._id, titleName: titles[0].name,
    progressMin: 95, completed: false, lastWatchedAt: new Date("2026-12-20T19:30:00Z")
  }];
  const pairs = new Set([`${users[0]._id}-${titles[0]._id}`]);
  while (records.length < COUNT.watch_history) {
    const user = pickUneven(users, 1.6);
    const title = pickUneven(titles, 2);
    const pair = `${user._id}-${title._id}`;
    if (pairs.has(pair)) continue; // one record per user and title
    pairs.add(pair);
    records.push(createHistoryRecord(user, title));
  }
  return records;
}

// A user rates only a title that he or she has finished, one time.
function createRatings(history, titles) {
  const quality = new Map(titles.map((title) => [String(title._id), randomInt(5, 9)]));
  const finished = history.filter((record) => record.completed);
  return faker.helpers.arrayElements(finished, COUNT.ratings).map((record) => {
    const score = quality.get(String(record.titleId)) + randomInt(-2, 2);
    const createdAt = new Date(record.lastWatchedAt.getTime() + randomInt(1, 60) * 60000);
    return {
      _id: idFromDate(createdAt),
      userId: record.userId,
      titleId: record.titleId,
      score: Math.min(10, Math.max(1, score)),
      createdAt
    };
  });
}

// Computed pattern: the average and the number of ratings are stored in the title.
function addRatingSummary(titles, ratings) {
  return titles.map((title) => {
    const scores = ratings.filter((r) => r.titleId.equals(title._id)).map((r) => r.score);
    const sum = scores.reduce((total, score) => total + score, 0);
    return { ...title, ratingAvg: scores.length ? sum / scores.length : 0, ratingCount: scores.length };
  });
}

function save(name, documents) {
  const lines = documents.map((document) => BSON.EJSON.stringify(document));
  fs.writeFileSync(path.join(__dirname, `${name}.json`), `[\n${lines.join(",\n")}\n]\n`);
  console.log(`data/${name}.json: ${documents.length} documents`);
}

const users = createUsers();
const plainTitles = createTitles();
const history = createHistory(users, plainTitles);
const ratings = createRatings(history, plainTitles);

save("titles", addRatingSummary(plainTitles, ratings));
save("users", users);
save("watch_history", history);
save("ratings", ratings);
