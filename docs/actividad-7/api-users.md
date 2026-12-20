# Actividad 7 · CRUD de usuarios (`/api/users`)

Implementación real del CRUD sobre la tabla `public.usuarios` (proyecto Supabase
`potyqijdarczzspviosl`). Sustituye el esqueleto de la Actividad 6.

## Endpoints

| Método | Ruta | Petición | Éxito | Errores |
| :--- | :--- | :--- | :--- | :--- |
| GET | `/api/users` | — | `200` `{ data: Usuario[] }` con `deleted_at is null` | `500` |
| POST | `/api/users` | `{ correo, nombre, pais? }` | `201` `{ data: Usuario }` + `Location` | `400`, `409`, `500` |
| GET | `/api/users/:id` | — | `200` `{ data: Usuario }` | `400`, `404`, `500` |
| PATCH | `/api/users/:id` | `{ nombre?, correo?, pais? }` | `200` `{ data: Usuario }` | `400`, `404`, `409`, `500` |
| DELETE | `/api/users/:id` | — | `204` sin cuerpo | `400`, `404`, `500` |

`Usuario` = `{ id, correo, nombre, pais, creado_en, deleted_at }`, con
`pais: string | null`.

Errores con forma `{ "error": "<mensaje>" }`. Los `500` responden
`Error interno del servidor` y se reportan a Sentry con `route` y `method`, sin
correos ni cuerpos de la petición.

## Reglas

1. `correo`: obligatorio, formato válido, máximo 254 caracteres; se guarda sin
   espacios al inicio ni al final.
2. `nombre`: obligatorio, 1–80 caracteres, sin espacios sobrantes.
3. `pais`: opcional, 1–60 caracteres sin espacios sobrantes; si llega vacío o
   `null` se guarda como `null`. En `PATCH`, `pais: null` limpia el valor.
4. `PATCH` solo acepta `nombre`, `correo` y/o `pais`; el resto de campos se
   ignora y, si no queda ninguno, responde `400`.
5. `:id` debe ser un UUID válido; si no, `400` sin consultar la base de datos.
6. `409` cuando el correo ya está registrado.
7. `DELETE` nunca borra filas: fija `deleted_at = now()` y responde `404` si el
   usuario no existe o ya estaba eliminado (idempotente).
8. Todas las lecturas filtran `deleted_at is null`.

> Nota: la restricción `unique` de `correo` es global (no parcial). Un correo
> perteneciente a un usuario con soft delete sigue ocupado y responde `409`.
> Reutilizarlo exigiría una migración con índice único parcial
> (`where deleted_at is null`).

## Estructura

```
api/users/index.ts      -> GET (lista) y POST (crear)
api/users/[id].ts       -> GET, PATCH y DELETE (soft delete)
lib/sentry.ts           -> captura de errores 500 sin PII
lib/http.ts             -> helpers de respuesta, cuerpo y error 500
lib/validation.ts       -> validación de correo, nombre, país, UUID y payloads
lib/users.ts            -> acceso a datos de public.usuarios
lib/supabase.ts         -> cliente con SUPABASE_URL + SUPABASE_SECRET_KEY
public/index.html       -> panel Actividad CRUD (consumo del CRUD)
vercel.json             -> incluye lib/** en el bundle de las funciones
```

## Entorno

`SUPABASE_URL` y `SUPABASE_SECRET_KEY` solo se leen en el servidor
(`process.env`) y nunca se envían al navegador. En local se cargan desde
`.env.local` (ignorado por Git); en Vercel desde las variables del proyecto.

## Comandos

```bash
npm install
npm run lint
npm run typecheck
npm test          # unit + endpoints
npm run dev       # http://localhost:3000 (API + panel)
```

`npm run dev` usa `scripts/dev-server.ts` porque `vercel dev` falla en este
Windows al crear enlaces simbólicos en su caché (EPERM). El resto del tiempo el
flujo normal sigue siendo `vercel dev` / deploy por integración Git.
