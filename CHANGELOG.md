# Changelog

## v1.0.3 - 2026-12-20

- Campo `pais` en `public.usuarios` (migración `20261220105108_agregar_pais_usuarios`): columna opcional con `check` de 1–60 caracteres.
- `/api/users` acepta `pais` en `POST` y `PATCH` (`pais: null` lo limpia) y lo devuelve en todas las respuestas; validación en `lib/validation.ts`.
- Panel `public/index.html`: input de País en el formulario, columna País en la tabla y búsqueda por país.

## v1.0.2 - 2026-12-18

- Endpoints del CRUD en `/api/users` (GET, POST, GET por id, PATCH y DELETE con soft delete) sobre Supabase, con validación y códigos `200/201/204/400/404/409/500`.
- Panel `public/index.html` "Actividad CRUD": gauge compacto en canvas, paleta naranja/marrón/negro, buscador y botones Modificar/Eliminar sobre la fila seleccionada, con estados HTTP de cada llamada.
- Lógica separada en `lib/` (validación, acceso a datos y helpers HTTP) y Sentry sin PII en los `500`.
- Scripts `lint`, `typecheck`, `test:unit`, `test:api`, `test` y servidor local `npm run dev`.
- Contrato de la API en `docs/actividad-7/api-users.md` y rutas añadidas a `PLAYBOOK.md`.

## v1.0.0 - 2026-12-18

- Migración `20261218084809_crear_usuarios`: tabla `public.usuarios` con RLS, permisos mínimos y soft delete vía `deleted_at`.
- Documentación del esqueleto de endpoints del CRUD (`docs/actividad-6/endpoints-crud.md`).
- Reglas de validación de entrada y de soft delete (`docs/actividad-6/validacion-soft-delete.md`).
- Flujo GitFlow descrito en `PLAYBOOK.md` y `AGENTS.md`.
