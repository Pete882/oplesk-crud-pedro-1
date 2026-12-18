import type { ApiResponse } from "../../lib/http.ts";

export type Captura = {
  status: number;
  body: unknown;
  headers: Record<string, string>;
  terminado: boolean;
};

/** Respuesta falsa al estilo Vercel para probar los handlers sin red ni base de datos. */
export function crearRespuesta(): { res: ApiResponse; captura: Captura } {
  const captura: Captura = { status: 0, body: undefined, headers: {}, terminado: false };

  const res: ApiResponse = {
    status(code) {
      captura.status = code;
      return res;
    },
    json(payload) {
      captura.body = payload;
      captura.terminado = true;
    },
    end() {
      captura.terminado = true;
    },
    setHeader(nombre, valor) {
      captura.headers[nombre] = valor;
      return res;
    },
  };

  return { res, captura };
}
