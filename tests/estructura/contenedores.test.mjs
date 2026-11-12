import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

// Issue #117: endurecimiento de los contenedores del stack de prod (revision #112).
const raiz = fileURLToPath(new URL('../../', import.meta.url));
const leer = (ruta) => readFileSync(join(raiz, ruta), 'utf8');

function servicio(compose, nombre) {
  return compose.split(new RegExp(`^ {2}${nombre}:\\s*$`, 'm'))[1]?.split(/^ {2}\S+:\s*$|^\S/m)[0] ?? '';
}

test('el gateway usa nginx-unprivileged 1.28 en la imagen y en dev', () => {
  assert.match(leer('gateway/Dockerfile'), /^FROM nginxinc\/nginx-unprivileged:1\.28-alpine/m);
  assert.match(servicio(leer('docker-compose.dev.yml'), 'gateway'), /image: nginxinc\/nginx-unprivileged:1\.28-alpine/);
});

test('el gateway no escribe en /etc/nginx salvo en conf.d', () => {
  const script = leer('gateway/30-trusted-proxies.sh');
  assert.doesNotMatch(script, /\/etc\/nginx\/trusted-proxies/);
  assert.doesNotMatch(leer('gateway/nginx.conf.template'), /include \/etc\/nginx\/trusted-proxies/);
});

test('el backup corre con un usuario sin privilegios', () => {
  const d = leer('deploy/backup/Dockerfile');
  assert.match(d, /^USER postgres$/m);
  assert.match(servicio(leer('deploy/docker-compose.prod.yml'), 'backup'), /user: "\$\{BACKUP_USER:-70:70\}"/);
});

for (const nombre of ['app', 'gateway', 'backup']) {
  test(`el servicio ${nombre} de prod es de solo lectura, sin capacidades y sin privilegios nuevos`, () => {
    const s = servicio(leer('deploy/docker-compose.prod.yml'), nombre);
    assert.match(s, /^\s+read_only: true$/m);
    assert.match(s, /cap_drop:\s*\n\s+- ALL/);
    assert.match(s, /security_opt:\s*\n\s+- no-new-privileges:true/);
    assert.match(s, /tmpfs:\s*\n(\s+- .*\n)*\s+- \/tmp\b/);
  });
}

test('la app tiene tmpfs en .next/cache y el gateway en conf.d', () => {
  const compose = leer('deploy/docker-compose.prod.yml');
  assert.match(servicio(compose, 'app'), /- \/app\/\.next\/cache\b/);
  assert.match(servicio(compose, 'gateway'), /- \/etc\/nginx\/conf\.d\b/);
  assert.match(servicio(compose, 'migrate'), /cap_drop:\s*\n\s+- ALL/);
});

test('el gateway publica en la IP de APP_BIND (por defecto todas)', () => {
  const gateway = servicio(leer('deploy/docker-compose.prod.yml'), 'gateway');
  assert.match(gateway, /- "\$\{APP_BIND:-0\.0\.0\.0\}:\$\{APP_PORT:-3000\}:8080"/);
  assert.match(leer('deploy/env/prod.env.example'), /APP_BIND/);
});

// (#117) X-Forwarded-Proto solo se respeta si el par directo es un proxy de confianza.
test('X-Forwarded-Proto no se reenvia tal cual desde el cliente', () => {
  const proxy = leer('gateway/proxy-app.conf');
  assert.doesNotMatch(proxy, /X-Forwarded-Proto \$http_x_forwarded_proto/);
  assert.match(proxy, /X-Forwarded-Proto \$proxy_x_forwarded_proto/);
  const conf = leer('gateway/nginx.conf.template');
  assert.match(conf, /geo \$realip_remote_addr \$par_confiable/);
  assert.match(conf, /map \$par_confiable \$proxy_x_forwarded_proto/);
  assert.match(conf, /\$scheme/);
});

test('30-trusted-proxies.sh genera la lista real_ip y la de geo', () => {
  const dir = mkdtempSync(join(tmpdir(), 'proxies-test-'));
  try {
    const r = spawnSync('sh', [join(raiz, 'gateway/30-trusted-proxies.sh')], {
      encoding: 'utf8',
      env: { PATH: process.env.PATH, GATEWAY_TRUSTED_PROXIES: '10.0.0.1/32, 127.0.0.0/8', TRUSTED_PROXIES_DIR: dir },
    });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(readFileSync(join(dir, 'trusted-proxies.conf'), 'utf8'), 'set_real_ip_from 10.0.0.1/32;\nset_real_ip_from 127.0.0.0/8;\n');
    assert.equal(readFileSync(join(dir, 'trusted-proxies-geo.conf'), 'utf8'), '10.0.0.1/32 1;\n127.0.0.0/8 1;\n');
    const mala = spawnSync('sh', [join(raiz, 'gateway/30-trusted-proxies.sh')], {
      encoding: 'utf8',
      env: { PATH: process.env.PATH, GATEWAY_TRUSTED_PROXIES: '1.2.3.4; evil', TRUSTED_PROXIES_DIR: dir },
    });
    assert.notEqual(mala.status, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('infra.md y ADR-0008 documentan el endurecimiento', () => {
  const infra = leer('docs/arquitectura/infra.md');
  for (const termino of ['APP_BIND', 'read_only', 'BACKUP_USER', 'root_squash']) {
    assert.ok(infra.includes(termino), `infra.md no menciona ${termino}`);
  }
  assert.match(leer('docs/decisiones/ADR-0008-infra-y-red.md'), /#117/);
});
