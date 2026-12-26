# @0xzahed/geotrack-client

TypeScript client for consuming a [`django-geotrack`](https://github.com/0xzahed/django-geotrack)
backend from Next.js / React apps.

The Django app records IP-derived location (country / division / district / city)
on every user login automatically — no browser permission popup needed. This
package is the frontend half: fetch that data back and display it.

## Install

```bash
npm install @0xzahed/geotrack-client
```

Works with plain fetch (Node 18+, browsers) — React is only needed if you use
the optional `useLoginLocation` hook.

## Quick start

```ts
import { GeotrackClient, formatLocation } from "@0xzahed/geotrack-client";

const client = new GeotrackClient({
  baseUrl: "https://your-django-api.com/api/geotrack",
  getAuthHeaders: () => ({
    Authorization: `Bearer ${yourAccessToken}`,
  }),
});

const latest = await client.getLatestLocation();
console.log(formatLocation(latest)); // "Dhaka, Dhaka Division, Bangladesh"
```

## React hook

```tsx
"use client";
import { GeotrackClient } from "@0xzahed/geotrack-client";
import { useLoginLocation } from "@0xzahed/geotrack-client/react";

const client = new GeotrackClient({
  baseUrl: process.env.NEXT_PUBLIC_API_URL + "/api/geotrack",
  getAuthHeaders: () => ({ Authorization: `Bearer ${getToken()}` }),
});

export default function LastLoginBadge() {
  const { location, loading, error, refetch } = useLoginLocation(client);

  if (loading) return <span>Loading location…</span>;
  if (error) return null;

  return (
    <span>
      Last login from {location?.city}, {location?.division}, {location?.country}
    </span>
  );
}
```

Create the client outside the component, or with `useMemo`. A client that is new on every render starts a new request on every render.

## API

### `new GeotrackClient(options)`

| Option | Type | Description |
|---|---|---|
| `baseUrl` | `string` | Base URL of the geotrack API, e.g. `https://api.example.com/api/geotrack` |
| `getAuthHeaders` | `() => Record<string, string>` | Optional. Called per request — return auth headers. May be async |
| `credentials` | `"omit" \| "same-origin" \| "include"` | Optional. Use `"include"` for Django session login on another origin |
| `timeoutMs` | `number` | Optional. Default `10000`, `0` turns it off |
| `fetchImpl` | `typeof fetch` | Optional. Custom fetch implementation (defaults to global `fetch`) |

### Methods

| Method | Returns | Endpoint |
|---|---|---|
| `getLatestLocation()` | `Promise<LoginLocation>` | `GET /latest-location/` |
| `getLoginHistory({ page? })` | `Promise<{ results, count, next, previous }>` | `GET /login-history/` |

Both accept `{ signal }` to cancel the request. `getLoginHistory` works with and without Django REST Framework pagination.

### Errors

An error status rejects with a `GeotrackError`:

```ts
import { GeotrackError } from "@0xzahed/geotrack-client";

try {
  await client.getLatestLocation();
} catch (err) {
  if (err instanceof GeotrackError && err.status === 404) {
    // this user has no login history yet
  }
}
```

### `formatLocation(loc)`

Joins `city`, `division`, `country` into a readable string — `"Dhaka, Dhaka Division, Bangladesh"`, or `"Unknown location"` when it is empty, `null` or `undefined`.

### `LoginLocation`

```ts
interface LoginLocation {
  id: number;
  ip_address: string;
  country: string | null;
  country_code: string | null;
  division: string | null;   // state / region
  district: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  user_agent: string | null;
  created_at: string;        // ISO 8601
}
```

Both endpoints require authentication (`IsAuthenticated` on the Django side) —
pass a token via `getAuthHeaders`, or set `credentials: "include"` for session cookies
(the backend must then allow your origin and credentials in its CORS settings).

## Dual ESM + CJS

Ships both module formats — `import` gets ESM (`dist/esm/`), `require` gets
CommonJS (`dist/`). No configuration needed; works with Next.js, Vite, webpack,
and plain Node.

## Backend

Requires the companion Django app: https://github.com/0xzahed/django-geotrack

## License

MIT
