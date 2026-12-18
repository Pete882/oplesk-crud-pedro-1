import type { ApiRequest, ApiResponse } from "../lib/http.ts";
import { captureError, flushSentry } from "../lib/sentry.ts";

/**
 * Endpoint temporal para comprobar que los 500 llegan a Sentry.
 * Solo responde fuera de producción: en producción devuelve 404.
 */
export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (process.env.VERCEL_ENV === "production") {
    res.status(404).json({ error: "Not found" });
    return;
  }

  try {
    throw new Error("Sentry test error");
  } catch (error) {
    captureError(error, { route: "/api/sentry-test", method: req.method ?? "GET" });
    await flushSentry();
    res.status(200).json({ ok: true, message: "Error de prueba enviado a Sentry" });
  }
}
