import {
  methodNotAllowed,
  readBody,
  sendError,
  sendInternalError,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from "../../lib/http.ts";
import {
  DuplicateEmailError,
  actualizarUsuario,
  eliminarUsuario,
  obtenerUsuario,
} from "../../lib/users.ts";
import { isUuid, parseActualizarUsuario } from "../../lib/validation.ts";

const RUTA = "/api/users/[id]";

function leerId(req: ApiRequest): string {
  const raw = req.query?.id;
  const id = Array.isArray(raw) ? raw[0] : raw;
  return typeof id === "string" ? id : "";
}

/**
 * GET    /api/users/:id -> usuario activo (200/404)
 * PATCH  /api/users/:id -> actualiza nombre, correo y/o país (200/400/404/409)
 * DELETE /api/users/:id -> soft delete: fija deleted_at = now() (204/404)
 */
export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  const method = req.method ?? "GET";
  const id = leerId(req);

  try {
    if (!isUuid(id)) {
      sendError(res, 400, "El id debe ser un UUID válido");
      return;
    }

    if (method === "GET") {
      const usuario = await obtenerUsuario(id);
      if (!usuario) {
        sendError(res, 404, "Usuario no encontrado");
        return;
      }
      sendJson(res, 200, { data: usuario });
      return;
    }

    if (method === "PATCH") {
      const body = readBody(req);
      if (body === undefined) {
        sendError(res, 400, "JSON inválido");
        return;
      }

      const parsed = parseActualizarUsuario(body);
      if (!parsed.ok) {
        sendError(res, 400, parsed.error);
        return;
      }

      try {
        const usuario = await actualizarUsuario(id, parsed.value);
        if (!usuario) {
          sendError(res, 404, "Usuario no encontrado");
          return;
        }
        sendJson(res, 200, { data: usuario });
      } catch (error) {
        if (error instanceof DuplicateEmailError) {
          sendError(res, 409, error.message);
          return;
        }
        throw error;
      }
      return;
    }

    if (method === "DELETE") {
      const eliminado = await eliminarUsuario(id);
      if (!eliminado) {
        sendError(res, 404, "Usuario no encontrado");
        return;
      }
      res.status(204).end();
      return;
    }

    methodNotAllowed(res, "GET, PATCH, DELETE");
  } catch (error) {
    await sendInternalError(res, error, RUTA, method);
  }
}
