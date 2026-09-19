"use strict";
/**
 * Optional React hook — only used if you import from "geotrack-client/react".
 * Requires react as a peer dependency.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.useLoginLocation = useLoginLocation;
const react_1 = require("react");
function useLoginLocation(client) {
    const [location, setLocation] = (0, react_1.useState)(null);
    const [loading, setLoading] = (0, react_1.useState)(true);
    const [error, setError] = (0, react_1.useState)(null);
    (0, react_1.useEffect)(() => {
        let cancelled = false;
        client
            .getLatestLocation()
            .then((loc) => {
            if (!cancelled)
                setLocation(loc);
        })
            .catch((err) => {
            if (!cancelled)
                setError(err instanceof Error ? err : new Error(String(err)));
        })
            .finally(() => {
            if (!cancelled)
                setLoading(false);
        });
        return () => {
            cancelled = true;
        };
    }, [client]);
    return { location, loading, error };
}
