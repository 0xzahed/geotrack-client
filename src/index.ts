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

export interface GeotrackClientOptions {
  /** Base URL of your Django API, e.g. "https://api.example.com/api/geotrack" */
  baseUrl: string;
  /**
   * Function returning auth headers to attach to every request,
   * e.g. () => ({ Authorization: `Bearer ${token}` })
   */
  getAuthHeaders?: () => Record<string, string>;
  /** Optional custom fetch implementation (defaults to global fetch) */
  fetchImpl?: typeof fetch;
}

export class GeotrackClient {
  private baseUrl: string;
  private getAuthHeaders?: () => Record<string, string>;
  private fetchImpl: typeof fetch;

  constructor(options: GeotrackClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/$/, "");
    this.getAuthHeaders = options.getAuthHeaders;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  private async request<T>(path: string): Promise<T> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(this.getAuthHeaders ? this.getAuthHeaders() : {}),
    };

    const res = await this.fetchImpl(`${this.baseUrl}${path}`, { headers });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`geotrack-client request failed (${res.status}): ${body}`);
    }

    return res.json() as Promise<T>;
  }

  /** Fetch the authenticated user's most recent login location. */
  async getLatestLocation(): Promise<LoginLocation> {
    return this.request<LoginLocation>("/latest-location/");
  }

  /** Fetch the authenticated user's full login history (most recent first). */
  async getLoginHistory(): Promise<{ results: LoginLocation[]; count: number }> {
    return this.request<{ results: LoginLocation[]; count: number }>("/login-history/");
  }
}

/**
 * Formats a LoginLocation into a human-readable string, e.g.
 * "Dhaka, Dhaka Division, Bangladesh"
 */
export function formatLocation(loc: Pick<LoginLocation, "city" | "division" | "country">): string {
  return [loc.city, loc.division, loc.country].filter(Boolean).join(", ") || "Unknown location";
}
