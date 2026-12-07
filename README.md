# Campus Events API

A NestJS and TypeScript API for browsing campus events and their sessions. The project uses in-memory sample data, so it does not need a database.

## Requirements

- Node.js
- npm

For SMTP email, configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, and `SMTP_PASS`. Import `MailModule` into a consuming Nest module to inject its exported `MailService`; call `sendWelcomeEmail(to, name)` instead of connecting to Nodemailer directly.

## Run the API

From the project folder, install dependencies and start the development server:

```bash
npm install
npm run start:dev
```

The API listens on `http://localhost:4000` by default (or `PORT` if configured). Routes use the `/api` prefix.

## Data model

- An event has an ID, title, description, location, date, category, publication flag, status, and a list of sessions.
- A session has an ID, event ID, title, start and end times, room, and mode.
- A session's `eventId` should match the ID of the event whose `sessions` array contains it.
- Seed data is defined in `src/events/events.seed.ts`. Changes made through the API are kept in memory and reset when the server restarts.

Event statuses are `Upcoming`, `Past`, `Ongoing`, and `Canceled`. Session modes are `Online`, `Offline`, and `Canceled`.

## Routes

| Method | Route | Description |
| --- | --- | --- |
| GET | `/api/events` | List events with optional filtering, sorting, and pagination |
| GET | `/api/events/upcoming` | List events dated today or later |
| GET | `/api/events/:id` | Get one event by ID |
| GET | `/api/events/:eventId/sessions` | List sessions belonging to an event |
| GET | `/api/events/:eventId/sessions/:sessionId` | Get one session belonging to an event |
| POST | `/api/events` | Create an event (ADMIN or ORGANIZER JWT required) |
| PATCH | `/api/events/:id` | Update an event (ADMIN or owning ORGANIZER JWT required) |
| PATCH | `/api/events/:id/sessions/:sessionId` | Update a session under an event (ADMIN or owning ORGANIZER JWT required) |
| DELETE | `/api/events/:id` | Cancel an upcoming event (ADMIN or owning ORGANIZER JWT required) |

The fixed `/upcoming` route is declared before the dynamic `/:id` route so that `upcoming` is treated as a route name, not an event ID. GET event and session routes require a signed-in user; students see published events only.

## Authorization assignment

The authorization roles are `ADMIN`, `ORGANIZER`, and `STUDENT`. New registrations receive `STUDENT`. A role is copied into the JWT at login, so a changed role takes effect after the user signs in again. Event ownership is stored as `organizerId` and is set from the authenticated user's ID when the event is created; request bodies cannot set it.

`RolesGuard` and the `@Roles()` decorator provide the coarse role check on write routes. A student is stopped with `403` before the event is loaded. `EventPolicy` contains the resource rules: ADMIN can manage any event, ORGANIZER can manage only events whose `organizerId` equals their user ID, and STUDENT can view published events. `EventsService` repeats the ownership check before each event or session update, so callers that bypass the HTTP controller still cannot bypass ownership. A missing or not-owned resource returns `404`. Session updates first load the event, then find the session under it and verify `session.eventId` matches the URL event ID.

Run the authorization unit tests with `npm test`. The focused cases cover ADMIN update, owner update, another organizer's denial, student role rejection, session updates, and a session ID supplied under the wrong event URL. The complete end-to-end checklist in the architecture PDF can be exercised with separate ADMIN, owner ORGANIZER, other ORGANIZER, and STUDENT tokens; the seeded events use owner IDs 10 and 20.

## List options

`GET /api/events` supports these query parameters:

| Parameter | Description | Example |
| --- | --- | --- |
| `category` | Filter by category (case-insensitive exact match) | `?category=technology` |
| `location` | Filter by location (case-insensitive exact match) | `?location=online` |
| `isPublished` | Filter by publication status | `?isPublished=true` |
| `sortBy` | Sort by `eventDate` or `title` | `?sortBy=eventDate` |
| `order` | Sort `asc` or `desc` | `?order=desc` |
| `page` | Page number, starting at 1; default is 1 | `?page=2` |
| `limit` | Items per page; default is 5 | `?limit=3` |

Filtering happens first, sorting second, and pagination last. The API sorts a copy of the results so the seed data keeps its original order.

The list response has this shape:

```json
{
  "items": [],
  "total": 0,
  "page": 1,
  "limit": 5,
  "totalPages": 0
}
```

For example:

```text
GET /api/events?category=technology&sortBy=eventDate&order=asc&page=1&limit=5
```

## Create an event

Send JSON to `POST /api/events` with a valid access token for an `ORGANIZER` or `ADMIN` user. Roles are stored on the user and copied into the access token at login; a role change takes effect when the user gets a new token. The server assigns event ownership from the authenticated user; clients cannot set the owner or status. `title`, `description`, `category`, `location`, and `eventDate` are required. The status is set to `Upcoming` for today or a future date and `Past` for an earlier date. `isPublished` defaults to `true`, and new events start with an empty sessions list.

The event policy allows ADMIN to manage every event and ORGANIZER to manage events they own. ORGANIZER cancellation is limited to Upcoming events. The current user and event repositories are in memory, so registrations and event changes reset when the API process restarts.

Example using curl in Bash:

```bash
curl -i -X POST "http://localhost:4000/api/events" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  --data-raw '{"title":"Intro to Cloud Computing","description":"A beginner-friendly campus workshop.","location":"Engineering Block, Room 2","eventDate":"2026-12-04T09:00:00.000Z","category":"technology","isPublished":true}'
```

Use `PATCH /api/events/:id` to update an owned event and `PATCH /api/events/:id/sessions/:sessionId` to update a session. Use `DELETE /api/events/:id` to cancel an event; organizer cancellation is allowed only while its status is `Upcoming`. Ownership refusals return `404`, concealing ownership details.

## Try the API with curl

```bash
curl -i "http://localhost:4000/api/events"
curl -i "http://localhost:4000/api/events?category=technology"
curl -i "http://localhost:4000/api/events?isPublished=false"
curl -i "http://localhost:4000/api/events?sortBy=eventDate&order=asc&page=1&limit=2"
curl -i "http://localhost:4000/api/events/upcoming"
curl -i "http://localhost:4000/api/events/1"
curl -i "http://localhost:4000/api/events/1/sessions"
curl -i "http://localhost:4000/api/events/1/sessions/101"
curl -i "http://localhost:4000/api/events/9999"
```

The `-i` option prints the HTTP status code with each response.

## Status codes

- `200 OK` for successful GET, PATCH, and cancellation requests.
- `201 Created` for a successful event creation.
- `401 Unauthorized` when a protected route has no valid access token.
- `403 Forbidden` when an authenticated user lacks the role required for a write route.
- `400 Bad Request` for invalid request data or query parameters.
- `404 Not Found` when the requested event or session does not exist, or the event policy denies access.
