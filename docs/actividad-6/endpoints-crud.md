# CRUD de usuarios (esqueleto)

Base para los endpoints de `/api`. Tabla `public.usuarios` de la migración
`20261218084809_crear_usuarios`.

| Método | Ruta | Acción |
| :--- | :--- | :--- |
| POST | `/api/usuarios` | Crea un usuario (valida `correo` y `nombre`). |
| GET | `/api/usuarios` | Lista usuarios con `deleted_at is null`. |
| GET | `/api/usuarios/:id` | Devuelve un usuario activo. |
| PATCH | `/api/usuarios/:id` | Actualiza `nombre` y `correo` de un usuario activo. |
| DELETE | `/api/usuarios/:id` | Soft delete: solo marca `deleted_at`. |

Reglas:

1. El cliente Supabase usa `SUPABASE_URL` y `SUPABASE_SECRET_KEY` desde variables de entorno del servidor, nunca en el cliente ni en el repo.
2. Cada handler valida la entrada y responde con códigos HTTP explícitos.
3. Los 500 se reportan a Sentry sin correos ni cuerpos de la petición.
