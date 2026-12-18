# ValidaciÃ³n y soft delete

Reglas que aplican a los endpoints de `/api/usuarios`.

## ValidaciÃ³n de entrada

1. `correo`: obligatorio, con formato de correo valido, maximo 254 caracteres y unico entre usuarios activos.
2. `nombre`: obligatorio, entre 1 y 80 caracteres, sin espacios al inicio ni al final.
3. `PATCH`: solo acepta `nombre` y `correo`; cualquier otro campo se ignora.
4. `:id`: debe ser un UUID v4 vÃ¡lido; si no, responde `400` sin consultar la base.

## Soft delete

1. `DELETE /api/usuarios/:id` nunca borra filas: solo escribe `deleted_at = now()`.
2. Si el usuario ya tiene `deleted_at`, responde `404` (idempotente, sin cambiar la fecha original).
3. Toda lectura filtra `deleted_at is null`.
4. No se usa `DELETE` ni `.delete()` de Supabase sobre `usuarios` en ningÃºn punto del cÃ³digo.

## Errores

1. `400` para payload invÃ¡lido, `404` para usuario inexistente o eliminado, `409` para correo duplicado.
2. Los `500` se reportan a Sentry con `route` y `method`, sin correos ni cuerpos de la peticiÃ³n.
