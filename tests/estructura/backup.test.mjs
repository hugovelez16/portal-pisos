import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, mkdtempSync, mkdirSync, writeFileSync, chmodSync, readdirSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const raiz = fileURLToPath(new URL('../../', import.meta.url));
const leer = (ruta) => readFileSync(join(raiz, ruta), 'utf8');
const script = join(raiz, 'deploy/backup/backup.sh');

function servicio(compose, nombre) {
  return compose.split(new RegExp(`^ {2}${nombre}:\\s*$`, 'm'))[1]?.split(/^ {2}\S+:\s*$|^\S/m)[0] ?? '';
}

test('el compose de prod define gateway, app, postgres, migrate y backup', () => {
  assert.ok(existsSync(join(raiz, 'deploy/docker-compose.prod.yml')));
  const compose = leer('deploy/docker-compose.prod.yml');
  for (const nombre of ['gateway', 'app', 'postgres', 'migrate', 'backup']) {
    assert.ok(servicio(compose, nombre).length > 0, `falta el servicio ${nombre}`);
  }
});

test('el compose de prod usa imagenes de GHCR con la version parametrizada', () => {
  const compose = leer('deploy/docker-compose.prod.yml');
  assert.match(servicio(compose, 'app'), /image: ghcr\.io\/hugovelez16\/portal-pisos\/app:\$\{APP_VERSION:\?/);
  assert.match(servicio(compose, 'migrate'), /image: ghcr\.io\/hugovelez16\/portal-pisos\/app-tools:\$\{APP_VERSION:\?/);
});

test('el compose de prod solo publica el puerto del gateway', () => {
  const compose = leer('deploy/docker-compose.prod.yml');
  const bloques = [...compose.matchAll(/^\s+ports:\s*\n((?:\s+- .*\n)+)/gm)];
  assert.equal(bloques.length, 1, 'debe haber un unico bloque ports');
  assert.match(bloques[0][1], /APP_PORT/);
  assert.match(servicio(compose, 'gateway'), /ports:/);
});

test('el servicio backup monta el destino configurable y no lo crea en el host', () => {
  const backup = servicio(leer('deploy/docker-compose.prod.yml'), 'backup');
  assert.match(backup, /BACKUP_HOST_DIR:-\/mnt\/nas_backups\/portal_pisos/);
  assert.match(backup, /create_host_path: false/);
  assert.match(backup, /app-backup:\$\{APP_VERSION/);
});

test('el script de backup existe y es POSIX valido', () => {
  assert.ok(existsSync(script));
  const r = spawnSync('sh', ['-n', script], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
});

// Entorno aislado: pg_dump y pg_restore falsos, y un "mountinfo" controlado por el test.
function montaje({ fstype = 'nfs4', pgdumpFalla = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'backup-test-'));
  const bin = join(dir, 'bin');
  const destino = join(dir, 'destino');
  mkdirSync(bin);
  mkdirSync(destino);
  writeFileSync(
    join(bin, 'pg_dump'),
    pgdumpFalla
      ? '#!/bin/sh\necho "pg_dump: fallo simulado" >&2\nexit 1\n'
      : '#!/bin/sh\nwhile [ $# -gt 0 ]; do case "$1" in --file=*) echo contenido > "${1#--file=}";; esac; shift; done\n',
  );
  writeFileSync(join(bin, 'pg_restore'), '#!/bin/sh\nexit 0\n');
  chmodSync(join(bin, 'pg_dump'), 0o755);
  chmodSync(join(bin, 'pg_restore'), 0o755);
  const mountinfo = join(dir, 'mountinfo');
  writeFileSync(mountinfo, `100 90 0:50 / ${destino} rw,relatime - ${fstype} nas:/export rw\n`);
  const ejecutar = (extra = {}) =>
    spawnSync('sh', [script, 'once'], {
      encoding: 'utf8',
      env: {
        PATH: `${bin}:${process.env.PATH}`,
        BACKUP_DIR: destino,
        BACKUP_MOUNTINFO: mountinfo,
        POSTGRES_USER: 'app',
        POSTGRES_PASSWORD: 'x',
        POSTGRES_DB: 'app',
        ...extra,
      },
    });
  return { dir, destino, ejecutar };
}

const ficheros = (d) => (existsSync(d) ? readdirSync(d).sort() : []);

test('backup once escribe un dump diario con logs [INFO]', () => {
  const m = montaje();
  try {
    const r = m.ejecutar({ BACKUP_NOW: '2026-11-11 03:00:00' });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /\[INFO\]/);
    assert.deepEqual(ficheros(join(m.destino, 'daily')), ['portal_pisos-20261111-030000.dump']);
  } finally {
    rmSync(m.dir, { recursive: true, force: true });
  }
});

test('retencion: 7 diarias y 4 semanales, y el domingo copia a weekly', () => {
  const m = montaje();
  try {
    mkdirSync(join(m.destino, 'daily'));
    mkdirSync(join(m.destino, 'weekly'));
    for (let d = 1; d <= 9; d++) {
      writeFileSync(join(m.destino, 'daily', `portal_pisos-202610${String(d).padStart(2, '0')}-030000.dump`), 'x');
    }
    for (let d = 1; d <= 5; d++) {
      writeFileSync(join(m.destino, 'weekly', `portal_pisos-202609${String(d).padStart(2, '0')}-030000.dump`), 'x');
    }
    // 2026-11-15 es domingo
    const r = m.ejecutar({ BACKUP_NOW: '2026-11-15 03:00:00' });
    assert.equal(r.status, 0, r.stderr);
    const diarias = ficheros(join(m.destino, 'daily'));
    assert.equal(diarias.length, 7);
    assert.equal(diarias.at(-1), 'portal_pisos-20261115-030000.dump');
    const semanales = ficheros(join(m.destino, 'weekly'));
    assert.equal(semanales.length, 4);
    assert.equal(semanales.at(-1), 'portal_pisos-20261115-030000.dump');
  } finally {
    rmSync(m.dir, { recursive: true, force: true });
  }
});

test('un dia que no es domingo no crea copia semanal', () => {
  const m = montaje();
  try {
    const r = m.ejecutar({ BACKUP_NOW: '2026-11-11 03:00:00' });
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(ficheros(join(m.destino, 'weekly')), []);
  } finally {
    rmSync(m.dir, { recursive: true, force: true });
  }
});

test('si el destino no es un montaje de red falla con [ERROR] y no escribe', () => {
  const m = montaje({ fstype: 'ext4' });
  try {
    const r = m.ejecutar();
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /\[ERROR\]/);
    assert.deepEqual(ficheros(m.destino), []);
  } finally {
    rmSync(m.dir, { recursive: true, force: true });
  }
});

test('si el destino no es escribible falla con [ERROR]', () => {
  const m = montaje();
  try {
    chmodSync(m.destino, 0o555);
    const r = m.ejecutar();
    if (process.getuid?.() === 0) return; // root ignora los permisos
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /\[ERROR\]/);
  } finally {
    chmodSync(m.destino, 0o755);
    rmSync(m.dir, { recursive: true, force: true });
  }
});

test('si pg_dump falla, sale con [ERROR] y no deja dump parcial', () => {
  const m = montaje({ pgdumpFalla: true });
  try {
    const r = m.ejecutar({ BACKUP_NOW: '2026-11-11 03:00:00' });
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /\[ERROR\]/);
    assert.deepEqual(ficheros(join(m.destino, 'daily')), []);
  } finally {
    rmSync(m.dir, { recursive: true, force: true });
  }
});
