import { describe, expect, it } from "vitest";
import {
  isUuid,
  normalizarCorreo,
  normalizarNombre,
  normalizarPais,
  parseActualizarUsuario,
  parseCrearUsuario,
} from "../../lib/validation.ts";

const CORREO = ["ana", "autoelite.test"].join("@");

describe("isUuid", () => {
  it("acepta un UUID válido", () => {
    expect(isUuid("3f2504e0-4f89-41d3-9a0c-0305e82c3301")).toBe(true);
  });

  it("rechaza cadenas que no son UUID", () => {
    expect(isUuid("123")).toBe(false);
    expect(isUuid("")).toBe(false);
    expect(isUuid(null)).toBe(false);
    expect(isUuid(42)).toBe(false);
  });
});

describe("normalizarCorreo", () => {
  it("recorta espacios y devuelve el correo", () => {
    expect(normalizarCorreo("  usuario@dominio.test  ")).toEqual({
      ok: true,
      value: "usuario@dominio.test",
    });
  });

  it("rechaza correo vacío, con formato inválido o demasiado largo", () => {
    expect(normalizarCorreo("").ok).toBe(false);
    expect(normalizarCorreo("   ").ok).toBe(false);
    expect(normalizarCorreo("sin-arroba").ok).toBe(false);
    expect(normalizarCorreo("a@b").ok).toBe(false);
    expect(normalizarCorreo(`${"a".repeat(250)}@dominio.test`).ok).toBe(false);
    expect(normalizarCorreo(undefined).ok).toBe(false);
  });
});

describe("normalizarNombre", () => {
  it("recorta espacios", () => {
    expect(normalizarNombre("  Ana Pérez  ")).toEqual({ ok: true, value: "Ana Pérez" });
  });

  it("rechaza vacío, no string o más de 80 caracteres", () => {
    expect(normalizarNombre("").ok).toBe(false);
    expect(normalizarNombre("   ").ok).toBe(false);
    expect(normalizarNombre(10).ok).toBe(false);
    expect(normalizarNombre("x".repeat(81)).ok).toBe(false);
  });
});

describe("normalizarPais", () => {
  it("recorta espacios y devuelve el país", () => {
    expect(normalizarPais("  Guatemala  ")).toEqual({ ok: true, value: "Guatemala" });
  });

  it("trata vacío, null y undefined como sin país", () => {
    expect(normalizarPais("")).toEqual({ ok: true, value: null });
    expect(normalizarPais("   ")).toEqual({ ok: true, value: null });
    expect(normalizarPais(null)).toEqual({ ok: true, value: null });
    expect(normalizarPais(undefined)).toEqual({ ok: true, value: null });
  });

  it("rechaza valores que no son texto o superan 60 caracteres", () => {
    expect(normalizarPais(10).ok).toBe(false);
    expect(normalizarPais("x".repeat(61)).ok).toBe(false);
  });
});

describe("parseCrearUsuario", () => {
  it("acepta un cuerpo válido y recorta los valores", () => {
    const parsed = parseCrearUsuario({ correo: " test@dominio.test ", nombre: " Test " });
    expect(parsed).toEqual({
      ok: true,
      value: { correo: "test@dominio.test", nombre: "Test" },
    });
  });

  it("incluye el país cuando llega informado", () => {
    const parsed = parseCrearUsuario({
      correo: CORREO,
      nombre: "Test",
      pais: " Guatemala ",
    });
    expect(parsed).toEqual({
      ok: true,
      value: { correo: CORREO, nombre: "Test", pais: "Guatemala" },
    });
  });

  it("omite el país cuando llega vacío", () => {
    const parsed = parseCrearUsuario({ correo: CORREO, nombre: "Test", pais: "  " });
    expect(parsed).toEqual({ ok: true, value: { correo: CORREO, nombre: "Test" } });
  });

  it("rechaza cuerpos que no son objetos", () => {
    expect(parseCrearUsuario(null).ok).toBe(false);
    expect(parseCrearUsuario("texto").ok).toBe(false);
    expect(parseCrearUsuario([]).ok).toBe(false);
  });

  it("exige correo y nombre", () => {
    expect(parseCrearUsuario({ nombre: "Ana" }).ok).toBe(false);
    expect(parseCrearUsuario({ correo: "ana@dominio.test" }).ok).toBe(false);
  });

  it("propaga el error del correo inválido", () => {
    const parsed = parseCrearUsuario({ correo: "malo", nombre: "Ana" });
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.error).toMatch(/formato/);
  });
});

describe("parseActualizarUsuario", () => {
  it("acepta solo nombre", () => {
    expect(parseActualizarUsuario({ nombre: " Nuevo " })).toEqual({
      ok: true,
      value: { nombre: "Nuevo" },
    });
  });

  it("acepta solo correo", () => {
    expect(parseActualizarUsuario({ correo: "nuevo@dominio.test" })).toEqual({
      ok: true,
      value: { correo: "nuevo@dominio.test" },
    });
  });

  it("acepta solo país y lo recorta", () => {
    expect(parseActualizarUsuario({ pais: " Costa Rica " })).toEqual({
      ok: true,
      value: { pais: "Costa Rica" },
    });
  });

  it("acepta pais null para limpiarlo", () => {
    expect(parseActualizarUsuario({ pais: null })).toEqual({ ok: true, value: { pais: null } });
  });

  it("ignora campos no permitidos y falla si no queda nada útil", () => {
    const parsed = parseActualizarUsuario({ id: "otro", creado_en: "ayer" });
    expect(parsed.ok).toBe(false);
  });

  it("rechaza valores inválidos", () => {
    expect(parseActualizarUsuario({ nombre: "" }).ok).toBe(false);
    expect(parseActualizarUsuario({ correo: "malo" }).ok).toBe(false);
  });
});
