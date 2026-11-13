import Link from "next/link";
import { NOVEDADES } from "@/content/novedades";
import { canViewTechnicalChangelog } from "@/domain/policies";
import { readChangelog, splitInlineCode } from "@/lib/changelog";
import { cn } from "@/lib/utils";
import { requireUser } from "@/server/auth/authorization";

export const dynamic = "force-dynamic";

const DATE_FORMAT = new Intl.DateTimeFormat("es-ES", { dateStyle: "long", timeZone: "UTC" });

type SearchParams = { vista?: string };

function formatDate(date: string) {
  return DATE_FORMAT.format(new Date(`${date}T00:00:00Z`));
}

function Tabs({ active }: { active: "usuarios" | "tecnico" }) {
  const tabs = [
    { id: "usuarios", label: "Novedades", href: "/novedades" },
    { id: "tecnico", label: "Changelog técnico", href: "/novedades?vista=tecnico" },
  ] as const;
  return (
    <nav aria-label="Vistas de novedades" className="flex gap-1 border-b border-border">
      {tabs.map((tab) => (
        <Link
          key={tab.id}
          href={tab.href}
          aria-current={active === tab.id ? "page" : undefined}
          className={cn(
            "-mb-px border-b-2 px-3 py-2 text-sm",
            active === tab.id ? "border-primary font-medium" : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}

function UserNotes() {
  return (
    <>
      {NOVEDADES.map((entry) => {
        const id = `v-${entry.version}`;
        return (
          <section key={entry.version} aria-labelledby={id} className="rounded-xl border border-border bg-card p-4 text-card-foreground sm:p-6">
            <h2 id={id} className="font-display text-xl font-semibold">
              Versión {entry.version}
              <time dateTime={entry.date} className="ml-2 text-sm font-normal text-muted-foreground">
                {formatDate(entry.date)}
              </time>
              {entry.note ? <span className="ml-2 text-sm font-normal text-muted-foreground">({entry.note})</span> : null}
            </h2>
            {entry.groups.map((group) => (
              <div key={group.title} className="mt-4">
                <h3 className="text-sm font-medium text-muted-foreground">{group.title}</h3>
                <ul className="mt-2 flex list-disc flex-col gap-2 pl-5 text-sm">
                  {group.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        );
      })}
    </>
  );
}

async function TechnicalChangelog() {
  const sections = await readChangelog();
  return (
    <>
      {sections.length === 0 ? <p className="text-sm text-muted-foreground">Todavía no hay novedades publicadas.</p> : null}

      {sections.map((section) => {
        const id = `v-${section.version}`;
        return (
          <section key={section.version} aria-labelledby={id} className="rounded-xl border border-border bg-card p-4 text-card-foreground sm:p-6">
            <h2 id={id} className="font-display text-xl font-semibold">
              {section.unreleased ? "En desarrollo" : `Versión ${section.version}`}
              {section.date ? (
                <time dateTime={section.date} className="ml-2 text-sm font-normal text-muted-foreground">
                  {formatDate(section.date)}
                </time>
              ) : null}
            </h2>
            {section.groups.map((group, i) => (
              <div key={group.title ?? i} className="mt-4">
                {group.title ? <h3 className="text-sm font-medium text-muted-foreground">{group.title}</h3> : null}
                <ul className="mt-2 flex list-disc flex-col gap-2 pl-5 text-sm">
                  {group.items.map((item, j) => (
                    <li key={j}>
                      {splitInlineCode(item).map((part, k) =>
                        part.code ? (
                          <code key={k} className="rounded bg-muted px-1 py-0.5 font-mono text-xs">
                            {part.text}
                          </code>
                        ) : (
                          <span key={k}>{part.text}</span>
                        ),
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        );
      })}
    </>
  );
}

export default async function NovedadesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireUser();
  const params = await searchParams;
  // R-USR-16: el changelog técnico es solo para admin; el resto ve siempre las notas de usuario.
  const isAdmin = canViewTechnicalChangelog(actor);
  const technical = isAdmin && params.vista === "tecnico";

  return (
    <main className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Novedades</h1>
        <p className="mt-1 text-sm text-muted-foreground">Lo que ha cambiado en cada versión, de la más nueva a la más antigua.</p>
      </div>

      {isAdmin ? <Tabs active={technical ? "tecnico" : "usuarios"} /> : null}

      {technical ? <TechnicalChangelog /> : <UserNotes />}
    </main>
  );
}
