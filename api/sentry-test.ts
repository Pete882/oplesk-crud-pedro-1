import type { ApiRequest, ApiResponse } from "../lib/http.ts";
import { captureError, flushSentry } from "../lib/sentry.ts";

/**
 * Disparador para comprobar en producción que los errores llegan a Sentry.
 * Envía siempre un error sintético (sin datos de la petición) y responde 200
 * para poder verificarlo con un GET normal. Sin SENTRY_DSN responde 503.
 */
export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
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
