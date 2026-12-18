import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as Sentry from "@sentry/node";
import { captureError, flushSentry } from "../../lib/sentry.ts";

vi.mock("@sentry/node", () => ({
  init: vi.fn(),
  captureException: vi.fn(),
  flush: vi.fn(),
}));

const DSN = "https://dsn-de-prueba.test/1";

beforeEach(() => {
  process.env.SENTRY_DSN = DSN;
  vi.mocked(Sentry.init).mockClear();
  vi.mocked(Sentry.captureException).mockClear();
  vi.mocked(Sentry.flush).mockClear();
});

afterEach(() => {
  delete process.env.SENTRY_DSN;
});

describe("Sentry en tests", () => {
  it("no inicializa ni envía eventos aunque haya SENTRY_DSN", async () => {
    captureError(new Error("fallo simulado"), { route: "/api/users", method: "GET" });
    await flushSentry(2000);

    expect(Sentry.init).not.toHaveBeenCalled();
    expect(Sentry.captureException).not.toHaveBeenCalled();
    expect(Sentry.flush).not.toHaveBeenCalled();
  });
});
