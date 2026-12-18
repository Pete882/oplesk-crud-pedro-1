import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import handler from "../../api/sentry-test.ts";
import { captureError, flushSentry } from "../../lib/sentry.ts";
import { crearRespuesta } from "../helpers/mock-res.ts";

vi.mock("../../lib/sentry.ts", () => ({
  captureError: vi.fn(),
  flushSentry: vi.fn(),
}));

const DSN = "https://dsn-de-prueba.test/1";

beforeEach(() => {
  process.env.SENTRY_DSN = DSN;
  vi.mocked(captureError).mockReset();
  vi.mocked(flushSentry).mockReset();
  vi.mocked(flushSentry).mockResolvedValue(undefined);
});

afterEach(() => {
  delete process.env.SENTRY_DSN;
  delete process.env.SENTRY_TEST_TOKEN;
});

describe("/api/sentry-test", () => {
  it("responde 200 y envía el error con un GET normal", async () => {
    const { res, captura } = crearRespuesta();

    await handler({ method: "GET" }, res);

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
  });

  it("responde 200 aunque SENTRY_TEST_TOKEN esté definido", async () => {
    process.env.SENTRY_TEST_TOKEN = "token-configurado";
    const { res, captura } = crearRespuesta();

    await handler({ method: "GET" }, res);

    expect(captura.status).toBe(200);
    expect(captureError).toHaveBeenCalledTimes(1);
  });

  it("responde 503 si falta el DSN", async () => {
    delete process.env.SENTRY_DSN;
    const { res, captura } = crearRespuesta();

    await handler({ method: "GET" }, res);

    expect(captura.status).toBe(503);
    expect(captureError).not.toHaveBeenCalled();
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

    const pendiente = handler({ method: "GET" }, res);
    await Promise.resolve();

    expect(captura.terminado).toBe(false);

    liberar();
    await pendiente;

    expect(captura.status).toBe(200);
  });
});
