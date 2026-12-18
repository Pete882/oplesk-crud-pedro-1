# PLAYBOOK.md

| Fase | Pídele a la IA | Terminada cuando |
| :--- | :--- | :--- |
| 0. Gobierno | "Responde con una frase de prueba." | La traza aparece en Langfuse |
| Al abrir sesión | "Consulta Engram y resume dónde nos quedamos." | Recupera la sesión anterior |
| Al cerrar sesión | "Guarda en Engram el resumen de la sesión." | Se ve en engram tui |
| 1. Plan | "Lee AGENTS.md y propón el plan, la estructura y las ramas feature. No escribas código todavía." | Entiendes y apruebas el plan |
| 2. Datos | "Crea la migración de usuarios con soft delete, RLS y permisos mínimos." | db push sin errores |
| 3. API | "Escribe primero los tests de los endpoints y luego las funciones." | Tests en verde en local |
| 4. Vista | "Crea una vista simple para el CRUD que consuma /api." | CRUD probado en vercel dev |
| 5. Errores | "Integra Sentry en la web y en /api sin enviar datos personales." | El error de prueba aparece |
| 6. CI/CD | "Crea el workflow: tests y, solo si pasan, deploy." | Deploy desde main en verde |
| 7. Revisión | "Busca secretos expuestos, borrados físicos y casos sin test." | Hallazgos corregidos |

## GitFlow y PRs

1. `main` solo recibe merges de `release/*` y `hotfix/*` a través de un PR; nunca commits directos.
2. `develop` integra `feature/*` a través de un PR; nunca commits directos.
3. Los tags `vX.Y.Z` se crean en `main` después del merge de la release o del hotfix.
4. Las ramas no se borran al cerrar un PR: quedan como evidencia del flujo.
5. `.env*`, `.vercel` y `supabase/.temp/` no se rastrean en Git.

## Actividad 7 · CRUD real y panel

| Método | Ruta | Resultado |
| :--- | :--- | :--- |
| GET | `/api/users` | `200` lista de usuarios con `deleted_at is null` |
| POST | `/api/users` | `201` crea usuario (`400` inválido, `409` correo duplicado) |
| GET | `/api/users/:id` | `200` usuario activo (`404` si no existe o está eliminado) |
| PATCH | `/api/users/:id` | `200` actualiza `nombre` y/o `correo` (`400`, `404`, `409`) |
| DELETE | `/api/users/:id` | `204` soft delete con `deleted_at = now()` (`404`) |

1. El panel `public/index.html` (Actividad CRUD) consume estas rutas y muestra `id`, `correo`, `nombre`, `creado_en` y `deleted_at`, además del estado HTTP de cada llamada. Incluye buscador por correo/nombre/id y los botones **Modificar usuario** y **Eliminar usuario** sobre la fila seleccionada.
2. La lógica vive en `lib/` (validación, acceso a datos y helpers de HTTP); los handlers de `api/` solo orquestan.
3. `SUPABASE_URL` y `SUPABASE_SECRET_KEY` se leen únicamente en el servidor.
4. Comprobación local: `npm run lint`, `npm run typecheck`, `npm test` y `npm run dev` (`http://localhost:3000`).
5. Contrato detallado en `docs/actividad-7/api-users.md`.
6. Gotcha: el `unique` de `correo` es global, así que un correo con soft delete sigue devolviendo `409` hasta crear un índice único parcial.

## Actividad 8 · Tests y CI/CD

1. `.github/workflows/ci.yml` corre en cada `push` y `pull_request`: job `test` (`npm ci`, `npm run lint`, `npx vitest run`) en Ubuntu con Node LTS.
2. El job `deploy` depende de `test` (`needs: test`) y solo se ejecuta con `push` a `main`: `vercel pull`, `vercel build --prod` y `vercel deploy --prebuilt --prod` con `VERCEL_TOKEN`, `VERCEL_ORG_ID` y `VERCEL_PROJECT_ID`.
3. `vercel.json` fija `git.deploymentEnabled: false`: Vercel no publica por su cuenta y ningún cambio llega a producción si los tests fallan.
4. Los PR ya no generan preview automático; se revisa en local con `npm run dev` o con un `vercel deploy` manual.
5. Detalle y secrets en `docs/actividad-8/ci.md`.

## Actividad 9 · Errores con Sentry

1. Solo se reportan fallos inesperados (`500`) desde `sendInternalError`; `400/404/405/409` no generan eventos y los tests tampoco (`VITEST`/`NODE_ENV=test`).
2. `lib/sentry.ts` toma `SENTRY_DSN` del entorno, usa `environment` (`SENTRY_ENVIRONMENT` o `VERCEL_ENV`) y `release` (`SENTRY_RELEASE` o `VERCEL_GIT_COMMIT_SHA`).
3. `beforeSend` elimina `request`/`user` y redacta correos en mensajes, excepciones, breadcrumbs, tags, extra y contexts; `dataCollection` desactiva PII (equivalente a `sendDefaultPii: false`).
4. Antes de responder el `500` se espera `Sentry.flush(2000)` para que la función serverless no se congele.
5. `/api/sentry-test` es el disparador: si `SENTRY_TEST_TOKEN` está definido exige el header `x-sentry-test-token` (404 si no coincide); si no, responde `200` y envía el error de prueba para poder verificar con un GET normal. Sin DSN responde `503`.
6. El panel es estático y no carga SDK de navegador; la captura es solo servidor. Detalle en `docs/actividad-9/sentry.md`.
