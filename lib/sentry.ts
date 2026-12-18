import * as Sentry from "@sentry/node";

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const REDACTED = "[redacted]";

let initialized = false;

/**
 * Inicializa Sentry una sola vez por instancia de la función.
 * Sin SENTRY_DSN no hace nada, para no romper el endpoint en local.
 */
export function initSentry(): void {
  if (initialized) return;
  initialized = true;

  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;

  const isProduction = process.env.VERCEL_ENV === "production";

  Sentry.init({
    dsn,
    environment: process.env.VERCEL_ENV ?? "development",
    release: process.env.VERCEL_GIT_COMMIT_SHA,
    tracesSampleRate: isProduction ? 0.1 : 1.0,
    // Sin datos personales: ni usuario, ni cookies, ni cabeceras, ni cuerpos.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      genAI: { inputs: false, outputs: false },
    },
    beforeSend(event) {
      // Sin cabeceras, query, cookies ni cuerpos de la petición.
      delete event.request;
      delete event.user;

      for (const exception of event.exception?.values ?? []) {
        if (exception.value) {
          exception.value = exception.value.replace(EMAIL, REDACTED);
        }
      }
      if (event.message) {
        event.message = event.message.replace(EMAIL, REDACTED);
      }

      return event;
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
  await Sentry.flush(timeoutMs);
}
