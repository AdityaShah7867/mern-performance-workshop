# MERN performance demo

A small Next.js + MongoDB app that shows why a query can be correct and still slow.
It seeds 200,000 posts into a local database, then lets you run four slow queries and their fast versions side by side, with the time, the number of documents and the payload size for each.

| Case | Slow version | Fast version |
| --- | --- | --- |
| 1. Missing index | Collection scan over every post | Compound index on `category` + `createdAt` |
| 2. No pagination | Returns every post in a category | `skip` + `limit`, 20 per page |
| 3. Over-fetching | Full Mongoose documents with the body | `.select()` + `.lean()` |
| 4. N+1 queries | One author query per post | `.populate()`, two queries total |

## What you need

- Node.js 18.18 or newer (`node -v`)
- MongoDB running on your machine

## 1. Start MongoDB

Pick one.

**macOS (Homebrew)**

```bash
brew tap mongodb/brew && brew install mongodb-community
```

```bash
brew services start mongodb-community
```

**Windows**

Install [MongoDB Community Server](https://www.mongodb.com/try/download/community) with the default options. It runs as a service after install.

**Docker (any OS)**

```bash
docker run -d --name perf-mongo -p 27017:27017 mongo:8
```

Check that it is up:

```bash
mongosh --eval "db.version()"
```

## 2. Install

```bash
npm install
```

Then create your settings file:

```bash
cp .env.sample .env
```

On Windows Command Prompt use `copy .env.sample .env`.

The default value points at MongoDB on your own machine, so you can leave it as it is. Both the app and the seed script read this file.

## 3. Seed the data

```bash
npm run seed
```

This drops the `perf_demo` database and creates 1,000 users and 200,000 posts with no indexes. It takes a few seconds.

Want a different size? Pass the number of posts:

```bash
npm run seed -- 1000000
```

The numbers in the session slides come from a run with 1,000,000 posts. More posts make the slow queries slower. 200,000 is enough to see the gap. 1,000,000 makes it obvious on a projector and uses roughly 250 MB of disk.

## 4. Run the app

```bash
npm run dev
```

Open http://localhost:3000.

## How to use the page

The top of the page shows what is in the database: number of posts and users, data size, and whether the index is ON or OFF.

Each case has its own tab, with a button per query. Every click adds a row to the results table, so the before and after stay on screen. Once you have run both the slow and the fast version, a green line sums up the difference.

Suggested order:

1. **Missing index.** Click **Run** with the index OFF. Note the time and `COLLSCAN, 200,000 docs examined`. Click **Create the index**, then **Run** again. The plan becomes `IXSCAN, 20 docs examined`.
2. **No pagination.** Run slow, then fast. Look at the payload column: megabytes against kilobytes.
3. **Over-fetching.** Run slow, then fast. Same 2,000 posts, a fraction of the payload.
4. **N+1 queries.** Run slow, then fast. Same result, 201 database calls against 2.

Click **Drop the index** to reset case 1. Run `npm run seed` again to reset everything.

Numbers change from machine to machine and from run to run. The first run after starting the server is slower, so run each query twice and read the second number.

## Where the code is

| File | What it does |
| --- | --- |
| `lib/scenarios.js` | Every slow and fast query. Start here. |
| `lib/db.js` | Connection and the `User` and `Post` models |
| `scripts/seed.js` | The seed script |
| `app/api/run/route.js` | Runs one query and measures it |
| `app/api/index/route.js` | Creates or drops the index |
| `app/Runner.js` | The buttons and result tables |

The queries are plain Mongoose. They work the same way inside an Express route.

## Try it on your own project

1. Open DevTools, go to the Network tab, and find your slowest API call. Write down the time.
2. Run its query with `.explain('executionStats')`. If you see `COLLSCAN`, it needs an index.
3. Check that every list endpoint has a `limit`.
4. Check that you only select the fields the screen shows.
5. Look for a query inside a loop. Replace it with `populate` or one `$in` query.
6. Measure again and write down the new time.

A prompt to give your AI assistant for any endpoint:

> This collection will have 100,000 documents. What will be slow in this endpoint, and which indexes does it need?

## Settings

There is one setting, `MONGODB_URI`, in your `.env` file. It defaults to `mongodb://127.0.0.1:27017/perf_demo`.

To use another database, such as a free MongoDB Atlas cluster, change that line, then seed again and restart `npm run dev`. Seeding drops the database named in the URI, so never point it at one you care about.

`.env` is ignored by git. Only `.env.sample` is committed.

## Problems

| What you see | Fix |
| --- | --- |
| `Could not reach MongoDB` | MongoDB is not running. Go back to step 1. |
| `No data found` on the page | Run `npm run seed`. |
| Port 3000 is busy | `npm run dev -- -p 3001` |
| The slow and fast times look close | Seed more posts: `npm run seed -- 1000000` |
