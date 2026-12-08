# InkWave

Full-stack blog web application with user authentication, post publishing, and comments built with Node.js, Express, MongoDB, and vanilla JavaScript.

## Overview

InkWave pairs an Express REST API and Mongoose data layer (`server.js`) with a single-page frontend (`public/index.html`, `public/app.js`). Users can browse posts publicly, create accounts, publish and manage their own posts, and post or moderate comments.

## Implemented Features

- **User Authentication:** Registration and login (`POST /api/register`, `POST /api/login`) with email normalization, `bcryptjs` password hashing (10 salt rounds), and 7-day JWT bearer tokens.
- **Post Management:** Public chronological feed (`GET /api/posts`, newest first, 160-character home previews), full post reader (`GET /api/posts/:id`), and author-only creation, editing, and deletion (`POST`, `PUT`, `DELETE /api/posts/:id`). Deleting a post also removes its comments.
- **Comments:** Authenticated commenting on posts (`POST /api/posts/:id/comments`) and deletion (`DELETE /api/comments/:id`) permitted for either the comment author or the post author.
- **Single-Page Frontend:** Hash-routed views (`#home`, `#login`, `#write`, `#edit-<id>`, `#post-<id>`) rendered with safe DOM text nodes (`textContent` / `value`) to prevent HTML injection, keyboard focus outlines, and `prefers-reduced-motion` support.

## Tech Stack

- **Runtime:** Node.js (`>=18`)
- **Backend:** Express `^4.21.2`, Mongoose `^8.9.0`, dotenv `^16.4.7`, bcryptjs `^2.4.3`, jsonwebtoken `^9.0.2`
- **Database:** MongoDB
- **Frontend:** Vanilla HTML5, CSS3, and browser JavaScript

## Prerequisites

- [Node.js](https://nodejs.org/) 18 or later and `npm`
- A running [MongoDB](https://www.mongodb.com/) instance (local or MongoDB Atlas)

## Installation

1. Clone the repository (or download a release archive from [Releases](https://github.com/nfsprogramming/Inkwave/releases)):

   ```bash
   git clone https://github.com/nfsprogramming/Inkwave.git
   cd Inkwave
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

## Configuration

Create a `.env` file in the project root from [`.env.example`](.env.example):

```bash
cp .env.example .env
```

Set the required variables in `.env`:

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `MONGO_URI` | Yes | — | MongoDB connection string (startup fails if omitted). |
| `JWT_SECRET` | Yes | — | Secret key used to sign and verify 7-day JWTs (startup fails if omitted). |
| `PORT` | No | `3000` | Port for the Express HTTP server. |

## Usage

Start the server from the repository root:

```bash
npm start
```

When MongoDB connects, the server logs `InkWave running at http://localhost:3000` (or the configured `PORT`). Open that URL in your browser.

### REST API

All protected routes expect an `Authorization: Bearer <token>` header.

| Method | Endpoint | Access | Notes |
| --- | --- | --- | --- |
| `POST` | `/api/register` | Public | Expects `{ name, email, password }`; requires `@` in email and 6+ character password. Returns `{ id, token }`. |
| `POST` | `/api/login` | Public | Expects `{ email, password }`. Returns `{ id, token }` or `401`. |
| `GET` | `/api/posts` | Public | Returns all posts with populated `author.name`, newest first. |
| `GET` | `/api/posts/:id` | Public | Returns `{ post, comments }` with populated `author.name` (`404` if missing). |
| `POST` | `/api/posts` | Authenticated | Expects `{ title, body }`. Returns the created post. |
| `PUT` | `/api/posts/:id` | Post author | Expects `{ title, body }`. Returns the updated post (`403` if not author). |
| `DELETE` | `/api/posts/:id` | Post author | Deletes the post and its comments. Returns `{ ok: true }`. |
| `POST` | `/api/posts/:id/comments` | Authenticated | Expects `{ text }`. Returns the created comment (`404` if post missing). |
| `DELETE` | `/api/comments/:id` | Comment or post author | Deletes the comment. Returns `{ ok: true }` (`403` otherwise). |

### Data Validation Limits

- **User:** `name` up to 40 chars, `email` up to 100 chars (unique, lowercased)
- **Post:** `title` up to 150 chars, `body` up to 20,000 chars
- **Comment:** `text` up to 1,000 chars

## Project Structure

```text
Inkwave/
├── .github/
│   └── workflows/
│       └── release.yml      # Tag-triggered release packaging workflow
├── public/
│   ├── app.js               # Hash-routed SPA client and API helper
│   └── index.html           # Application shell, typography, and styles
├── .env.example             # Sample environment variables
├── .gitignore               # Git ignore rules
├── LICENSE                  # MIT License
├── package.json             # Dependencies and npm scripts
├── package-lock.json        # Locked dependency tree
├── README.md                # Project documentation
└── server.js                # Express server, Mongoose schemas, and REST API
```

## Testing & Verification

Run syntax validation on both backend and frontend JavaScript files:

```bash
npm run check
```

No automated unit/integration test suite or linter is currently configured in this repository; end-to-end verification requires a running MongoDB instance.

## Build & Releases

InkWave runs directly on Node.js without a build or bundling step. Pre-packaged release archives and `checksums.txt` are published on [GitHub Releases](https://github.com/nfsprogramming/Inkwave/releases).

To create a release locally from a clean checkout, install dependencies and verify `npm run check`, or push a version tag (`v*`) to trigger [`.github/workflows/release.yml`](.github/workflows/release.yml).

## Limitations

- `GET /api/posts` returns all posts in a single response without pagination.
- No rate limiting, security header middleware (such as Helmet), email verification, password reset, or token refresh endpoint is implemented; JWTs expire after 7 days and are stored in `localStorage`.
- `server.js` serves static files via `express.static('public')`, so it must be launched with the repository root as the working directory.
- The UI loads `Manrope` and `Unbounded` fonts from Google Fonts (`fonts.googleapis.com`), falling back to system `sans-serif` when offline.

## Contributing

1. Fork the repository and create a feature branch.
2. Keep changes focused and verify `npm run check` passes.
3. Open a pull request describing the change and how it was tested against MongoDB.

## License

Licensed under the [MIT License](LICENSE).
