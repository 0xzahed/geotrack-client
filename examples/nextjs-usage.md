# Next.js Usage Example

```bash
npm install @0xzahed/geotrack-client
```

## Basic client usage (any component / server action)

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

## React hook usage (client component)

```tsx
"use client";
import { GeotrackClient } from "@0xzahed/geotrack-client";
import { useLoginLocation } from "@0xzahed/geotrack-client/react";

const client = new GeotrackClient({
  baseUrl: process.env.NEXT_PUBLIC_API_URL + "/api/geotrack",
  getAuthHeaders: () => ({ Authorization: `Bearer ${getToken()}` }),
});

export default function LastLoginBadge() {
  const { location, loading, error } = useLoginLocation(client);

  if (loading) return <span>Loading location…</span>;
  if (error) return null;

  return (
    <span>
      Last login from {location?.city}, {location?.division}, {location?.country}
    </span>
  );
}
```
