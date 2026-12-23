// @vitest-environment jsdom
import { act, createElement, StrictMode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GeotrackClient, type LoginLocation } from "../src/index.js";
import { useLoginLocation } from "../src/useLoginLocation.js";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root;
let last: ReturnType<typeof useLoginLocation>;
beforeEach(() => { root = createRoot(document.createElement("div")); });
afterEach(() => act(() => root.unmount()));

function Probe({ client }: { client: GeotrackClient }) {
  last = useLoginLocation(client);
  return null;
}
const render = (client: GeotrackClient, strict = false) =>
  act(async () => root.render(strict ? createElement(StrictMode, null, createElement(Probe, { client })) : createElement(Probe, { client })));
const clientFor = (reply: () => Response | Promise<Response>) => {
  const fetchImpl = vi.fn((_url: unknown, _init?: RequestInit) => Promise.resolve().then(reply));
  return { fetchImpl, client: new GeotrackClient({ baseUrl: "https://x.test", fetchImpl }) };
};
const at = (city: string) => () => Response.json({ city } as LoginLocation);

it("goes from loading to the location, also in Strict Mode", async () => {
  const { client } = clientFor(at("Dhaka"));
  await render(client, true);
  expect(last).toMatchObject({ loading: false, error: null, location: { city: "Dhaka" } });
});

it("clears an old error when the client changes", async () => {
  await render(clientFor(() => new Response("no", { status: 401 })).client);
  expect(last).toMatchObject({ loading: false, location: null, error: { status: 401 } });
  await render(clientFor(at("Sylhet")).client);
  expect(last).toMatchObject({ loading: false, error: null, location: { city: "Sylhet" } });
});

it("shows loading again and drops the old user's location while a new client loads", async () => {
  await render(clientFor(at("Dhaka")).client);
  await render(clientFor(() => new Promise<Response>(() => {})).client);
  expect(last).toMatchObject({ loading: true, location: null });
});

it("loads again with refetch", async () => {
  let city = "Dhaka";
  const { client, fetchImpl } = clientFor(() => at(city)());
  await render(client);
  city = "Khulna";
  await act(async () => last.refetch());
  expect(last.location?.city).toBe("Khulna");
  expect(fetchImpl).toHaveBeenCalledTimes(2);
});

it("cancels the request on unmount", async () => {
  const { client, fetchImpl } = clientFor(() => new Promise<Response>(() => {}));
  await render(client);
  await act(async () => root.unmount());
  expect(fetchImpl.mock.calls[0]![1]!.signal!.aborted).toBe(true);
  root = createRoot(document.createElement("div"));
});
