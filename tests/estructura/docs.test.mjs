import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const raiz = fileURLToPath(new URL('../../', import.meta.url));
const leer = (ruta) => readFileSync(join(raiz, ruta), 'utf8');
const lineas = (ruta) => leer(ruta).trimEnd().split('\n').length;

test('AGENTS.md tiene 150 lineas o menos', () => {
  assert.ok(lineas('AGENTS.md') <= 150, `AGENTS.md tiene ${lineas('AGENTS.md')} lineas`);
});

test('AGENTS.md tiene la seccion de reglas con las 12 reglas numeradas', () => {
  const texto = leer('AGENTS.md');
  const inicio = texto.indexOf('## Reglas');
  assert.ok(inicio >= 0, 'falta "## Reglas"');
  const resto = texto.slice(inicio + 1);
  const fin = resto.indexOf('\n## ');
  const seccion = fin >= 0 ? resto.slice(0, fin) : resto;
  for (let n = 1; n <= 12; n++) {
    assert.match(seccion, new RegExp(`^${n}\\. `, 'm'), `falta la regla ${n}`);
  }
});

test('CLAUDE.md solo importa AGENTS.md', () => {
  assert.equal(leer('CLAUDE.md').trim(), '@AGENTS.md');
});

test('cada fichero de dominio tiene 200 lineas o menos', () => {
  for (const f of readdirSync(join(raiz, 'docs/dominio'))) {
    const ruta = `docs/dominio/${f}`;
    assert.ok(lineas(ruta) <= 200, `${ruta} tiene ${lineas(ruta)} lineas`);
  }
});

const obligatorios = [
  'README.md',
  'CHANGELOG.md',
  'SECURITY.md',
  'docs/seguridad/revision-2026-11.md',
  'docs/README.md',
  'docs/producto/vision.md',
  'docs/producto/glosario.md',
  'docs/arquitectura/capas.md',
  'docs/arquitectura/infra.md',
  'docs/flujo/git.md',
  'docs/flujo/issues.md',
  'docs/flujo/orca.md',
  'docs/diseno/README.md',
  'docs/preguntas-abiertas.md',
  'docs/dominio/borrador-modelo.md',
  ...Array.from({ length: 10 }, (_, i) => `ADR-${String(i + 1).padStart(4, '0')}`),
];

test('existen todos los ficheros de documentacion de F0', () => {
  const adrs = readdirSync(join(raiz, 'docs/decisiones'));
  for (const f of obligatorios) {
    if (f.startsWith('ADR-')) {
      assert.ok(adrs.some((a) => a.startsWith(`${f}-`)), `falta ${f}`);
    } else {
      assert.ok(existsSync(join(raiz, f)), `falta ${f}`);
    }
  }
});
