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
