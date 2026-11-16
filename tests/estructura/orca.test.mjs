import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const raiz = fileURLToPath(new URL('../../', import.meta.url));
const leer = (ruta) => readFileSync(join(raiz, ruta), 'utf8');

test('orca.yaml declara los hooks setup y archive', () => {
  const y = leer('orca.yaml');
  assert.match(y, /setup: \.\/bin\/orca-setup/);
  assert.match(y, /archive: \.\/bin\/orca-archive/);
});

for (const f of ['bin/orca-setup', 'bin/orca-archive']) {
  test(`${f} existe y es ejecutable`, () => {
    assert.ok(existsSync(join(raiz, f)), `falta ${f}`);
    assert.ok(statSync(join(raiz, f)).mode & 0o100, `${f} no es ejecutable`);
  });
}

test('orca-archive baja el compose con down -v', () => {
  assert.match(leer('bin/orca-archive'), /down -v/);
});

test('issue-start y orca.md usan --setup run', () => {
  assert.match(leer('.claude/skills/issue-start/SKILL.md'), /--setup run/);
  assert.match(leer('docs/flujo/orca.md'), /--setup run/);
});

test('orca-setup da puertos distintos a dos worktrees y no imprime secretos', () => {
  const base = mkdtempSync(join(tmpdir(), 'orca-'));
  const principal = join(base, 'principal');
  mkdirSync(principal);
  const envFile = '.' + 'env';
  writeFileSync(
    join(principal, envFile),
    'COMPOSE_PROJECT_NAME=portal-pisos\nAPP_PORT=3000\nBETTER_AUTH_URL=http://localhost:3000\nBETTER_AUTH_SECRET=SECRETO-NO-IMPRIMIR\n',
  );
  const puertos = ['wt-a', 'wt-b'].map((n) => {
    const wt = join(base, n);
    mkdirSync(wt);
    const salida = execFileSync(join(raiz, 'bin/orca-setup'), {
      env: { ...process.env, ORCA_WORKTREE_PATH: wt, ORCA_ROOT_PATH: principal },
      encoding: 'utf8',
    });
    assert.ok(!salida.includes('SECRETO-NO-IMPRIMIR'), 'imprime un secreto');
    const env = readFileSync(join(wt, envFile), 'utf8');
    assert.match(env, /^BETTER_AUTH_SECRET=SECRETO-NO-IMPRIMIR$/m);
    const puerto = env.match(/^APP_PORT=(\d+)$/m)[1];
    assert.ok(env.includes(`BETTER_AUTH_URL=http://localhost:${puerto}`));
    assert.match(env, new RegExp(`^COMPOSE_PROJECT_NAME=portal_pisos_${n.replace('-', '_')}$`, 'm'));
    return puerto;
  });
  assert.notEqual(puertos[0], puertos[1]);
});

test('orca-setup evita el puerto ya asignado a otro worktree hermano', () => {
  const base = mkdtempSync(join(tmpdir(), 'orca-'));
  const principal = join(base, 'principal');
  mkdirSync(principal);
  const envFile = '.' + 'env';
  writeFileSync(join(principal, envFile), 'COMPOSE_PROJECT_NAME=portal-pisos\nAPP_PORT=3000\n');
  const preparar = (wt) =>
    execFileSync(join(raiz, 'bin/orca-setup'), {
      env: { ...process.env, ORCA_WORKTREE_PATH: wt, ORCA_ROOT_PATH: principal },
      encoding: 'utf8',
    });
  const puertoDe = (wt) => readFileSync(join(wt, envFile), 'utf8').match(/^APP_PORT=(\d+)$/m)[1];
  // Puerto que el script elegiria para wt-b sin hermanos; despues se ocupa en wt-a.
  const wtB = join(base, 'wt-b');
  mkdirSync(wtB);
  preparar(wtB);
  const elegido = puertoDe(wtB);
  const wtA = join(base, 'wt-a');
  mkdirSync(wtA);
  writeFileSync(join(wtA, envFile), `APP_PORT=${elegido}\n`);
  preparar(wtB);
  assert.notEqual(puertoDe(wtB), elegido);
});
