import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const raiz = fileURLToPath(new URL('../../', import.meta.url));
const leer = (ruta) => readFileSync(join(raiz, ruta), 'utf8');

// Cuerpo de un job de primer nivel (hasta el siguiente job o el final).
function job(wf, nombre) {
  const [, resto = ''] = wf.split(new RegExp(`^ {2}${nombre}:\\s*$`, 'm'));
  return resto.split(/^ {2}[\w-]+:\s*$/m)[0];
}

for (const entorno of ['dev', 'prod']) {
  const wf = leer(`.github/workflows/deploy-${entorno}.yml`);

  test(`deploy-${entorno}: version, build en matriz, tag y deploy final`, () => {
    for (const n of ['version', 'build', 'tag', 'deploy']) {
      assert.ok(job(wf, n), `falta el job ${n}`);
    }
    assert.match(job(wf, 'build'), /needs: version/);
    assert.match(job(wf, 'build'), /matrix:/);
    assert.match(job(wf, 'deploy'), /needs: \[version, build, tag\]/);
  });

  test(`deploy-${entorno}: la caché de buildx tiene scope por imagen`, () => {
    const b = job(wf, 'build');
    assert.match(b, /cache-from: type=gha,scope=\$\{\{ matrix\.imagen \}\}/);
    assert.match(b, /cache-to: type=gha,scope=\$\{\{ matrix\.imagen \}\},mode=max/);
  });

  test(`deploy-${entorno}: deploy no construye y el webhook falla con error HTTP`, () => {
    const d = job(wf, 'deploy');
    assert.doesNotMatch(d, /build-push-action/);
    assert.match(d, /curl --fail/);
  });

  test(`deploy-${entorno}: el tag git es idempotente y vive fuera de deploy`, () => {
    assert.match(job(wf, 'tag'), /git ls-remote --exit-code --tags/);
    assert.doesNotMatch(job(wf, 'deploy'), /git tag/);
  });

  test(`deploy-${entorno}: acciones fijadas por SHA`, () => {
    for (const l of wf.split('\n').filter((x) => /^\s+(- )?uses:/.test(x))) {
      assert.match(l, /@[0-9a-f]{40}\b/, l);
    }
  });
}

test('deploy-dev: no verifica la version servida ni usa APP_URL_DEV', () => {
  const d = job(leer('.github/workflows/deploy-dev.yml'), 'deploy');
  assert.doesNotMatch(d, /\/api\/health/);
  assert.doesNotMatch(d, /APP_URL/);
  assert.doesNotMatch(d, /Verificar la versi/);
});

test('deploy-prod: verifica /api/health y falla si falta APP_URL_PROD', () => {
  const d = job(leer('.github/workflows/deploy-prod.yml'), 'deploy');
  assert.match(d, /vars\.APP_URL_PROD/);
  assert.match(d, /\/api\/health/);
  assert.match(d, /Falta la variable APP_URL_PROD/);
  assert.doesNotMatch(d, /::warning::\[WARNING\] Falta la variable APP_URL_PROD/);
  assert.match(d, /::error::\[ERROR\] Falta la variable APP_URL_PROD[^\n]*\n\s+exit 1/);
});

test('ci: calidad junta lint, typecheck y unit; concurrency cancela', () => {
  const ci = leer('.github/workflows/ci.yml');
  const c = job(ci, 'calidad');
  for (const cmd of ['npm run lint', 'npm run typecheck', 'npm test']) {
    assert.ok(c.includes(cmd), `falta ${cmd}`);
  }
  assert.match(ci, /cancel-in-progress: true/);
});

test('ci: e2e cachea Next y Chromium de Playwright', () => {
  const e = job(leer('.github/workflows/ci.yml'), 'e2e');
  assert.match(e, /path: \.next\/cache/);
  assert.match(e, /path: ~\/\.cache\/ms-playwright/);
});

test('ci: acciones fijadas por SHA', () => {
  const ci = leer('.github/workflows/ci.yml');
  for (const l of ci.split('\n').filter((x) => /^\s+(- )?uses:/.test(x))) {
    assert.match(l, /@[0-9a-f]{40}\b/, l);
  }
});

// Todos los jobs corren en los runners alojados por GitHub.
for (const f of ['ci', 'deploy-dev', 'deploy-prod']) {
  test(`${f}: todos los jobs usan ubuntu-latest`, () => {
    const wf = leer(`.github/workflows/${f}.yml`);
    const runs = wf.split('\n').filter((l) => /^\s+runs-on:/.test(l));
    assert.ok(runs.length > 0);
    for (const l of runs) {
      assert.match(l, /runs-on: ubuntu-latest\s*$/, l);
    }
  });
}

test('ci: e2e usa puertos aleatorios e instala las dependencias de Chromium', () => {
  const ci = leer('.github/workflows/ci.yml');
  const e = job(ci, 'e2e');
  assert.match(e, /ports:\s*\n\s+- 5432\s*\n/);
  assert.match(e, /job\.services\.postgres\.ports\['5432'\]/);
  assert.match(ci, /install --with-deps chromium/);
  assert.match(ci, /install-deps chromium/);
});

test('ci: calidad y e2e dependen de la detección de cambios', () => {
  const ci = leer('.github/workflows/ci.yml');
  assert.match(job(ci, 'calidad'), /needs: cambios/);
  const e = job(ci, 'e2e');
  assert.match(e, /needs: cambios/);
  assert.match(e, /if: needs\.cambios\.outputs\.app == 'true'/);
  for (const paso of ['Lint', 'Typecheck', 'Tests unitarios']) {
    const re = new RegExp(`name: ${paso}\\n\\s+if: needs\\.cambios\\.outputs\\.app == 'true'`);
    assert.match(job(ci, 'calidad'), re, paso);
  }
});

test('ci: el build de docker depende de la detección de cambios', () => {
  const ci = leer('.github/workflows/ci.yml');
  assert.ok(job(ci, 'cambios'), 'falta el job cambios');
  const d = job(ci, 'docker');
  assert.match(d, /needs: cambios/);
  assert.match(d, /if: needs\.cambios\.outputs\.docker == 'true'/);
  assert.match(job(ci, 'cambios'), /Dockerfile/);
  assert.equal(job(ci, 'base'), '', 'base se une a calidad');
});

test('deploy-dev: ignora fusiones que solo cambian documentación', () => {
  const wf = leer('.github/workflows/deploy-dev.yml');
  for (const p of ["'docs/**'", "'**/*.md'", "'.github/ISSUE_TEMPLATE/**'"]) {
    assert.ok(wf.includes(p), `falta ${p}`);
  }
  assert.match(wf, /paths-ignore:/);
});

test('deploy: cierra sesión en GHCR al terminar el build', () => {
  for (const e of ['dev', 'prod']) {
    const b = job(leer(`.github/workflows/deploy-${e}.yml`), 'build');
    assert.match(b, /if: always\(\)\s*\n\s+run: docker logout ghcr\.io/);
  }
});
