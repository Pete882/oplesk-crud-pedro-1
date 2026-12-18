import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ = join(import.meta.dirname, "..", "..");

function archivosTs(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entrada) => {
    const ruta = join(dir, entrada.name);
    if (entrada.isDirectory()) return archivosTs(ruta);
    return entrada.name.endsWith(".ts") ? [ruta] : [];
  });
}

const FUENTES_SERVIDOR = [...archivosTs(join(RAIZ, "api")), ...archivosTs(join(RAIZ, "lib"))];

function leer(ruta: string): string {
  return readFileSync(ruta, "utf8");
}

describe("soft delete", () => {
  it("ningún archivo del servidor borra filas de usuarios", () => {
    for (const ruta of FUENTES_SERVIDOR) {
      const codigo = leer(ruta);
      expect(codigo, `${ruta} usa .delete(`).not.toMatch(/\.delete\s*\(/);
      expect(codigo, `${ruta} usa DELETE FROM`).not.toMatch(/delete\s+from/i);
    }
  });

  it("el delete marca deleted_at y solo afecta a usuarios activos", () => {
    const codigo = leer(join(RAIZ, "lib", "users.ts"));
    expect(codigo).toContain("deleted_at: new Date().toISOString()");
    expect(codigo).toContain('.is("deleted_at", null)');
  });

  it("todas las lecturas filtran deleted_at is null", () => {
    const codigo = leer(join(RAIZ, "lib", "users.ts"));
    const filtros = codigo.match(/\.is\("deleted_at", null\)/g) ?? [];
    expect(filtros.length).toBeGreaterThanOrEqual(4);
  });
});

describe("higiene del repositorio", () => {
  it("ignora .env*, .vercel y supabase/.temp/", () => {
    const gitignore = leer(join(RAIZ, ".gitignore"));
    expect(gitignore).toMatch(/^\.env\*$/m);
    expect(gitignore).toMatch(/^\.vercel\/?$/m);
    expect(gitignore).toMatch(/^supabase\/\.temp\/?$/m);
  });

  it("el frontend no contiene claves de Supabase", () => {
    const html = leer(join(RAIZ, "public", "index.html"));
    expect(html).not.toMatch(/SUPABASE_SECRET_KEY|SUPABASE_SERVICE_ROLE|sb_secret_/);
    expect(html).not.toMatch(/eyJhbGciOi/);
  });
});
