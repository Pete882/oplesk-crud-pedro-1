/**
 * Servidor local equivalente a `vercel dev` para este repo.
 * Monta los handlers reales de /api y sirve public/ en http://localhost:3000.
 *
 * Uso: npm run dev  (carga SUPABASE_URL y SUPABASE_SECRET_KEY desde .env.local)
 */
import { readFile } from "node:fs/promises";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { extname, resolve, sep } from "node:path";
import usersIndex from "../api/users/index.ts";
import usersById from "../api/users/[id].ts";
import sentryTest from "../api/sentry-test.ts";
import type { ApiResponse } from "../lib/http.ts";

const PORT = Number(process.env.PORT ?? 3000);
const PUBLIC_DIR = resolve(import.meta.dirname, "..", "public");

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
};

function adaptar(res: ServerResponse): ApiResponse {
  const api: ApiResponse = {
    status(code) {
      res.statusCode = code;
      return api;
    },
    json(payload) {
      if (!res.hasHeader("Content-Type")) {
        res.setHeader("Content-Type", "application/json; charset=utf-8");
      }
      res.end(JSON.stringify(payload));
    },
    end() {
      res.end();
    },
    setHeader(name, value) {
      res.setHeader(name, value);
      return api;
    },
  };
  return api;
}

async function leerCuerpo(req: IncomingMessage): Promise<unknown> {
  const partes: Buffer[] = [];
  for await (const parte of req) {
    partes.push(Buffer.isBuffer(parte) ? parte : Buffer.from(parte));
  }
  if (partes.length === 0) return {};

  const texto = Buffer.concat(partes).toString("utf8");
  if (texto.trim() === "") return {};

  try {
    return JSON.parse(texto);
  } catch {
    return undefined;
  }
}

async function servirEstatico(pathname: string, res: ServerResponse): Promise<boolean> {
  const relativo = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const archivo = resolve(PUBLIC_DIR, relativo);
  if (archivo !== PUBLIC_DIR && !archivo.startsWith(PUBLIC_DIR + sep)) return false;

  try {
    const contenido = await readFile(archivo);
    res.statusCode = 200;
    res.setHeader("Content-Type", MIME[extname(archivo).toLowerCase()] ?? "application/octet-stream");
    res.end(contenido);
    return true;
  } catch {
    return false;
  }
}

const servidor = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://localhost:${PORT}`);
  const pathname = decodeURIComponent(url.pathname);

  try {
    if (pathname === "/api/sentry-test") {
      await sentryTest(
        { method: req.method ?? "GET", headers: req.headers },
        adaptar(res),
      );
      return;
    }

    if (pathname === "/api/users" || pathname === "/api/users/") {
      const body = await leerCuerpo(req);
      const query = Object.fromEntries(url.searchParams);
      await usersIndex({ method: req.method ?? "GET", query, headers: req.headers, body }, adaptar(res));
      return;
    }

    const rutaConId = /^\/api\/users\/([^/]+)$/.exec(pathname);
    if (rutaConId) {
      const body = await leerCuerpo(req);
      const query = { ...Object.fromEntries(url.searchParams), id: rutaConId[1] ?? "" };
      await usersById({ method: req.method ?? "GET", query, headers: req.headers, body }, adaptar(res));
      return;
    }

    if (pathname.startsWith("/api/")) {
      res.statusCode = 404;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ error: "Ruta no encontrada" }));
      return;
    }

    if (await servirEstatico(pathname, res)) return;

    res.statusCode = 404;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.end("404 · No encontrado");
  } catch (error) {
    console.error("Error no controlado en el servidor local:", error);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ error: "Error interno del servidor" }));
    } else {
      res.end();
    }
  }
});

servidor.listen(PORT, () => {
  console.log(`Actividad CRUD · local en http://localhost:${PORT}`);
  console.log(`API: http://localhost:${PORT}/api/users`);
});
