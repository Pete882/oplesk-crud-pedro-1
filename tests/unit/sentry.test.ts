import { describe, expect, it } from "vitest";
import type { Event } from "@sentry/node";
import { sanitizeEvent } from "../../lib/sentry.ts";

const CORREO = ["ana", "autoelite.test"].join("@");

function eventoConPii(): Event {
  return {
    event_id: "3f2504e04f8941d39a0c0305e82c3301",
    message: `fallo con ${CORREO}`,
    transaction: `GET /api/users?correo=${CORREO}`,
    request: {
      url: "https://ejemplo.test/api/users",
      headers: { cookie: "sesion=1" },
      data: { correo: CORREO },
    },
    user: { email: CORREO, ip_address: "203.0.113.7" },
    exception: {
      values: [{ type: "Error", value: `boom ${CORREO}` }],
    },
    breadcrumbs: [
      {
        category: "console",
        message: `log ${CORREO}`,
        data: { correo: CORREO, intentos: 2 },
      },
    ],
    tags: { route: "/api/users", correo: CORREO },
    extra: { detalle: CORREO, intentos: 3 },
    contexts: { usuario: { correo: CORREO } },
  } as unknown as Event;
}

describe("sanitizeEvent", () => {
  it("elimina request y user del evento", () => {
    const evento = sanitizeEvent(eventoConPii());

    expect(evento.request).toBeUndefined();
    expect(evento.user).toBeUndefined();
  });

  it("redacta los correos de mensajes, excepciones, breadcrumbs, tags, extra y contexts", () => {
    const evento = sanitizeEvent(eventoConPii());
    const serializado = JSON.stringify(evento);

    expect(serializado).not.toContain(CORREO);
    expect(serializado).not.toContain("autoelite.test");
    expect(evento.message).toContain("[redacted]");
    expect(evento.exception?.values?.[0]?.value).toContain("[redacted]");
    expect(evento.breadcrumbs?.[0]?.message).toContain("[redacted]");
    expect(evento.breadcrumbs?.[0]?.data?.correo).toBe("[redacted]");
    expect(evento.tags?.correo).toBe("[redacted]");
    expect(evento.extra?.detalle).toBe("[redacted]");
  });

  it("conserva los datos que no son personales", () => {
    const evento = sanitizeEvent(eventoConPii());

    expect(evento.tags?.route).toBe("/api/users");
    expect(evento.extra?.intentos).toBe(3);
    expect(evento.breadcrumbs?.[0]?.data?.intentos).toBe(2);
  });
});
