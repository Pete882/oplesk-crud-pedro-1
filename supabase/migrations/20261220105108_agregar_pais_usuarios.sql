-- Campo adicional del CRUD: país del usuario.
-- Se añade como columna opcional (null = sin país) para no romper los registros
-- existentes; la API valida el contenido cuando llega informado.
alter table public.usuarios
  add column if not exists pais text;

alter table public.usuarios
  drop constraint if exists usuarios_pais_longitud;

alter table public.usuarios
  add constraint usuarios_pais_longitud
  check (pais is null or char_length(pais) between 1 and 60);

comment on column public.usuarios.pais is 'País del usuario (texto libre, 1-60 caracteres, null = sin país)';

-- Los permisos ya se concedieron a nivel de tabla en la migración inicial
-- (select, insert, update para service_role), así que la columna nueva queda
-- cubierta sin tocar grants. Sigue sin existir permiso de delete: soft delete.
