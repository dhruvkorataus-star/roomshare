# RoomShare

A room-sharing platform for people looking to rent a single room rather than a
whole property — with the photos and details you actually need before you travel
across a city to inspect a place.

**Live demo: https://roomshare-iota.vercel.app**

> The API runs on a free Render instance that sleeps after 15 minutes of
> inactivity. The first request after a quiet period can take 30–60 seconds to
> wake it up. After that it is fast.

<!-- Screenshot goes here once captured:
![Browsing rooms on RoomShare](docs/screenshots/browse.png)
-->


## The problem I was trying to solve

I moved to Australia as an international student with no family or friends here.
Like most people in that position, I had nowhere to live and no rental history,
no local references and not enough documents to be taken seriously for a whole
property. I only needed one room, and I got lucky — a friend of a friend had a
spare one.

Most people are not that lucky. What they find instead is Telegram groups, where
rooms are advertised in a line or two of text with no photos, no address beyond a
suburb name, and no way to tell whether a place is worth the two-hour round trip
to go and look at it. Meanwhile plenty of people who hold a lease have a spare
room and would happily share it — they just have nowhere decent to advertise it.

RoomShare is an attempt at the missing middle: a place where someone with a spare
room can post a proper listing, and someone looking for one can see what they are
actually travelling to inspect.

## What it does

- **Browse rooms** with photos, weekly rent, suburb and room type
- **Filter** by suburb, budget and community
- **Post a room** with up to six photos, if you are signed in
- **Accounts** with email and password, sessions handled with JWTs

### On the community filter

People often prefer to share a home with others from their own community —
language, food and living habits all get easier. Listings can carry an optional
community tag, and you can filter by it.

This applies to **shared accommodation only**, where you are choosing who you
live with, and that distinction matters: Australian anti-discrimination law
treats sharing your own home differently from letting out a whole property. The
same filter would not be appropriate on whole-property rentals, and it is not
offered here.

## Tech stack, and why

| Choice | Reason |
| --- | --- |
| **React + TypeScript (Vite)** | Vite has a fast dev server and a lean production build; TypeScript catches mistakes before runtime |
| **CSS Modules** | Real CSS, scoped per component. Chose it over Tailwind so the styling stays readable and the design tokens live in one file |
| **Node + Express + TypeScript** | Small, explicit and widely understood |
| **PostgreSQL (Neon)** | Relational data — users own listings, listings own photos. Neon's free tier is serverless and needs no local install |
| **Prisma** | Type-safe queries and versioned migrations tracked in git |
| **Cloudinary** | Image hosting and CDN delivery. Hosting platforms have ephemeral filesystems, so uploads cannot be stored on the server itself |
| **bcryptjs / jsonwebtoken** | Password hashing and stateless sessions. Chose `bcryptjs` over `bcrypt` because it needs no native compilation, which avoids build problems on Windows and on the deploy host |

## How it fits together

```
Browser
  |
  |--> Vercel      static React build, served from a CDN
  |      |
  |      '--> Render     Node/Express API
  |                |
  |                '--> Neon       PostgreSQL
  |
  '--> Cloudinary  listing images
```

The client and the API are deployed separately because they have different
needs: the React app compiles to static files that a CDN can serve, while the API
has to run as a live process.

## Data model

```
User  1 ---- * Listing  1 ---- * Photo
```

- A **User** owns many **Listings**. Deleting a user is blocked while they still
  have listings, so posts are never silently orphaned.
- A **Listing** owns many **Photos**, which are removed with it (`onDelete: Cascade`),
  because a photo has no meaning without its listing.

## API

| Method | Route | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/signup` | — | Create an account, returns a JWT |
| `POST` | `/api/auth/login` | — | Log in, returns a JWT |
| `GET` | `/api/auth/me` | Bearer | The signed-in user |
| `GET` | `/api/listings` | — | Browse; filters: `suburb`, `community`, `roomType`, `minRent`, `maxRent` |
| `GET` | `/api/listings/:id` | — | A single listing |
| `POST` | `/api/listings` | Bearer | Create a listing |
| `PUT` | `/api/listings/:id` | Bearer (owner) | Update your own listing |
| `DELETE` | `/api/listings/:id` | Bearer (owner) | Delete your own listing and its images |
| `POST` | `/api/uploads` | Bearer | Upload an image, returns its URL |

Listing responses include the poster's id and name only — never their email or
password hash. The owner-only routes return `403` if you are logged in but do not
own the listing, as opposed to `401` when you are not logged in at all.

## Running it locally

You will need Node 20+, a PostgreSQL database (Neon's free tier works) and a
Cloudinary account.

```bash
git clone https://github.com/dhruvkorataus-star/roomshare.git
cd roomshare
```

**API**

```bash
cd server
npm install
cp .env.example .env     # then fill in your own values
npx prisma migrate dev   # creates the tables
npm run dev              # http://localhost:4000
```

**Client**, in a second terminal:

```bash
cd client
npm install
cp .env.example .env
npm run dev              # http://localhost:5173
```

Environment variables are documented in the `.env.example` file in each folder.

## What is not built

Being honest about the edges, because they are the interesting part:

- **No messaging.** You can see who posted a room but not contact them in the
  app. This is the biggest gap and the next thing I would build.
- **No listing verification.** Anyone can post anything. Real trust and safety —
  verifying that a lister actually holds the lease, moderating fake posts — is
  the hard problem in this space and is well beyond the scope of this project.
- **Editing a listing cannot change its photos yet** — you can edit the text
  fields, but swapping photos means deleting and reposting.
- **Removing a photo while posting** detaches it but does not delete it from
  Cloudinary, so a few unused files can accumulate. (Deleting a whole listing
  *does* clean up its images.)
- **The create-listing endpoint trusts the image URLs it is sent** rather than
  verifying they belong to this account's Cloudinary storage.
- **No tests.** Endpoints were tested by hand with Postman.
- The demo database is shared with local development, so the listings on the live
  site are sample data rather than real rooms.

## Things I ran into

**Prisma 7 dropped the built-in database driver.** `new PrismaClient()` no longer
takes a connection URL; it needs a driver adapter (`@prisma/adapter-pg`) passed
in. Working that out from the constructor validation errors took a few attempts.

**Postgres connections timed out from the app but worked from the CLI.** The
database resolves to both IPv6 and IPv4 addresses. IPv6 is unreachable on my
network, and Node races the two with a 250 ms budget per attempt — but the IPv4
connection to a US database from Australia takes around 310 ms, so Node kept
abandoning the good connection just before it succeeded. Raising
`setDefaultAutoSelectFamilyAttemptTimeout` fixed it. The Prisma CLI was never
affected because it does not use that algorithm.

**Requests worked in Postman but failed in the browser once deployed.** Postman
is not a browser, so it does not enforce the same-origin policy. The API had to
be told explicitly which origin to allow.
