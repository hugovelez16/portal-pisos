import { canModerateAccount } from "@/domain/admin";
import type { Actor } from "@/domain/policies";
import { ROLE_LABELS } from "@/lib/labels";
import type { AccountRow } from "../queries";
import { AccountActions } from "./account-actions";

const dateFormat = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Madrid" });

function Badge({ children, tone }: { children: React.ReactNode; tone: "ok" | "danger" | "muted" }) {
  const tones = {
    ok: "bg-success text-success-foreground",
    danger: "bg-destructive text-destructive-foreground",
    muted: "border border-border",
  } as const;
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

/** R-USR-17: solo metadatos. R-USR-36: las cuentas admin y la propia no muestran acciones. */
export function AccountList({ accounts, actor }: { accounts: AccountRow[]; actor: Actor }) {
  return (
    <ul className="divide-y divide-border rounded-xl border border-border bg-card text-card-foreground" aria-label="Usuarios">
      {accounts.map((account) => {
        const own = account.id === actor.id;
        const canModerate = canModerateAccount(actor, account).ok;
        return (
          <li key={account.id} data-account={account.email} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <p data-sensitive className="font-medium break-all">
                {account.email} {own ? <span className="font-normal text-muted-foreground">(tú)</span> : null}
              </p>
              <p className="mt-1 flex flex-wrap gap-1.5">
                <Badge tone={account.emailVerified ? "ok" : "muted"}>{account.emailVerified ? "Verificado" : "Sin verificar"}</Badge>
                {account.banned ? <Badge tone="danger">Bloqueado</Badge> : null}
                {account.role === "admin" ? <Badge tone="muted">{ROLE_LABELS.admin}</Badge> : null}
              </p>
              {account.banned && account.banReason ? (
                <p className="mt-1 text-xs text-muted-foreground">Motivo: {account.banReason}</p>
              ) : null}
              <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-foreground sm:grid-cols-4">
                <div><dt className="inline">Alta:</dt> <dd className="inline">{dateFormat.format(account.createdAt)}</dd></div>
                <div><dt className="inline">Último acceso:</dt> <dd className="inline">{account.lastAccessAt ? dateFormat.format(account.lastAccessAt) : "Nunca"}</dd></div>
                <div><dt className="inline">Inmuebles:</dt> <dd className="inline">{account.propertyCount}</dd></div>
                <div><dt className="inline">Movimientos:</dt> <dd className="inline">{account.transactionCount}</dd></div>
              </dl>
            </div>
            {canModerate ? (
              <AccountActions id={account.id} email={account.email} banned={account.banned} />
            ) : (
              <span className="text-xs text-muted-foreground">Sin acciones</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
