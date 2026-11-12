import { readChangelog, splitInlineCode } from "@/lib/changelog";

export const dynamic = "force-dynamic";

const DATE_FORMAT = new Intl.DateTimeFormat("es-ES", { dateStyle: "long", timeZone: "UTC" });

export default async function NovedadesPage() {
  const sections = await readChangelog();
  return (
    <main className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Novedades</h1>
        <p className="mt-1 text-sm text-muted-foreground">Lo que ha cambiado en cada versión, de la más nueva a la más antigua.</p>
      </div>

      {sections.length === 0 ? <p className="text-sm text-muted-foreground">Todavía no hay novedades publicadas.</p> : null}

      {sections.map((section) => {
        const id = `v-${section.version}`;
        return (
          <section key={section.version} aria-labelledby={id} className="rounded-xl border border-border bg-card p-4 text-card-foreground sm:p-6">
            <h2 id={id} className="font-display text-xl font-semibold">
              {section.unreleased ? "En desarrollo" : `Versión ${section.version}`}
              {section.date ? (
                <time dateTime={section.date} className="ml-2 text-sm font-normal text-muted-foreground">
                  {DATE_FORMAT.format(new Date(`${section.date}T00:00:00Z`))}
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
    </main>
  );
}
