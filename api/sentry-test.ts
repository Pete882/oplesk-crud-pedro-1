import type { ApiRequest, ApiResponse } from "../lib/http.ts";
import { captureError, flushSentry } from "../lib/sentry.ts";

const TOKEN_HEADER = "x-sentry-test-token";

function cabecera(req: ApiRequest, nombre: string): string | undefined {
  const valor = req.headers?.[nombre];
  return Array.isArray(valor) ? valor[0] : valor;
}

/**
 * Disparador para comprobar en producción que los errores llegan a Sentry.
 * Si SENTRY_TEST_TOKEN está definido, exige el header `x-sentry-test-token`;
 * si no, queda abierto para poder verificar con un GET normal (solo envía un
 * error sintético, sin datos de la petición).
 */
export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  const esperado = process.env.SENTRY_TEST_TOKEN;

  if (esperado) {
    const recibido = cabecera(req, TOKEN_HEADER);
    if (!recibido || recibido !== esperado) {
      res.status(404).json({ error: "Not found" });
      return;
    }
  }

  if (!process.env.SENTRY_DSN) {
    res.status(503).json({ error: "Sentry no está configurado" });
    return;
  }

  try {
    throw new Error("Sentry test error");
  } catch (error) {
    captureError(error, { route: "/api/sentry-test", method: req.method ?? "GET" });
    await flushSentry(2000);
    res.status(200).json({ ok: true, message: "Error de prueba enviado a Sentry" });
  }
}
