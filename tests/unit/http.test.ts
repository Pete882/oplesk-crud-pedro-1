import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sendInternalError } from "../../lib/http.ts";
import { captureError, flushSentry } from "../../lib/sentry.ts";
import { crearRespuesta } from "../helpers/mock-res.ts";

vi.mock("../../lib/sentry.ts", () => ({
  captureError: vi.fn(),
  flushSentry: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(captureError).mockReset();
  vi.mocked(flushSentry).mockReset();
  vi.mocked(flushSentry).mockResolvedValue(undefined);
});

afterEach(() => {
  vi.mocked(flushSentry).mockReset();
});

describe("sendInternalError", () => {
  it("reporta el 500 y espera el flush antes de responder", async () => {
    let liberar: () => void = () => {};
    vi.mocked(flushSentry).mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          liberar = resolve;
        }),
    );
    const { res, captura } = crearRespuesta();

    const pendiente = sendInternalError(res, new Error("boom"), "/api/users", "GET");
    await Promise.resolve();

    expect(captura.terminado).toBe(false);

    liberar();
    await pendiente;

    expect(captureError).toHaveBeenCalledTimes(1);
    expect(captura.status).toBe(500);
    expect(captura.body).toEqual({ error: "Error interno del servidor" });
  });
});
