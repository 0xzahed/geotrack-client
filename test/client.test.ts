import { createServer, type RequestListener, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import { formatLocation, GeotrackClient, GeotrackError, type LoginLocation } from "../src/index.js";

const dhaka = { id: 1, city: "Dhaka", division: "Dhaka Division", country: "Bangladesh" } as LoginLocation;
let server: Server | undefined;
afterEach(async () => {
  vi.unstubAllGlobals();
  server?.closeAllConnections();
  await new Promise<void>((done) => (server ? server.close(() => done()) : done()));
  server = undefined;
});

async function serve(handler: RequestListener): Promise<string> {
  server = createServer(handler).listen(0, "127.0.0.1");
  await new Promise((r) => server!.once("listening", r));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/geotrack/`;
}
const json = (body: unknown, status = 200): RequestListener => (_req, res) => {
  res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));
};

describe("requests", () => {
  it("calls the global fetch without a receiver, as browsers require", async () => {
    // Browsers throw "Illegal invocation" when fetch is called as a method of another object.
    const strictFetch = vi.fn(function (this: unknown) {
      if (this !== undefined && this !== globalThis) throw new TypeError("Illegal invocation");
      return Promise.resolve(Response.json(dhaka));
    });
    vi.stubGlobal("fetch", strictFetch);
    expect(await new GeotrackClient({ baseUrl: "https://x.test" }).getLatestLocation()).toEqual(dhaka);
    expect(strictFetch).toHaveBeenCalledWith("https://x.test/latest-location/", expect.anything());
  });
  it("sends async auth headers and no Content-Type on a GET", async () => {
    let seen: Record<string, unknown> = {};
    const baseUrl = await serve((req, res) => { seen = { ...req.headers, url: req.url }; json(dhaka)(req, res); });
    await new GeotrackClient({ baseUrl, getAuthHeaders: async () => ({ Authorization: "Bearer t" }) }).getLatestLocation();
    expect(seen).toMatchObject({ url: "/api/geotrack/latest-location/", authorization: "Bearer t", accept: "application/json" });
    expect(seen["content-type"]).toBeUndefined();
  });
  it("passes credentials only when set", async () => {
    const fetchImpl = vi.fn(async (_url: unknown, _init?: RequestInit) => Response.json(dhaka));
    await new GeotrackClient({ baseUrl: "https://x.test", fetchImpl }).getLatestLocation();
    await new GeotrackClient({ baseUrl: "https://x.test", fetchImpl, credentials: "include" }).getLatestLocation();
    expect(fetchImpl.mock.calls[0]![1]).not.toHaveProperty("credentials");
    expect(fetchImpl.mock.calls[1]![1]).toMatchObject({ credentials: "include" });
  });
  it("throws a GeotrackError with the status and body", async () => {
    const baseUrl = await serve(json({ detail: "No login history yet." }, 404));
    const err = await new GeotrackClient({ baseUrl }).getLatestLocation().catch((e: unknown) => e);
    expect(err).toBeInstanceOf(GeotrackError);
    expect(err).toMatchObject({ status: 404, body: '{"detail":"No login history yet."}', message: expect.stringContaining("request failed (404)") });
  });
  it("times out when the server does not answer, and when the body stalls", async () => {
    const silent = await serve(() => {});
    await expect(new GeotrackClient({ baseUrl: silent, timeoutMs: 50 }).getLatestLocation()).rejects.toThrow("timed out after 50ms");
    server!.closeAllConnections();
    server!.close();
    const stalled = await serve((_req, res) => void res.writeHead(200).write("{"));
    await expect(new GeotrackClient({ baseUrl: stalled, timeoutMs: 50 }).getLatestLocation()).rejects.toThrow("timed out after 50ms");
  });
  it("can be cancelled, before and during the request", async () => {
    const client = new GeotrackClient({ baseUrl: await serve(() => {}) });
    await expect(client.getLatestLocation({ signal: AbortSignal.abort() })).rejects.toMatchObject({ name: "AbortError" });
    const ctrl = new AbortController();
    const pending = client.getLoginHistory({ signal: ctrl.signal });
    setTimeout(() => ctrl.abort(), 20);
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  });
});

describe("getLoginHistory", () => {
  it("accepts a backend without pagination", async () => {
    const client = new GeotrackClient({ baseUrl: await serve(json([dhaka])) });
    expect(await client.getLoginHistory()).toEqual({ results: [dhaka], count: 1, next: null, previous: null });
  });
  it("accepts a paginated backend and asks for a page", async () => {
    let url: string | undefined;
    const page = { count: 30, next: "https://x.test/?page=3", previous: "https://x.test/", results: [dhaka] };
    const client = new GeotrackClient({ baseUrl: await serve((req, res) => { url = req.url; json(page)(req, res); }) });
    expect(await client.getLoginHistory({ page: 2 })).toEqual(page);
    expect(url).toBe("/api/geotrack/login-history/?page=2");
  });
});

describe("formatLocation", () => {
  it("joins the parts that exist", () => {
    expect(formatLocation(dhaka)).toBe("Dhaka, Dhaka Division, Bangladesh");
    expect(formatLocation({ city: null, division: null, country: "Bangladesh" })).toBe("Bangladesh");
    expect(formatLocation({ city: null, division: null, country: null })).toBe("Unknown location");
  });
  it("accepts a location that is not loaded yet", () => {
    expect(formatLocation(null)).toBe("Unknown location");
    expect(formatLocation(undefined)).toBe("Unknown location");
    expect(formatLocation({ city: "Dhaka" })).toBe("Dhaka");
  });
});
