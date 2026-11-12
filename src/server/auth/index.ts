import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { adminAc, defaultAc } from "better-auth/plugins/admin/access";
import { eq } from "drizzle-orm";
import { VERIFICATION_LINK_TTL_SECONDS } from "@/domain/email-verification";
import { PASSWORD_MIN_LENGTH } from "@/domain/password";
import { RESET_LINK_TTL_SECONDS } from "@/domain/password-reset";
import { roleForEmail } from "@/domain/roles";
import { getConfig } from "@/server/config";
import { getDb } from "@/server/db/client";
import * as schema from "@/server/db/schema";
import { sendEmail } from "@/server/email";
import { resolveDeletionOnLogin } from "@/server/account-deletion";
import { accountLinking } from "./account-linking";
import { DELETION_CANCELLED_COOKIE } from "./deletion-notice";
import { getLinkRegistry } from "./verification-state";

// ADR-0002: el admin solo gestiona cuentas (listar, bloquear, borrar, cerrar sesiones).
// Sin impersonate ni set-role (R-USR-11, R-USR-15, R-USR-19).
const adminRole = defaultAc.newRole({
  user: ["list", "ban", "delete"],
  session: adminAc.statements.session ?? [],
});
const userRole = defaultAc.newRole({ user: [], session: [] });

function createAuth() {
  const config = getConfig();
  const db = getDb();
  return betterAuth({
    baseURL: config.BETTER_AUTH_URL,
    secret: config.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: "pg", schema }),
    rateLimit: { enabled: config.AUTH_RATE_LIMIT === "on" ? undefined : false },
    emailAndPassword: {
      enabled: true, // R-USR-01: registro abierto
      minPasswordLength: PASSWORD_MIN_LENGTH, // R-USR-38
      requireEmailVerification: true, // R-USR-05
      resetPasswordTokenExpiresIn: RESET_LINK_TTL_SECONDS, // R-USR-56
      revokeSessionsOnPasswordReset: true, // R-USR-58
      sendResetPassword: async ({ user, token }) => {
        // R-USR-57: el enlace abre /recuperar/nueva, que explica el motivo si no sirve.
        const url = `${config.BETTER_AUTH_URL}/recuperar/nueva?token=${encodeURIComponent(token)}`;
        await sendEmail({ to: user.email, subject: "Restablece tu contraseña", text: url });
      },
    },
    emailVerification: {
      sendOnSignUp: true, // R-USR-04
      expiresIn: VERIFICATION_LINK_TTL_SECONDS, // R-USR-48
      sendVerificationEmail: async ({ user, token }) => {
        // R-USR-52: el ultimo enlace enviado es el unico vigente.
        getLinkRegistry().issue(user.email, token);
        // R-USR-53: el enlace pasa por /verificar, que explica el motivo si no verifica.
        const url = `${config.BETTER_AUTH_URL}/verificar?token=${encodeURIComponent(token)}`;
        await sendEmail({ to: user.email, subject: "Verifica tu correo", text: url });
      },
    },
    socialProviders:
      config.GOOGLE_CLIENT_ID && config.GOOGLE_CLIENT_SECRET
        ? { google: { clientId: config.GOOGLE_CLIENT_ID, clientSecret: config.GOOGLE_CLIENT_SECRET } }
        : {},
    account: { accountLinking }, // R-USR-37
    databaseHooks: {
      user: {
        create: {
          // R-USR-10, R-USR-35: el rol sale de ADMIN_EMAILS, nunca de la peticion.
          before: async (user) => ({
            data: { ...user, role: roleForEmail(user.email, config.ADMIN_EMAILS) },
          }),
        },
      },
      session: {
        create: {
          // R-USR-35: si ADMIN_EMAILS cambia, el rol guardado se corrige al iniciar sesion.
          before: async (session, ctx) => {
            // R-USR-41: entrar antes de la fecha cancela el borrado programado y lo avisa en la UI.
            // R-USR-42: llegada la fecha no se cancela ni se entra; la purga borra la cuenta.
            const outcome = await resolveDeletionOnLogin(db, session.userId, new Date());
            if (outcome === "due") return false;
            if (outcome === "cancelled") {
              ctx?.setCookie(DELETION_CANCELLED_COOKIE, "1", { path: "/", maxAge: 300, sameSite: "lax", httpOnly: false });
            }
            const [row] = await db
              .select({ email: schema.user.email, role: schema.user.role })
              .from(schema.user)
              .where(eq(schema.user.id, session.userId));
            if (row) {
              const role = roleForEmail(row.email, config.ADMIN_EMAILS);
              if (row.role !== role) {
                await db.update(schema.user).set({ role }).where(eq(schema.user.id, session.userId));
              }
            }
            return { data: session };
          },
        },
      },
    },
    plugins: [
      admin({
        // Cast: los tipos de `roles` no aceptan un rol con menos permisos que el `ac` por defecto.
        ac: defaultAc as never,
        roles: { admin: adminRole, user: userRole },
        defaultRole: "user",
        adminRoles: ["admin"],
      }),
      nextCookies(),
    ],
  });
}

let cached: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  cached ??= createAuth();
  return cached;
}
