import { beforeEach, describe, expect, it, vi } from "vitest";
import handler from "../../api/users/index.ts";
import { DuplicateEmailError, crearUsuario, listarUsuarios } from "../../lib/users.ts";
import { crearRespuesta } from "../helpers/mock-res.ts";

vi.mock("../../lib/users.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../lib/users.ts")>();
  return {
    ...actual,
    listarUsuarios: vi.fn(),
    crearUsuario: vi.fn(),
  };
});

const CORREO = ["ana", "autoelite.test"].join("@");

const USUARIO = {
  id: "3f2504e0-4f89-41d3-9a0c-0305e82c3301",
  correo: CORREO,
  nombre: "Ana Pérez",
  pais: "Guatemala",
  creado_en: "2026-12-18T10:00:00.000Z",
  deleted_at: null,
};

beforeEach(() => {
  vi.mocked(listarUsuarios).mockReset();
  vi.mocked(crearUsuario).mockReset();
});

describe("GET /api/users", () => {
  it("devuelve 200 con la lista de usuarios activos", async () => {
    vi.mocked(listarUsuarios).mockResolvedValue([USUARIO]);
    const { res, captura } = crearRespuesta();

    await handler({ method: "GET" }, res);

    expect(captura.status).toBe(200);
    expect(captura.body).toEqual({ data: [USUARIO] });
    expect(listarUsuarios).toHaveBeenCalledTimes(1);
  });

  it("devuelve 200 con lista vacía", async () => {
    vi.mocked(listarUsuarios).mockResolvedValue([]);
    const { res, captura } = crearRespuesta();

    await handler({ method: "GET" }, res);

    expect(captura.status).toBe(200);
    expect(captura.body).toEqual({ data: [] });
  });

  it("devuelve 500 sin filtrar el error interno", async () => {
    vi.mocked(listarUsuarios).mockRejectedValue(new Error("boom con detalles internos"));
    const { res, captura } = crearRespuesta();

    await handler({ method: "GET" }, res);

    expect(captura.status).toBe(500);
    expect(captura.body).toEqual({ error: "Error interno del servidor" });
    expect(JSON.stringify(captura.body)).not.toContain("boom");
  });
});

describe("POST /api/users", () => {
  it("devuelve 201 con el usuario creado y la cabecera Location", async () => {
    vi.mocked(crearUsuario).mockResolvedValue(USUARIO);
    const { res, captura } = crearRespuesta();

    await handler({ method: "POST", body: { correo: CORREO, nombre: "Ana Pérez" } }, res);

    expect(captura.status).toBe(201);
    expect(captura.body).toEqual({ data: USUARIO });
    expect(captura.headers.Location).toBe(`/api/users/${USUARIO.id}`);
    expect(crearUsuario).toHaveBeenCalledWith({ correo: CORREO, nombre: "Ana Pérez" });
  });

  it("acepta el país opcional y lo envía al crear", async () => {
    vi.mocked(crearUsuario).mockResolvedValue(USUARIO);
    const { res, captura } = crearRespuesta();

    await handler(
      { method: "POST", body: { correo: CORREO, nombre: "Ana Pérez", pais: " Guatemala " } },
      res,
    );

    expect(captura.status).toBe(201);
    expect(crearUsuario).toHaveBeenCalledWith({
      correo: CORREO,
      nombre: "Ana Pérez",
      pais: "Guatemala",
    });
  });

  it("devuelve 400 si el país supera 60 caracteres", async () => {
    const { res, captura } = crearRespuesta();

    await handler(
      { method: "POST", body: { correo: CORREO, nombre: "Ana", pais: "x".repeat(61) } },
      res,
    );

    expect(captura.status).toBe(400);
    expect((captura.body as { error: string }).error).toMatch(/país/);
    expect(crearUsuario).not.toHaveBeenCalled();
  });

  it("devuelve 400 si falta el nombre", async () => {
    const { res, captura } = crearRespuesta();

    await handler({ method: "POST", body: { correo: CORREO } }, res);

    expect(captura.status).toBe(400);
    expect(crearUsuario).not.toHaveBeenCalled();
  });

  it("devuelve 400 si el correo es inválido", async () => {
    const { res, captura } = crearRespuesta();

    await handler({ method: "POST", body: { correo: "malo", nombre: "Ana" } }, res);

    expect(captura.status).toBe(400);
    expect((captura.body as { error: string }).error).toMatch(/formato/);
  });

  it("devuelve 400 si el cuerpo no es JSON válido", async () => {
    const { res, captura } = crearRespuesta();

    await handler({ method: "POST", body: "{no-json" }, res);

    expect(captura.status).toBe(400);
    expect(crearUsuario).not.toHaveBeenCalled();
  });

  it("devuelve 400 si el parseo del cuerpo falla en Vercel", async () => {
    const req = {
      method: "POST",
      get body(): unknown {
        throw new Error("Invalid JSON");
      },
    };
    const { res, captura } = crearRespuesta();

    await handler(req, res);

    expect(captura.status).toBe(400);
    expect(crearUsuario).not.toHaveBeenCalled();
  });

  it("devuelve 409 si el correo ya existe", async () => {
    vi.mocked(crearUsuario).mockRejectedValue(new DuplicateEmailError());
    const { res, captura } = crearRespuesta();

    await handler({ method: "POST", body: { correo: CORREO, nombre: "Ana" } }, res);

    expect(captura.status).toBe(409);
    expect(captura.body).toEqual({ error: "El correo ya está registrado" });
  });

  it("devuelve 500 si falla la base de datos", async () => {
    vi.mocked(crearUsuario).mockRejectedValue(new Error("conexión caída"));
    const { res, captura } = crearRespuesta();

    await handler({ method: "POST", body: { correo: CORREO, nombre: "Ana" } }, res);

    expect(captura.status).toBe(500);
    expect(JSON.stringify(captura.body)).not.toContain("conexión");
  });
});

describe("métodos no soportados", () => {
  it("devuelve 405 con Allow para PUT", async () => {
    const { res, captura } = crearRespuesta();

    await handler({ method: "PUT" }, res);

    expect(captura.status).toBe(405);
    expect(captura.headers.Allow).toBe("GET, POST");
  });
});
