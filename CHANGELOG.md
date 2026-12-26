# Changelog

## 0.2.1 - 2026-12-26

Fixed

- `formatLocation()` returns "Unknown location" for `null` and `undefined`. It crashed when a component rendered it before the location was loaded.

## 0.2.0 - 2026-12-23

Fixed

- The client works in browsers with its default setup. Every request failed with "Illegal invocation" unless you passed your own `fetchImpl`.
- `getLoginHistory()` works when the Django backend does not paginate. It returned a plain array instead of `{ results, count }`.
- `useLoginLocation` clears the old location and error when the client changes, and cancels its request on unmount.
- TypeScript projects with the older `"moduleResolution": "node"` setting find the types of `/react`.
- GET requests no longer send `Content-Type`.

Added

- `GeotrackError` with `status` and `body`.
- `timeoutMs`, 10 seconds by default. `0` turns it off.
- `credentials` for Django session login, and `getAuthHeaders` may be async.
- `signal` on both methods, and `page`, `next` and `previous` for paginated history.
- `refetch` from `useLoginLocation`. The React entry is marked `"use client"` for the Next.js App Router.
- Tests and CI.

## 0.1.0 - 2026-09-19

- First release.
