import { beforeEach, describe, expect, it, vi } from "vitest";
import handler from "../../api/users/[id].ts";
import {
  DuplicateEmailError,
  actualizarUsuario,
  eliminarUsuario,
  obtenerUsuario,
} from "../../lib/users.ts";
import { crearRespuesta } from "../helpers/mock-res.ts";

vi.mock("../../lib/users.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../lib/users.ts")>();
  return {
    ...actual,
    obtenerUsuario: vi.fn(),
    actualizarUsuario: vi.fn(),
    eliminarUsuario: vi.fn(),
  };
});

const ID = "3f2504e0-4f89-41d3-9a0c-0305e82c3301";
const ID_INVALIDO = "no-es-uuid";
const CORREO = ["ana", "autoelite.test"].join("@");

const USUARIO = {
  id: ID,
  correo: CORREO,
  nombre: "Ana Pérez",
  pais: "Guatemala",
  creado_en: "2026-12-18T10:00:00.000Z",
  deleted_at: null,
};

beforeEach(() => {
  vi.mocked(obtenerUsuario).mockReset();
  vi.mocked(actualizarUsuario).mockReset();
  vi.mocked(eliminarUsuario).mockReset();
});

describe("GET /api/users/:id", () => {
  it("devuelve 200 con el usuario activo", async () => {
    vi.mocked(obtenerUsuario).mockResolvedValue(USUARIO);
    const { res, captura } = crearRespuesta();

    await handler({ method: "GET", query: { id: ID } }, res);

    expect(captura.status).toBe(200);
    expect(captura.body).toEqual({ data: USUARIO });
  });

  it("devuelve 400 sin consultar la base si el id no es UUID", async () => {
    const { res, captura } = crearRespuesta();

    await handler({ method: "GET", query: { id: ID_INVALIDO } }, res);

    expect(captura.status).toBe(400);
    expect(obtenerUsuario).not.toHaveBeenCalled();
  });

  it("devuelve 404 si el usuario no existe o está eliminado", async () => {
    vi.mocked(obtenerUsuario).mockResolvedValue(null);
    const { res, captura } = crearRespuesta();

    await handler({ method: "GET", query: { id: ID } }, res);

    expect(captura.status).toBe(404);
    expect(captura.body).toEqual({ error: "Usuario no encontrado" });
  });

  it("devuelve 500 si falla la base de datos", async () => {
    vi.mocked(obtenerUsuario).mockRejectedValue(new Error("detalle interno"));
    const { res, captura } = crearRespuesta();

    await handler({ method: "GET", query: { id: ID } }, res);

    expect(captura.status).toBe(500);
    expect(JSON.stringify(captura.body)).not.toContain("detalle interno");
  });
});

describe("PATCH /api/users/:id", () => {
  it("devuelve 200 con el usuario actualizado", async () => {
    vi.mocked(actualizarUsuario).mockResolvedValue({ ...USUARIO, nombre: "Ana Gómez" });
    const { res, captura } = crearRespuesta();

    await handler({ method: "PATCH", query: { id: ID }, body: { nombre: "Ana Gómez" } }, res);

    expect(captura.status).toBe(200);
    expect(captura.body).toEqual({ data: { ...USUARIO, nombre: "Ana Gómez" } });
    expect(actualizarUsuario).toHaveBeenCalledWith(ID, { nombre: "Ana Gómez" });
  });

  it("devuelve 200 al actualizar solo el país", async () => {
    vi.mocked(actualizarUsuario).mockResolvedValue({ ...USUARIO, pais: "México" });
    const { res, captura } = crearRespuesta();

    await handler({ method: "PATCH", query: { id: ID }, body: { pais: " México " } }, res);

    expect(captura.status).toBe(200);
    expect(actualizarUsuario).toHaveBeenCalledWith(ID, { pais: "México" });
  });

  it("permite limpiar el país con null", async () => {
    vi.mocked(actualizarUsuario).mockResolvedValue({ ...USUARIO, pais: null });
    const { res, captura } = crearRespuesta();

    await handler({ method: "PATCH", query: { id: ID }, body: { pais: null } }, res);

    expect(captura.status).toBe(200);
    expect(actualizarUsuario).toHaveBeenCalledWith(ID, { pais: null });
  });

  it("devuelve 400 si no hay campos válidos", async () => {
    const { res, captura } = crearRespuesta();

    await handler({ method: "PATCH", query: { id: ID }, body: { otro: "campo" } }, res);

    expect(captura.status).toBe(400);
    expect(actualizarUsuario).not.toHaveBeenCalled();
  });

  it("devuelve 400 si el id no es UUID", async () => {
    const { res, captura } = crearRespuesta();

    await handler({ method: "PATCH", query: { id: ID_INVALIDO }, body: { nombre: "X" } }, res);

    expect(captura.status).toBe(400);
    expect(actualizarUsuario).not.toHaveBeenCalled();
  });

  it("devuelve 400 si el parseo del cuerpo falla en Vercel", async () => {
    const req = {
      method: "PATCH",
      query: { id: ID },
      get body(): unknown {
        throw new Error("Invalid JSON");
      },
    };
    const { res, captura } = crearRespuesta();

    await handler(req, res);

    expect(captura.status).toBe(400);
    expect(actualizarUsuario).not.toHaveBeenCalled();
  });

  it("devuelve 404 si el usuario no existe", async () => {
    vi.mocked(actualizarUsuario).mockResolvedValue(null);
    const { res, captura } = crearRespuesta();

    await handler({ method: "PATCH", query: { id: ID }, body: { nombre: "Ana" } }, res);

    expect(captura.status).toBe(404);
  });

  it("devuelve 409 si el correo ya está registrado", async () => {
    vi.mocked(actualizarUsuario).mockRejectedValue(new DuplicateEmailError());
    const { res, captura } = crearRespuesta();

    await handler({ method: "PATCH", query: { id: ID }, body: { correo: CORREO } }, res);

    expect(captura.status).toBe(409);
    expect(captura.body).toEqual({ error: "El correo ya está registrado" });
  });
});

describe("DELETE /api/users/:id", () => {
  it("devuelve 204 sin cuerpo tras el soft delete", async () => {
    vi.mocked(eliminarUsuario).mockResolvedValue(true);
    const { res, captura } = crearRespuesta();

    await handler({ method: "DELETE", query: { id: ID } }, res);

    expect(captura.status).toBe(204);
    expect(captura.body).toBeUndefined();
    expect(eliminarUsuario).toHaveBeenCalledWith(ID);
  });

  it("devuelve 404 si el usuario ya estaba eliminado", async () => {
    vi.mocked(eliminarUsuario).mockResolvedValue(false);
    const { res, captura } = crearRespuesta();

    await handler({ method: "DELETE", query: { id: ID } }, res);

    expect(captura.status).toBe(404);
  });

  it("devuelve 400 si el id no es UUID", async () => {
    const { res, captura } = crearRespuesta();

    await handler({ method: "DELETE", query: { id: ID_INVALIDO } }, res);

    expect(captura.status).toBe(400);
    expect(eliminarUsuario).not.toHaveBeenCalled();
  });
});

describe("métodos no soportados", () => {
  it("devuelve 405 con Allow para POST", async () => {
    const { res, captura } = crearRespuesta();

    await handler({ method: "POST", query: { id: ID } }, res);

    expect(captura.status).toBe(405);
    expect(captura.headers.Allow).toBe("GET, PATCH, DELETE");
  });
});
