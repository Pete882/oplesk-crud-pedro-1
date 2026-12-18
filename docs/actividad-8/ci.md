# Actividad 8 · Tests y CI/CD

Workflow: `.github/workflows/ci.yml` (GitHub Actions).

## Jobs

| Job | Cuándo | Qué hace |
| :--- | :--- | :--- |
| `test` | Todo `push` y `pull_request` | `npm ci`, `npm run lint` y `npx vitest run` (unitarios + endpoints) en `ubuntu-latest` con Node LTS |
| `deploy` | Solo `push` a `main`, y únicamente si `test` pasa (`needs: test`) | `vercel pull`, `vercel build --prod` y `vercel deploy --prebuilt --prod` |

El deploy usa `VERCEL_TOKEN`, `VERCEL_ORG_ID` y `VERCEL_PROJECT_ID`. Si falta
cualquiera de los tres, el job falla sin publicar; `test` sigue siendo
independiente y no necesita secretos.

## Secrets del repositorio

Se configuran una sola vez en **Settings → Secrets and variables → Actions**
(o con `gh secret set <NOMBRE>`):

| Secret | Valor |
| :--- | :--- |
| `VERCEL_TOKEN` | Token personal de Vercel (Account Settings → Tokens) |
| `VERCEL_ORG_ID` | `team_F0BuziWW4lTnLBsBuOG4jicx` |
| `VERCEL_PROJECT_ID` | `prj_EpKe5PQampJaOwli8z6gOOfjWqQW` |

Los IDs salen de `.vercel/project.json`, que no se rastrea en Git. Nunca se
pegan tokens en el repositorio ni en el PR.

## Despliegue automático desactivado

`vercel.json` incluye:

```json
"git": { "deploymentEnabled": false }
```

Así Vercel deja de publicar en cada push y todo deploy pasa por el job
`deploy` del workflow, que solo corre desde `main` y después de los tests.
Consecuencia: los PR ya no generan preview automático; para revisar un cambio
antes del merge hay que ejecutar `npm run dev` en local o lanzar
`vercel deploy` a mano.

## Comprobación local

```bash
npm ci
npm run lint
npx vitest run
```

`npx vitest run` ejecuta las dos suites (`tests/unit` y `tests/api`) sin tocar
la base de datos real.
