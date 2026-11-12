import { readFile } from "node:fs/promises";
import path from "node:path";

export type ChangelogGroup = { title: string | null; items: string[] };
export type ChangelogSection = {
  version: string;
  date: string | null;
  unreleased: boolean;
  groups: ChangelogGroup[];
};

const SECTION_RE = /^## \[([^\]]+)\](?:\s*-\s*(\d{4}-\d{2}-\d{2}))?\s*$/;

/** Parsea el formato Keep a Changelog: `## [X.Y.Z] - AAAA-MM-DD`, `### Grupo` y `- cambio`. */
export function parseChangelog(text: string): ChangelogSection[] {
  const sections: ChangelogSection[] = [];
  let section: ChangelogSection | null = null;
  let group: ChangelogGroup | null = null;
  let lastItem = false;

  for (const line of text.split(/\r?\n/)) {
    const header = SECTION_RE.exec(line);
    if (header) {
      section = {
        version: header[1]!,
        date: header[2] ?? null,
        unreleased: header[1]!.toLowerCase() === "unreleased",
        groups: [],
      };
      sections.push(section);
      group = null;
      lastItem = false;
      continue;
    }
    if (!section) continue;

    if (line.startsWith("### ")) {
      group = { title: line.slice(4).trim(), items: [] };
      section.groups.push(group);
      lastItem = false;
    } else if (line.startsWith("- ")) {
      if (!group) {
        group = { title: null, items: [] };
        section.groups.push(group);
      }
      group.items.push(line.slice(2).trim());
      lastItem = true;
    } else if (lastItem && group && /^\s+\S/.test(line)) {
      const last = group.items.length - 1;
      group.items[last] = `${group.items[last]} ${line.trim()}`;
    } else {
      lastItem = false;
    }
  }
  return sections;
}

const RELEASE_RE = /^v?\d+\.\d+\.\d+$/;

/** `[Unreleased]` se oculta en prod: NODE_ENV=production y APP_VERSION de release (`X.Y.Z` o `vX.Y.Z`, sin prerelease). */
export function hidesUnreleased(env: { NODE_ENV?: string; APP_VERSION?: string }): boolean {
  return env.NODE_ENV === "production" && RELEASE_RE.test(env.APP_VERSION ?? "");
}

/** Versión para mostrar: las de release llevan `v` (`v0.1.0`); `X.Y.Z-dev.N` y `dev` quedan tal cual. */
export function formatVersion(version: string | undefined): string {
  if (!version) return "dev";
  return RELEASE_RE.test(version) && !version.startsWith("v") ? `v${version}` : version;
}

export function visibleSections(sections: ChangelogSection[], hideUnreleased: boolean): ChangelogSection[] {
  return hideUnreleased ? sections.filter((s) => !s.unreleased) : sections;
}

/** Separa el texto en tramos normales y tramos entre comillas invertidas. */
export function splitInlineCode(text: string): { code: boolean; text: string }[] {
  return text
    .split(/`([^`]+)`/)
    .map((part, i) => ({ code: i % 2 === 1, text: part }))
    .filter((part) => part.text !== "");
}

/** Lee el CHANGELOG.md de la raiz de la app (la imagen Docker lo copia junto a server.js). */
export async function readChangelog(): Promise<ChangelogSection[]> {
  const text = await readFile(path.join(process.cwd(), "CHANGELOG.md"), "utf8");
  return visibleSections(parseChangelog(text), hidesUnreleased(process.env));
}
