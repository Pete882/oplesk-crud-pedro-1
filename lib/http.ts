import { captureError, flushSentry } from "./sentry.ts";

/** Forma mínima de la petición que usan los handlers (Vercel o servidor local). */
export type ApiRequest = {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
};

/** Forma mínima de la respuesta que usan los handlers. */
export type ApiResponse = {
  status(code: number): ApiResponse;
  json(payload: unknown): void;
  end(): void;
  setHeader(name: string, value: string): unknown;
};

export function sendJson(res: ApiResponse, status: number, payload: unknown): void {
  res.status(status).json(payload);
}

export function sendError(res: ApiResponse, status: number, error: string): void {
  res.status(status).json({ error });
}

/**
 * Convierte el cuerpo recibido en objeto JSON (Vercel ya lo suele traer parseado).
 * En Vercel, leer `req.body` con JSON inválido lanza: se traduce a `undefined`
 * para responder 400 en vez de 500.
 */
export function readBody(req: ApiRequest): unknown {
  try {
    const body = req.body;
    if (typeof body !== "string") return body;
    if (body.trim() === "") return {};
    try {
      return JSON.parse(body);
    } catch {
      return undefined;
    }
  } catch {
    return undefined;
  }
}

/**
 * Error inesperado: se reporta a Sentry con ruta y método (nunca con el cuerpo
 * ni con correos) y se responde 500 sin detalles internos.
 */
export async function sendInternalError(
  res: ApiResponse,
  error: unknown,
  route: string,
  method: string,
): Promise<void> {
  captureError(error, { route, method });
  await flushSentry();
  sendError(res, 500, "Error interno del servidor");
}

export function methodNotAllowed(res: ApiResponse, allow: string): void {
  res.setHeader("Allow", allow);
  sendError(res, 405, "Método no permitido");
}
