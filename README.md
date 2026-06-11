# URL Shortener Service

Full-stack URL shortener built with React, Node.js, PostgreSQL, Redis, Docker, and Nginx. The application supports shortening long URLs, optional custom aliases, redirect tracking, and click analytics.

## Features

- Shorten long URLs into compact shareable links
- Support for optional custom aliases
- Redirect handling with HTTP 302 responses
- Click tracking stored in PostgreSQL
- Redis caching for faster redirects
- Docker Compose setup for local development
- Nginx reverse proxy for serving the client and routing short links to the backend

## Tech Stack

- Frontend: React, Vite, Axios
- Backend: Node.js, Express
- Database: PostgreSQL
- Cache: Redis
- Containerization: Docker, Docker Compose
- Reverse Proxy: Nginx

## Project Structure

```text
.
├── client/          # React frontend served with Nginx in production
├── server/          # Express API, redirect logic, and analytics
├── docker-compose.yml
└── README.md
```

## Architecture

```mermaid
flowchart LR
	U[User] --> C[Client App\nReact + Vite + Nginx]
	C -->|POST /api/shorten| S[Server\nExpress API]
	C -->|GET /:shortId| N[Nginx Reverse Proxy]
	N --> S
	S --> P[(PostgreSQL)]
	S --> R[(Redis Cache)]
	S -->|302 Redirect| O[Original URL]
	S -->|Stats| C
```

## How It Works

1. The client sends a request to the backend to create a short URL.
2. The backend stores the original URL in PostgreSQL and generates a short ID.
3. When a short link is opened, the backend checks Redis first.
4. If the link is not cached, the backend reads it from PostgreSQL, caches it in Redis, increments the click count, and redirects the user.
5. The frontend can fetch live stats for the shortened link.

## Prerequisites

- Docker and Docker Compose
- Node.js 20+ if you want to run the apps without Docker

## Environment Variables

The server uses environment variables for runtime configuration. Example values:

```env
PORT=5000
DATABASE_URL=postgresql://user:password@postgres:5432/urlshortener
REDIS_URL=redis://redis:6379
BASE_URL=http://localhost:5000
```

For the frontend, you can set:

```env
VITE_API_URL=http://localhost:5000/api
```

Note: `.env` files are ignored by Git through the root `.gitignore`.
Example templates are available at `server/.env.example` and `client/.env.example`.

## Run with Docker

```bash
docker compose up --build
```

Services:

- Client: http://localhost:3000
- Server API: http://localhost:5000
- PostgreSQL: localhost:5432
- Redis: localhost:6379

In this setup, short URLs opened through the client port are proxied to the backend automatically.

## Run Locally Without Docker

### Server

```bash
cd server
npm install
npm start
```

### Client

```bash
cd client
npm install
npm run dev
```

## API Endpoints

### `POST /api/shorten`

Create a short URL.

Request body:

```json
{
	"originalUrl": "https://example.com/very/long/link",
	"customAlias": "my-link"
}
```

Response:

```json
{
	"shortUrl": "http://localhost:5000/abc123",
	"clicks": 0
}
```

### `GET /:shortId`

Redirects to the original URL and increments the click count.

### `GET /api/stats/:shortId`

Returns the stored metadata and click count for a short URL.

