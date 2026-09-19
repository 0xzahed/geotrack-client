/**
 * Optional React hook — only used if you import from "geotrack-client/react".
 * Requires react as a peer dependency.
 */
import { GeotrackClient, LoginLocation } from "./index.js";
export declare function useLoginLocation(client: GeotrackClient): {
    location: LoginLocation | null;
    loading: boolean;
    error: Error | null;
};
