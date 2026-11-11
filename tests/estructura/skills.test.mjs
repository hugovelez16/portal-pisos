import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const raiz = fileURLToPath(new URL('../../', import.meta.url));
const dirSkills = join(raiz, '.claude/skills');

const CON_INVOCACION_DESACTIVADA = [
  'issue-triage',
  'issue-start',
  'issue-work',
  'smart-commit',
  'smart-pr',
  'daily-sync',
  'release',
  'workspace-dev',
  'workspace-clean',
];
const ESPERADAS = ['issue-create', ...CON_INVOCACION_DESACTIVADA].sort();

function frontmatter(texto) {
  const m = texto.match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(m, 'falta frontmatter');
  return Object.fromEntries(
    m[1]
      .split('\n')
      .map((l) => l.match(/^([\w-]+):\s*(.*)$/))
      .filter(Boolean)
      .map(([, k, v]) => [k, v.trim()]),
  );
}

test('el conjunto de skills es exactamente el esperado', () => {
  assert.ok(existsSync(dirSkills), 'falta .claude/skills');
  assert.deepEqual(readdirSync(dirSkills).sort(), ESPERADAS);
});

for (const nombre of ESPERADAS) {
  test(`skill ${nombre}: frontmatter, tamano e invocacion`, () => {
    const ruta = join(dirSkills, nombre, 'SKILL.md');
    assert.ok(existsSync(ruta), `falta ${ruta}`);
    const texto = readFileSync(ruta, 'utf8');
    const fm = frontmatter(texto);
    assert.equal(fm.name, nombre);
    assert.ok(fm.description && fm.description.length > 0, 'description vacia');
    const lineas = texto.trimEnd().split('\n').length;
    const maximo = nombre === 'issue-work' ? 190 : 120;
    assert.ok(lineas <= maximo, `${nombre} tiene ${lineas} lineas`);
    const desactivada = fm['disable-model-invocation'] === 'true';
    assert.equal(desactivada, CON_INVOCACION_DESACTIVADA.includes(nombre));
  });
}

test('el agente reviewer es de solo lectura', () => {
  const ruta = join(raiz, '.claude/agents/reviewer.md');
  assert.ok(existsSync(ruta), 'falta reviewer.md');
  const fm = frontmatter(readFileSync(ruta, 'utf8'));
  assert.equal(fm.name, 'reviewer');
  assert.ok(fm.tools, 'falta tools');
  assert.doesNotMatch(fm.tools, /\b(Edit|Write|NotebookEdit)\b/);
});

test('scripts/project-estado.sh existe y es ejecutable', () => {
  const ruta = join(raiz, 'scripts/project-estado.sh');
  assert.ok(existsSync(ruta), 'falta scripts/project-estado.sh');
  assert.ok(statSync(ruta).mode & 0o111, 'no es ejecutable');
});
