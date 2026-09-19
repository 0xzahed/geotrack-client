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
export declare class GeotrackClient {
    private baseUrl;
    private getAuthHeaders?;
    private fetchImpl;
    constructor(options: GeotrackClientOptions);
    private request;
    /** Fetch the authenticated user's most recent login location. */
    getLatestLocation(): Promise<LoginLocation>;
    /** Fetch the authenticated user's full login history (most recent first). */
    getLoginHistory(): Promise<{
        results: LoginLocation[];
        count: number;
    }>;
}
/**
 * Formats a LoginLocation into a human-readable string, e.g.
 * "Dhaka, Dhaka Division, Bangladesh"
 */
export declare function formatLocation(loc: Pick<LoginLocation, "city" | "division" | "country">): string;
