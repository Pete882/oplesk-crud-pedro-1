import * as Sentry from "@sentry/node";
import type { Event } from "@sentry/node";

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const REDACTED = "[redacted]";

let initialized = false;

/** En tests y en local sin DSN no se inicializa ni se espera a Sentry. */
function reportingDisabled(): boolean {
  return Boolean(process.env.VITEST) || process.env.NODE_ENV === "test";
}

function redact(text: string): string {
  return text.replace(EMAIL, REDACTED);
}

/** Recorre objetos y arrays redactando correos en cualquier cadena. */
function scrub(value: unknown, depth = 0): unknown {
  if (depth > 6) return value;
  if (typeof value === "string") return redact(value);
  if (Array.isArray(value)) return value.map((item) => scrub(item, depth + 1));
  if (value && typeof value === "object") {
    const limpio: Record<string, unknown> = {};
    for (const [clave, item] of Object.entries(value)) {
      limpio[clave] = scrub(item, depth + 1);
    }
    return limpio;
  }
  return value;
}

/**
 * Quita datos personales de un evento antes de enviarlo:
 * sin request, sin user y sin correos en mensajes, breadcrumbs, tags,
 * extra ni contexts.
 */
export function sanitizeEvent(event: Event): Event {
  delete event.request;
  delete event.user;

  if (event.message) event.message = redact(event.message);
  if (event.transaction) event.transaction = redact(event.transaction);

  for (const exception of event.exception?.values ?? []) {
    if (exception.value) exception.value = redact(exception.value);
  }

  for (const breadcrumb of event.breadcrumbs ?? []) {
    if (breadcrumb.message) breadcrumb.message = redact(breadcrumb.message);
    if (breadcrumb.data) {
      breadcrumb.data = scrub(breadcrumb.data) as Record<string, unknown>;
    }
  }

  if (event.tags) event.tags = scrub(event.tags) as Event["tags"];
  if (event.extra) event.extra = scrub(event.extra) as Event["extra"];
  if (event.contexts) event.contexts = scrub(event.contexts) as Event["contexts"];

  return event;
}

/**
 * Inicializa Sentry una sola vez por instancia de la función.
 * Sin SENTRY_DSN no hace nada, para no romper el endpoint en local.
 */
export function initSentry(): void {
  if (initialized) return;
  initialized = true;

  if (reportingDisabled()) return;

  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;

  Sentry.init({
    dsn,
    environment: process.env.SENTRY_ENVIRONMENT ?? process.env.VERCEL_ENV ?? "development",
    release: process.env.SENTRY_RELEASE ?? process.env.VERCEL_GIT_COMMIT_SHA,
    // Solo errores: sin transacciones de rendimiento.
    tracesSampleRate: 0,
    // Equivalente a sendDefaultPii: false en Sentry v11. Nada de usuario,
    // cookies, cabeceras, cuerpos, query params ni prompts.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      genAI: { inputs: false, outputs: false },
    },
    beforeSend(event) {
      return sanitizeEvent(event) as typeof event;
    },
    beforeBreadcrumb(breadcrumb) {
      // Los console.log pueden arrastrar datos de la petición.
      if (breadcrumb.category === "console") return null;
      return breadcrumb;
    },
  });
}

/** Reporta un error con la ruta y el método como etiquetas, nunca con el cuerpo. */
export function captureError(
  error: unknown,
  context: { route?: string; method?: string } = {},
): void {
  if (reportingDisabled() || !process.env.SENTRY_DSN) return;

  initSentry();

  Sentry.captureException(error, {
    tags: {
      ...(context.route ? { route: context.route } : {}),
      ...(context.method ? { method: context.method } : {}),
    },
  });
}

/** Espera a que Sentry envíe el evento antes de responder (Vercel congela la función). */
export async function flushSentry(timeoutMs = 2000): Promise<void> {
  if (reportingDisabled() || !process.env.SENTRY_DSN) return;
  await Sentry.flush(timeoutMs);
}
