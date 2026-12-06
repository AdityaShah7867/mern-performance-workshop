# MERN security workshop

A small blog with login and full create, read, update and delete. It works, and it has four security holes on purpose.

Every hole can be found with browser DevTools alone. A switch in the header changes the API between **Vulnerable** and **Fixed**, so you can show the problem and then the fix.

> This app is insecure by design. Run it on your own machine only. Never deploy it.

| # | The hole | Where you see it | The fix |
| --- | --- | --- | --- |
| 1 | The token is readable | Application tab, Local Storage | Keep secrets out of the token |
| 2 | A hidden button is not security | Console | Check the role and the owner on the server |
| 3 | The API returns password hashes | Network tab | Send only the fields the screen needs |
| 4 | The API key is in the JavaScript | Sources tab | Keep keys on the server |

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
docker run -d --name security-mongo -p 27017:27017 mongo:8
```

## 2. Install

```bash
npm install
```

```bash
cp .env.sample .env
```

On Windows Command Prompt use `copy .env.sample .env`.

## 3. Seed the data

```bash
npm run seed
```

This drops the `security_demo` database and creates three users and five posts. Run it again any time to reset.

| Email | Password | Role |
| --- | --- | --- |
| `admin@example.com` | `admin123` | admin |
| `alice@example.com` | `alice123` | user |
| `bob@example.com` | `bob123` | user |

These are demo accounts for a local database. Never use passwords like these anywhere real.

The login page has a button for each account that fills the form for you.

## 4. Run the app

```bash
npm run dev
```

Open http://localhost:3000.

## How the app works

| Page | Who can open it | What it does |
| --- | --- | --- |
| `/` | Everyone | Lists all posts. Logged-in users also get a form to write a post, and Edit and Delete on their own posts. |
| `/login` | Everyone | Email and password form, plus the demo account buttons. |
| `/admin` | Admins | Lists users and lets an admin delete them. Everyone else sees "admins only". |

1. You log in. The server checks the password and sends back a token.
2. The browser saves the token in Local Storage and reads your name and role from it.
3. Every later request sends the token in the `Authorization` header.
4. The server checks the token and decides what you may do.

The header shows who you are, a **Log out** link, and the **API mode** switch. The switch changes only what the server does. The pages stay the same.

## The four demos

Start each one with the header switch on **API mode: Vulnerable**. After showing the problem, click the switch to **Fixed** and repeat the same step.

### 1. The token is readable

1. Log in as Alice.
2. Open DevTools, go to **Application**, then **Local Storage**. Copy the value of `token`.
3. Paste this in the **Console**:

```js
JSON.parse(atob(localStorage.token.split('.')[1]))
```

You see Alice's id, name, email and role in plain text.

**The point:** a JWT is signed, not encrypted. Anyone holding it can read it. Nobody can change it without the server's secret, which is why the role inside it can be trusted by the server, and why nothing private belongs in it.

**In the code:** `lib/auth.js` decides what goes into the token.

### 2. A hidden button is not security

Alice sees no Edit or Delete button on Bob's posts and no Admin link, and opening `/admin` tells her it is for admins only. All of that is hidden in React. The API is still there.

1. Stay logged in as Alice.
2. Paste this in the Console to list every user. Alice is not an admin:

```js
const headers = { Authorization: 'Bearer ' + localStorage.token, 'Content-Type': 'application/json' }
const users = await (await fetch('/api/users', { headers })).json()
console.table(users)
```

3. Delete Bob's account:

```js
const bob = users.find((u) => u.name === 'Bob')
await (await fetch('/api/users/' + bob._id, { method: 'DELETE', headers })).json()
```

4. Reload the page. Bob's posts now say "Deleted user".

The same works for posts: Alice can `PUT` or `DELETE` `/api/posts/<id>` for a post she does not own.

**Switch to Fixed** and run step 2 again. The answer is `403 Admins only`.

**The point:** the frontend decides what to show. Only the server decides what is allowed. Being logged in is not the same as being allowed.

**In the code:** `app/api/users/route.js`, `app/api/users/[id]/route.js` and `app/api/posts/[id]/route.js`. Each fix is one `if` that checks the role or the owner.

Run `npm run seed` to bring Bob back.

### 3. The API returns password hashes

1. Log out. Open DevTools, go to **Network**, and reload the page.
2. Click the `posts` request and open **Response**. Every post carries its author's full record, including `email` and `password`. You did not even log in.
3. Log in as Alice and click the `login` request. The response has the token and Alice's full record, with her password hash.

**"But it is hashed."** A hash cannot be reversed, but it can be guessed. An attacker tries common passwords against it on their own machine, as fast as they like. `alice123` falls in seconds.

**Switch to Fixed** and reload. The author is now only an id and a name, and the login response has no password.

**The point:** never send a whole database record. Pick the fields the screen needs.

**In the code:** `app/api/posts/route.js` (`populate('author')` against `populate('author', 'name')`) and `app/api/auth/login/route.js`.

### 4. The API key is in the JavaScript

The "Tip of the day" line at the bottom of every page calls an API that needs a key. The key is in a frontend environment variable.

1. Open DevTools, go to **Network**, reload, and find the `quote` request. The key is in the URL.
2. Or go to **Sources**, press Ctrl+Shift+F (Cmd+Option+F on a Mac) and search for `quote-demo-key`. It is in the JavaScript that every visitor downloads.

**The point:** frontend environment variables (`NEXT_PUBLIC_`, `VITE_`, `REACT_APP_`) are copied into the code sent to the browser. They are settings, not secrets.

**The fix** is not behind the switch, because it means moving code: call the outside API from your own server route, keep the key in a server-only variable, and let the browser call your route. The key in this demo unlocks nothing real.

## Tests

**Unit tests** check single functions: creating and checking tokens, and cleaning post input. They need no database and no running app.

```bash
npm run test:unit
```

**End-to-end tests** call the real API over HTTP with a real database. They cover login, post create/read/update/delete, and every hole in both Vulnerable and Fixed mode. Start the app first with `npm run dev`, then in a second terminal:

```bash
npm run test:e2e
```

If the app runs on another port, pass the address:

```bash
BASE_URL=http://localhost:3001 npm run test:e2e
```

The end-to-end tests reseed the database before and after they run, and leave the app in Vulnerable mode.

**Headed browser tests** open a real browser window and click through the app while you watch: a visitor reading posts, a wrong password, Alice writing, editing and deleting a post, the admin page, and the API mode switch. The first time, download the test browser:

```bash
npx playwright install chromium
```

Then, with the app running:

```bash
npm run test:e2e:headed
```

Each action is slowed down so a room can follow it. To change the pace, set `SLOW_MO` in milliseconds, for example `SLOW_MO=1000` for slower or `SLOW_MO=0` for full speed. `BASE_URL` works here too.

## Where the code is

| File | What it does |
| --- | --- |
| `lib/auth.js` | Creates and checks tokens. Holds the Vulnerable/Fixed switch. |
| `lib/db.js` | Connection and the `User` and `Post` models |
| `app/api/auth/login/route.js` | Login |
| `app/api/posts/` | Create, read, update and delete posts |
| `app/api/users/` | List and delete users |
| `app/api/quote/route.js` | The fake outside API for demo 4 |
| `app/page.js` | The posts page |
| `app/login/page.js` | The login page |
| `app/admin/page.js` | The admin page |
| `app/shared.js` | The header, the API helper and the token reader |
| `scripts/seed.js` | The seed script |

Search the API folder for `isFixed()` to see every hole next to its fix.

## Check your own project

1. Decode your own token. Is anything in it that a user should not read?
2. For every route that changes or deletes data, ask: does the server check who is asking, or only that someone is logged in?
3. Open the Network tab on every page. Is any response carrying a password, even hashed, or data the screen does not show?
4. Search your built frontend for your API keys and database URL.
5. Check that `.env` is in `.gitignore`.
6. Use a long random `JWT_SECRET`, different on every machine.

A prompt to give your AI assistant for any route:

> Act as an attacker who is logged in as a normal user. How would you misuse this endpoint, and what should the server check?

## Problems

| What you see | Fix |
| --- | --- |
| `Could not reach MongoDB` | MongoDB is not running. Go back to step 1. |
| No posts on the page | Run `npm run seed`. |
| Port 3000 is busy | `npm run dev -- -p 3001` |
| Logged out after restarting | Tokens last two hours. Log in again. |
| The switch went back to Vulnerable | It resets when the server restarts. |
