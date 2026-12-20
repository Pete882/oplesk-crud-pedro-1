import {
  methodNotAllowed,
  readBody,
  sendError,
  sendInternalError,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from "../../lib/http.ts";
import { DuplicateEmailError, crearUsuario, listarUsuarios } from "../../lib/users.ts";
import { parseCrearUsuario } from "../../lib/validation.ts";

const RUTA = "/api/users";

/**
 * GET  /api/users -> lista usuarios activos (deleted_at is null)
 * POST /api/users -> crea un usuario (201) y valida correo, nombre y país (opcional)
 */
export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  const method = req.method ?? "GET";

  try {
    if (method === "GET") {
      const usuarios = await listarUsuarios();
      sendJson(res, 200, { data: usuarios });
      return;
    }

    if (method === "POST") {
      const body = readBody(req);
      if (body === undefined) {
        sendError(res, 400, "JSON inválido");
        return;
      }

      const parsed = parseCrearUsuario(body);
      if (!parsed.ok) {
        sendError(res, 400, parsed.error);
        return;
      }

      try {
        const usuario = await crearUsuario(parsed.value);
        res.setHeader("Location", `${RUTA}/${usuario.id}`);
        sendJson(res, 201, { data: usuario });
      } catch (error) {
        if (error instanceof DuplicateEmailError) {
          sendError(res, 409, error.message);
          return;
        }
        throw error;
      }
      return;
    }

    methodNotAllowed(res, "GET, POST");
  } catch (error) {
    await sendInternalError(res, error, RUTA, method);
  }
}
