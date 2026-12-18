/** Validación de entrada del CRUD de usuarios (sin tocar la base de datos). */

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string };

export type UsuarioInput = { correo: string; nombre: string };
export type UsuarioPatch = { correo?: string; nombre?: string };

export const MAX_CORREO = 254;
export const MAX_NOMBRE = 80;

const CORREO_RE = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

export function normalizarCorreo(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string") return { ok: false, error: "El correo es obligatorio" };

  const correo = raw.trim();
  if (correo.length === 0) return { ok: false, error: "El correo es obligatorio" };
  if (correo.length > MAX_CORREO) {
    return { ok: false, error: `El correo no puede superar ${MAX_CORREO} caracteres` };
  }
  if (!CORREO_RE.test(correo)) return { ok: false, error: "El correo no tiene un formato válido" };

  return { ok: true, value: correo };
}

export function normalizarNombre(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string") return { ok: false, error: "El nombre es obligatorio" };

  const nombre = raw.trim();
  if (nombre.length === 0) return { ok: false, error: "El nombre es obligatorio" };
  if (nombre.length > MAX_NOMBRE) {
    return { ok: false, error: `El nombre no puede superar ${MAX_NOMBRE} caracteres` };
  }

  return { ok: true, value: nombre };
}

function esObjeto(body: unknown): body is Record<string, unknown> {
  return typeof body === "object" && body !== null && !Array.isArray(body);
}

/** POST /api/users: exige correo y nombre. */
export function parseCrearUsuario(body: unknown): ValidationResult<UsuarioInput> {
  if (!esObjeto(body)) return { ok: false, error: "El cuerpo debe ser un objeto JSON" };

  const correo = normalizarCorreo(body.correo);
  if (!correo.ok) return correo;

  const nombre = normalizarNombre(body.nombre);
  if (!nombre.ok) return nombre;

  return { ok: true, value: { correo: correo.value, nombre: nombre.value } };
}

/** PATCH /api/users/:id: solo nombre y/o correo; el resto de campos se ignora. */
export function parseActualizarUsuario(body: unknown): ValidationResult<UsuarioPatch> {
  if (!esObjeto(body)) return { ok: false, error: "El cuerpo debe ser un objeto JSON" };

  const patch: UsuarioPatch = {};

  if (body.correo !== undefined) {
    const correo = normalizarCorreo(body.correo);
    if (!correo.ok) return correo;
    patch.correo = correo.value;
  }

  if (body.nombre !== undefined) {
    const nombre = normalizarNombre(body.nombre);
    if (!nombre.ok) return nombre;
    patch.nombre = nombre.value;
  }

  if (patch.correo === undefined && patch.nombre === undefined) {
    return { ok: false, error: "Solo se puede actualizar nombre y/o correo" };
  }

  return { ok: true, value: patch };
}
