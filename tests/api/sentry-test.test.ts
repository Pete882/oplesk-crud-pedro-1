import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import handler from "../../api/sentry-test.ts";
import { captureError, flushSentry } from "../../lib/sentry.ts";
import { crearRespuesta } from "../helpers/mock-res.ts";

vi.mock("../../lib/sentry.ts", () => ({
  captureError: vi.fn(),
  flushSentry: vi.fn(),
}));

const TOKEN = "token-de-prueba";
const DSN = "https://dsn-de-prueba.test/1";

function peticion(headers: Record<string, string> = {}) {
  return { method: "GET", headers };
}

beforeEach(() => {
  process.env.SENTRY_TEST_TOKEN = TOKEN;
  process.env.SENTRY_DSN = DSN;
  vi.mocked(captureError).mockReset();
  vi.mocked(flushSentry).mockReset();
  vi.mocked(flushSentry).mockResolvedValue(undefined);
});

afterEach(() => {
  delete process.env.SENTRY_TEST_TOKEN;
  delete process.env.SENTRY_DSN;
});

describe("/api/sentry-test", () => {
  it("responde 200 y envía el error si no hay SENTRY_TEST_TOKEN (abierto)", async () => {
    delete process.env.SENTRY_TEST_TOKEN;
    const { res, captura } = crearRespuesta();

    await handler(peticion(), res);

    expect(captura.status).toBe(200);
    expect(captureError).toHaveBeenCalledTimes(1);
    expect(flushSentry).toHaveBeenCalledWith(2000);
  });

  it("responde 404 si hay token configurado y falta el header", async () => {
    const { res, captura } = crearRespuesta();

    await handler(peticion(), res);

    expect(captura.status).toBe(404);
    expect(captureError).not.toHaveBeenCalled();
  });

  it("responde 404 si el token no coincide", async () => {
    const { res, captura } = crearRespuesta();

    await handler(peticion({ "x-sentry-test-token": "otro-token" }), res);

    expect(captura.status).toBe(404);
    expect(captureError).not.toHaveBeenCalled();
  });

  it("responde 503 si falta el DSN", async () => {
    delete process.env.SENTRY_DSN;
    const { res, captura } = crearRespuesta();

    await handler(peticion({ "x-sentry-test-token": TOKEN }), res);

    expect(captura.status).toBe(503);
    expect(captureError).not.toHaveBeenCalled();
  });

  it("reporta el error y responde 200 con el token correcto", async () => {
    const { res, captura } = crearRespuesta();

    await handler(peticion({ "x-sentry-test-token": TOKEN }), res);

    expect(captura.status).toBe(200);
    expect(captura.body).toEqual({
      ok: true,
      message: "Error de prueba enviado a Sentry",
    });
    expect(captureError).toHaveBeenCalledTimes(1);
    expect(captureError).toHaveBeenCalledWith(expect.any(Error), {
      route: "/api/sentry-test",
      method: "GET",
    });
    expect(flushSentry).toHaveBeenCalledWith(2000);
    expect(JSON.stringify(captura.body)).not.toContain(TOKEN);
  });

  it("espera el flush antes de responder", async () => {
    let liberar: () => void = () => {};
    vi.mocked(flushSentry).mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          liberar = resolve;
        }),
    );
    const { res, captura } = crearRespuesta();

    const pendiente = handler(peticion({ "x-sentry-test-token": TOKEN }), res);
    await Promise.resolve();

    expect(captura.terminado).toBe(false);

    liberar();
    await pendiente;

    expect(captura.status).toBe(200);
  });
});
