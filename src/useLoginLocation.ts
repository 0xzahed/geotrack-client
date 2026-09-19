/**
 * Optional React hook — only used if you import from "geotrack-client/react".
 * Requires react as a peer dependency.
 */

import { useEffect, useState } from "react";
import { GeotrackClient, LoginLocation } from "./index.js";

export function useLoginLocation(client: GeotrackClient) {
  const [location, setLocation] = useState<LoginLocation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let cancelled = false;

    client
      .getLatestLocation()
      .then((loc) => {
        if (!cancelled) setLocation(loc);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err : new Error(String(err)));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [client]);

  return { location, loading, error };
}
