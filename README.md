# Movie Streaming Service – MongoDB

Topic 6. Group SE-2524.
Team: Bogdat Batyrkhan, Kadashov Alikhan, Kayir Abilmansur.

## Tools

| Tool | Version we used | Check |
|---|---|---|
| MongoDB Community Server | 9.0.9 (8.x or newer) | `mongosh --eval "db.version()"` |
| mongosh | 2.14.3 | `mongosh --version` |
| MongoDB Database Tools (`mongoimport`) | 100.20.1 | `mongoimport --version` |
| Node.js | 22.24 or newer | `node --version` |

The npm packages are `mongodb` 8.0.0 and `@faker-js/faker` 10.6.0.

## Build the database from zero

Run all commands in PowerShell from the root folder of the repository.

0. Delete the old database, if there is one:

```
mongosh "mongodb://localhost:27017/streaming" --eval "db.dropDatabase()"
```

1. Create the collections with validators and unique indexes:

```
mongosh "mongodb://localhost:27017/streaming" schema/create_collections.js
```

2. Create the `.env` file, install the packages and generate the data:

```
Copy-Item .env.example .env
npm.cmd install
node data/generate.js
```

The generator has a fixed seed, so it always creates the same documents.

3. Load the data. `titles`, `users` and `ratings` are loaded with `insertMany`, `watch_history` with `mongoimport`:

```
node --env-file=.env data/insert_many.js
mongoimport --uri "mongodb://localhost:27017/streaming" --collection watch_history --file data/watch_history.json --jsonArray
```

4. Check the data. The last seven lines must end with 0:

```
mongosh "mongodb://localhost:27017/streaming" --quiet data/check_references.js
```

Expected: 100 titles, 200 users, 3000 watch_history, 300 ratings.

## Run the queries

One file is one query:

```
mongosh "mongodb://localhost:27017/streaming" --quiet queries/midterm/q01.js
```

The number of the query is the number of the operation from Assignment 3. `q13` is a second query for operation 4.

| File | Question | Main operators |
|---|---|---|
| q01 | Title page | projection |
| q02 | Save the current minute | updateOne, $set, upsert |
| q03 | Continue watching | sort, limit |
| q04 | Search by name or genre | $or, $in, $lte |
| q05 | Check the subscription | embedded field, $and, $gt |
| q06 | Rate a title | insertOne, $inc |
| q07 | Change the subscription | $set on an embedded document |
| q08 | Top titles of the month | $lookup (reference) |
| q09 | Add new titles | insertMany |
| q10 | Delete from the history | deleteOne |
| q11 | Rename a title and its copies | updateOne, updateMany, $ne |
| q12 | Newest titles | sort, limit |
| q13 | Movies for the evening | $and, $nor, $not, $ne |

q02, q06, q07, q09, q10 and q11 change the data. To get the first state back, build the database again from step 0.

## A document that the validator rejects

```
mongosh "mongodb://localhost:27017/streaming" --quiet schema/rejected_insert.js
```

## Run the application

One read (operation 3) and one write (operation 2):

```
node --env-file=.env app/index.js
```

## Folders

- `docs/a3/` – ERD and CRD from Assignment 3
- `docs/midterm/` – report, slides, UML diagrams, final CRD
- `data/` – generator, JSON files, loading script, check of the references
- `schema/` – validators and the rejected insert
- `queries/midterm/` – 13 queries
- `app/` – Node.js application
