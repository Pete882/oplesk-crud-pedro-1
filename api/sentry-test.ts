import type { ApiRequest, ApiResponse } from "../lib/http.ts";
import { captureError, flushSentry } from "../lib/sentry.ts";

const TOKEN_HEADER = "x-sentry-test-token";

function cabecera(req: ApiRequest, nombre: string): string | undefined {
  const valor = req.headers?.[nombre];
  return Array.isArray(valor) ? valor[0] : valor;
}

/**
 * Disparador controlado para comprobar en producción que los errores llegan a Sentry.
 * Exige el header `x-sentry-test-token` con el valor de SENTRY_TEST_TOKEN; sin
 * token configurado o con un valor distinto responde 404 para no revelar la ruta.
 * No lee ni devuelve datos de la petición.
 */
export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  const esperado = process.env.SENTRY_TEST_TOKEN;
  const recibido = cabecera(req, TOKEN_HEADER);

  if (!esperado || !recibido || recibido !== esperado) {
    res.status(404).json({ error: "Not found" });
    return;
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
