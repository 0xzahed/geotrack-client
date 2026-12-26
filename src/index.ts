/**
 * geotrack-client
 * Lightweight client for consuming a Django `geotrack` backend from
 * Next.js / React apps. No browser permission prompts — reads
 * IP-derived location data already resolved by the Django backend.
 */

export interface LoginLocation {
  id: number;
  ip_address: string;
  country: string | null;
  country_code: string | null;
  division: string | null;
  district: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  user_agent: string | null;
  created_at: string;
}

export interface LoginHistory {
  results: LoginLocation[];
  /** Number of logins on the server, not only on this page. */
  count: number;
  /** URL of the next page, or null. Always null when the backend does not paginate. */
  next: string | null;
  /** URL of the previous page, or null. */
  previous: string | null;
}

type AuthHeaders = Record<string, string>;

export interface GeotrackClientOptions {
  /** Base URL of your Django API, e.g. "https://api.example.com/api/geotrack" */
  baseUrl: string;
  /**
   * Function returning auth headers to attach to every request,
   * e.g. () => ({ Authorization: `Bearer ${token}` }). It may be async, for example to refresh a token.
   */
  getAuthHeaders?: () => AuthHeaders | Promise<AuthHeaders>;
  /** Set to "include" for Django session (cookie) login on another origin. Defaults to the fetch default, "same-origin". */
  credentials?: "omit" | "same-origin" | "include";
  /** Abort a request after this many ms (default 10000). 0 turns the timeout off. */
  timeoutMs?: number;
  /** Optional custom fetch implementation (defaults to global fetch) */
  fetchImpl?: typeof fetch;
}

export interface RequestOptions {
  /** Cancels the request, e.g. when a component unmounts. */
  signal?: AbortSignal;
}

/** Thrown when the server answers with an error status. */
export class GeotrackError extends Error {
  /** HTTP status, e.g. 401 when not logged in, or 404 when the user has no login history yet. */
  readonly status: number;
  /** Raw response body. */
  readonly body: string;

  constructor(status: number, body: string) {
    super(`geotrack-client request failed (${status}): ${body}`);
    this.name = "GeotrackError";
    this.status = status;
    this.body = body;
  }
}

export class GeotrackClient {
  private baseUrl: string;
  private options: GeotrackClientOptions;

  constructor(options: GeotrackClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, "");
    this.options = options;
  }

  private async request<T>(path: string, { signal }: RequestOptions = {}): Promise<T> {
    const { getAuthHeaders, credentials, timeoutMs = 10_000, fetchImpl } = this.options;
    const headers: Record<string, string> = {
      Accept: "application/json",
      ...(getAuthHeaders ? await getAuthHeaders() : {}),
    };

    const ctrl = new AbortController();
    const cancel = () => ctrl.abort(signal?.reason);
    if (signal?.aborted) cancel();
    signal?.addEventListener("abort", cancel);
    let timedOut = false;
    const timer = timeoutMs > 0 ? setTimeout(() => { timedOut = true; ctrl.abort(); }, timeoutMs) : undefined;

    try {
      const init: RequestInit = { headers, signal: ctrl.signal, ...(credentials ? { credentials } : {}) };
      const url = `${this.baseUrl}${path}`;
      // Browsers reject fetch when it is called as a method of another object, so call it as a plain function.
      const res = await (fetchImpl ? fetchImpl(url, init) : fetch(url, init));
      if (!res.ok) throw new GeotrackError(res.status, await res.text().catch(() => ""));
      return (await res.json()) as T;
    } catch (err) {
      if (timedOut) throw new Error(`geotrack-client request timed out after ${timeoutMs}ms`);
      throw err;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", cancel);
    }
  }

  /**
   * Fetch the authenticated user's most recent login location.
   * Rejects with a GeotrackError of status 404 when the user has no login history yet.
   */
  async getLatestLocation(options?: RequestOptions): Promise<LoginLocation> {
    return this.request<LoginLocation>("/latest-location/", options);
  }

  /**
   * Fetch the authenticated user's login history (most recent first).
   * Works with and without Django REST Framework pagination. `page` needs PageNumberPagination on the backend.
   */
  async getLoginHistory(options: RequestOptions & { page?: number } = {}): Promise<LoginHistory> {
    const query = options.page === undefined ? "" : `?page=${encodeURIComponent(options.page)}`;
    const data = await this.request<LoginLocation[] | (Partial<LoginHistory> & { results: LoginLocation[] })>(`/login-history/${query}`, options);
    if (Array.isArray(data)) return { results: data, count: data.length, next: null, previous: null };
    return { results: data.results, count: data.count ?? data.results.length, next: data.next ?? null, previous: data.previous ?? null };
  }
}

/**
 * Formats a LoginLocation into a human-readable string, e.g.
 * "Dhaka, Dhaka Division, Bangladesh". Gives "Unknown location" for null and
 * undefined, so the `location` of useLoginLocation can be passed while it loads.
 */
export function formatLocation(loc: Partial<Pick<LoginLocation, "city" | "division" | "country">> | null | undefined): string {
  return [loc?.city, loc?.division, loc?.country].filter(Boolean).join(", ") || "Unknown location";
}
