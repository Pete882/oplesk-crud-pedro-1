# Actividad 9 · Errores con Sentry

Integración de errores en el servidor (`/api`) sin datos personales. El panel
`public/index.html` es estático y no carga el SDK del navegador: la captura es
solo de servidor.

## Variables de entorno

| Variable | Obligatoria | Uso |
| :--- | :--- | :--- |
| `SENTRY_DSN` | Sí | Sin ella no se inicializa Sentry ni se espera el flush. Configurada en Vercel (Production). |
| `SENTRY_TEST_TOKEN` | No | Ya no bloquea `/api/sentry-test`; se conserva por compatibilidad con el entorno. |
| `SENTRY_ENVIRONMENT` | No | Sobrescribe el entorno; por defecto `VERCEL_ENV` o `development`. |
| `SENTRY_RELEASE` | No | Sobrescribe la release; por defecto `VERCEL_GIT_COMMIT_SHA`. |

`SENTRY_DSN` y `SENTRY_TEST_TOKEN` nunca llegan al navegador. Para probar en
local se añaden a `.env.local` (ignorado por Git).

## Qué se reporta

1. Solo errores inesperados que terminan en **`500`** (`sendInternalError`).
   Los `400`, `404`, `405` y `409` se responden sin enviar nada a Sentry.
2. **Nada desde los tests**: con `VITEST` o `NODE_ENV=test` no se inicializa
   Sentry ni se llama a `captureException`, aunque exista `SENTRY_DSN`.
3. Sin transacciones de rendimiento (`tracesSampleRate: 0`): solo errores.
4. Antes de responder el `500` se ejecuta `await Sentry.flush(2000)` para que
   Vercel no congele la función antes de enviar el evento.

## Sin datos personales

- `dataCollection` desactiva usuario, cookies, cabeceras, cuerpos, query params
  y prompts (equivalente a `sendDefaultPii: false`).
- `beforeSend` elimina `request` y `user` y redacta correos en `message`,
  `transaction`, `exception.values`, `breadcrumbs`, `tags`, `extra` y
  `contexts` (se sustituyen por `[redacted]`).
- Los breadcrumbs de `console` se descartan.
- Los tags enviados son solo `route` y `method`.

## Endpoint de prueba

`GET /api/sentry-test` envía un error sintético y responde `200` con un GET
normal, para poder verificar en producción sin cabeceras adicionales.

| Caso | Respuesta |
| :--- | :--- |
| `SENTRY_DSN` configurado | `200 {"ok":true}` y evento enviado |
| Sin `SENTRY_DSN` | `503` |

No lee ni devuelve datos de la petición: solo envía `Sentry test error` con los
tags `route` y `method`. Como está abierto, cualquiera puede generar eventos de
prueba; si quieres cerrarlo más adelante, basta con volver a exigir
`SENTRY_TEST_TOKEN` en el handler.

Verificación en producción:

```bash
curl https://oplesk-crud-882.vercel.app/api/sentry-test
# {"ok":true,"message":"Error de prueba enviado a Sentry"}
```

En Sentry debe aparecer un evento `Sentry test error` con
`environment: production`, `release` igual al commit y los tags
`route=/api/sentry-test` y `method=GET`, sin correos ni cuerpos.

## Código

```
lib/sentry.ts        -> init, sanitizeEvent, captureError y flushSentry
lib/http.ts          -> sendInternalError (flush antes de responder 500)
api/sentry-test.ts   -> disparador de prueba (responde 200 con un GET normal)
tests/unit/sentry.test.ts        -> redacción de PII
tests/unit/sentry-guard.test.ts  -> sin eventos en tests
tests/unit/http.test.ts          -> flush antes del 500
tests/api/sentry-test.test.ts    -> 503/200 y flush
```
