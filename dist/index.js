"use strict";
/**
 * geotrack-client
 * Lightweight client for consuming a Django `geotrack` backend from
 * Next.js / React apps. No browser permission prompts — reads
 * IP-derived location data already resolved by the Django backend.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.GeotrackClient = void 0;
exports.formatLocation = formatLocation;
class GeotrackClient {
    constructor(options) {
        var _a;
        this.baseUrl = options.baseUrl.replace(/\/$/, "");
        this.getAuthHeaders = options.getAuthHeaders;
        this.fetchImpl = (_a = options.fetchImpl) !== null && _a !== void 0 ? _a : fetch;
    }
    async request(path) {
        const headers = {
            "Content-Type": "application/json",
            ...(this.getAuthHeaders ? this.getAuthHeaders() : {}),
        };
        const res = await this.fetchImpl(`${this.baseUrl}${path}`, { headers });
        if (!res.ok) {
            const body = await res.text().catch(() => "");
            throw new Error(`geotrack-client request failed (${res.status}): ${body}`);
        }
        return res.json();
    }
    /** Fetch the authenticated user's most recent login location. */
    async getLatestLocation() {
        return this.request("/latest-location/");
    }
    /** Fetch the authenticated user's full login history (most recent first). */
    async getLoginHistory() {
        return this.request("/login-history/");
    }
}
exports.GeotrackClient = GeotrackClient;
/**
 * Formats a LoginLocation into a human-readable string, e.g.
 * "Dhaka, Dhaka Division, Bangladesh"
 */
function formatLocation(loc) {
    return [loc.city, loc.division, loc.country].filter(Boolean).join(", ") || "Unknown location";
}
