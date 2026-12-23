"use client";
/**
 * Optional React hook — only used if you import from "@0xzahed/geotrack-client/react".
 * Requires react as a peer dependency.
 */

import { useCallback, useEffect, useState } from "react";
import type { GeotrackClient, LoginLocation } from "./index.js";

interface State {
  location: LoginLocation | null;
  loading: boolean;
  error: Error | null;
}

const LOADING: State = { location: null, loading: true, error: null };

/**
 * Loads the latest login location. Create the client outside the component, or with useMemo:
 * a client that is new on every render starts a new request on every render.
 */
export function useLoginLocation(client: GeotrackClient): State & { refetch: () => void } {
  const [state, setState] = useState<State>(LOADING);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    setState((s) => (s === LOADING ? s : LOADING));

    client.getLatestLocation({ signal: ctrl.signal }).then(
      (location) => {
        if (!ctrl.signal.aborted) setState({ location, loading: false, error: null });
      },
      (err) => {
        if (!ctrl.signal.aborted) setState({ location: null, loading: false, error: err instanceof Error ? err : new Error(String(err)) });
      },
    );

    return () => ctrl.abort();
  }, [client, attempt]);

  const refetch = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, refetch };
}
