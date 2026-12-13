# StayFinder

A listing and booking app along the lines of Airbnb: guests search and book stays and review them afterwards, hosts publish and manage listings. React and Vite on the front, Express and MongoDB on the back, JWT for auth.

## Layout

```
client/   React 19 + Vite. react-router, react-day-picker for date ranges,
          Leaflet + OpenStreetMap for maps (no API key).
server/   Express 5 API: Mongoose models, JWT middleware, multer uploads, tests.
```

The client calls the API through one `fetch` wrapper (`client/src/api.js`) that adds the token from `localStorage`. In development Vite proxies `/api` and `/uploads` to port 5000. In production Express also serves `client/dist`, so Render runs a single service.

Listing photos are uploaded to Cloudinary when `CLOUDINARY_URL` is set and written to `server/uploads/` otherwise. Errors are thrown as `HttpError` and turned into JSON in one handler in `server/src/app.js`: 400 bad input, 401 not logged in, 403 not allowed, 404 missing, 409 conflicts with current state.

## Booking conflicts

The obvious approach is to query for bookings whose date range overlaps the new one before inserting. That has a race: two requests can both pass the check and both insert. Instead, each booked night is its own `BookedNight` document with a unique index on `(listing, night)`. A booking inserts its nights first and saves the booking after; if any night is already taken, MongoDB rejects the insert, the nights already claimed are deleted, and the caller gets a 409. No transaction is needed, which matters because a standalone MongoDB cannot run them.

The check-out day is not stored as a night, so one guest can leave the morning another arrives. Cancelling deletes the booking's nights. Dates are plain `YYYY-MM-DD` strings handled as UTC days, which avoids timezone drift between browser and server. The availability search uses the same collection: listings with any booked night in the requested range are excluded.

## Ratings

`ratingAverage` and `ratingCount` are stored on each listing so the search page can sort by rating without aggregating on every request. They are recomputed from the reviews collection after every review is added or deleted (`recalcListingRating` in `server/src/routes/reviews.js`). When the last review is removed the listing goes back to 0 and 0. A review needs a confirmed booking of that listing whose check-out date has passed, and a guest can review a listing once.

## Schema

| Collection | Fields |
|---|---|
| `users` | name, email (unique), passwordHash (not selected by default), role: `guest` or `host` |
| `listings` | host, title, description, type, city, country, pricePerNight, maxGuests (1-20), image, location {lat, lng}, ratingAverage, ratingCount |
| `bookings` | listing, guest, checkIn, checkOut, guests, totalPrice, status: `confirmed` or `cancelled` |
| `bookednights` | listing, booking, night; unique on (listing, night) |
| `reviews` | listing, author, rating (1-5), comment; unique on (listing, author) |

Types are Apartment, House, Villa, Cabin, Cottage and Farm stay. Every collection has timestamps.

## API

Everything is under `/api`. Bodies are JSON, except listing create and update, which are `multipart/form-data` so a photo can be attached. `GET /health` returns `{"status":"ok"}`.

| Route | Who | Notes |
|---|---|---|
| `POST /auth/register` | anyone | name, email, password (8+ chars), optional role. Returns `{token, user}`. |
| `POST /auth/login` | anyone | Returns `{token, user}`. Both auth routes are limited to 50 requests per 15 minutes per IP. Tokens last 7 days. |
| `GET /auth/me` | logged in | |
| `GET /listings` | anyone | Filters: `q`, `type`, `minPrice`, `maxPrice`, `guests`, `checkIn` + `checkOut`. Sort: `price_asc`, `price_desc`, `rating`. Returns at most 100. |
| `GET /listings/:id` | anyone | Listing, reviews, and upcoming booked dates. |
| `GET /listings/mine` | host | The host's listings plus all bookings on them. |
| `POST /listings` | host | title, description, type, city, country, pricePerNight, maxGuests, lat, lng, optional `image` (JPG, PNG or WEBP, 3 MB max). |
| `PUT /listings/:id` | owning host | Same fields, all optional. |
| `DELETE /listings/:id` | owning host | 409 while confirmed future bookings exist; otherwise removes the listing's reviews, bookings and nights too. |
| `GET /bookings/mine` | logged in | |
| `POST /bookings` | logged in | listingId, checkIn, checkOut, guests. At most 30 nights, none in the past, not your own listing. The price is computed on the server. |
| `PATCH /bookings/:id/cancel` | booking owner | Not once the stay has started. |
| `POST /reviews` | guest with a finished stay | listingId, rating, comment. |
| `DELETE /reviews/:id` | review author | |

## Environment

`server/.env` (copy `server/.env.example`):

| Variable | Purpose |
|---|---|
| `NODE_ENV` | In production the server will not start without `JWT_SECRET` and `MONGO_URI`. |
| `PORT` | Default 5000. |
| `MONGO_URI` | Default `mongodb://127.0.0.1:27017/airbnb_clone`. |
| `JWT_SECRET` | Token signing secret. |
| `CLIENT_URL` | CORS origin. Default `http://localhost:5173`. |
| `CLOUDINARY_URL` | Optional, `cloudinary://<key>:<secret>@<cloud_name>`. |

`client/.env` is optional: `VITE_API_URL` is only needed if the API lives on a different domain.

## Running it

Needs Node 20+ and a MongoDB (local or Atlas).

```bash
npm run install:all
cp server/.env.example server/.env    # set MONGO_URI and JWT_SECRET
npm run seed                          # sample data; wipes the database
npm run dev:server                    # http://localhost:5000
npm run dev:client                    # http://localhost:5173
```

The seed creates 8 listings and two accounts with password `password123`: `host@example.com`, and `guest@example.com`, which already has two finished stays so reviews can be tried straight away.

## Tests

```bash
npm test                          # date rules and route protection; no database
npm run test:e2e --prefix server  # full flow against a running API
```

The e2e script writes real records, so use a local or throwaway database. It covers role checks, two simultaneous bookings for the same nights (exactly one must win), availability search, cancellation and deletion.

## Deploying

`render.yaml` describes one Render web service. Set `MONGO_URI` and `CLOUDINARY_URL` in the dashboard; `JWT_SECRET` is generated. Without Cloudinary, uploaded photos disappear on redeploy because Render's disk is ephemeral.
