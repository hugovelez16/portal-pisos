# Capas del código

Aplica desde F3, cuando entra la base de `microapp-template`. Hasta entonces no
hay código.

| Capa | Ruta | Qué contiene | Puede importar |
|---|---|---|---|
| Dominio | `src/domain/` | Tipos, reglas e invariantes, en funciones puras. Sin I/O, sin Next y sin Drizzle | Nada del proyecto |
| Feature | `src/features/<feature>/` | `schema.ts` (Zod), `queries.ts` (lectura), `actions.ts` (server actions) y `components/` | `domain`, `server` |
| Servidor | `src/server/` | `config.ts` (entorno validado con Zod), `db/` (Drizzle, esquema, migraciones) y `auth/` (Better Auth, sesión, roles) | `domain` |
| App | `src/app/` | Rutas, layouts y páginas de Next. Solo componen features | `features`, `server/auth` |

## Reglas

1. **Las reglas de negocio van en `src/domain`** y citan su ID de
   `docs/dominio/` en un comentario y en el test (`// R-MOV-04`).
2. **Aislamiento:**
   - Toda query y toda action obtiene el usuario de la sesión en `src/server`
     y filtra por `owner_id`.
   - Ninguna función de `features` acepta `owner_id` desde el cliente.
3. **Toda action valida su entrada con Zod** antes de llamar al dominio.
4. **Las páginas privadas y las actions comprueban el rol:** `user` para la
   app y `admin` para `/admin`.
5. **Los textos de la UI van en español.** Los identificadores, en inglés y
   con los nombres de `docs/producto/glosario.md`.
