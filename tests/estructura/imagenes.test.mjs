import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const raiz = fileURLToPath(new URL('../../', import.meta.url));
const leer = (ruta) => readFileSync(join(raiz, ruta), 'utf8');
const IMG = 'ghcr.io/hugovelez16/portal-pisos';

function servicio(compose, nombre) {
  return compose.split(new RegExp(`^ {2}${nombre}:\\s*$`, 'm'))[1]?.split(/^ {2}\S+:\s*$|^\S/m)[0] ?? '';
}

// Revision de seguridad (#112): nginx 1.27 ya no recibe parches; la rama estable es 1.28.
test('gateway/Dockerfile parte de nginx 1.28-alpine y copia los tres ficheros', () => {
  assert.ok(existsSync(join(raiz, 'gateway/Dockerfile')));
  const d = leer('gateway/Dockerfile');
  assert.match(d, /^FROM nginxinc\/nginx-unprivileged:1\.28-alpine/m);
  assert.match(d, /nginx\.conf\.template\s+\/etc\/nginx\/templates\/default\.conf\.template/);
  assert.match(d, /proxy-app\.conf\s+\/etc\/nginx\/proxy-app\.conf/);
  assert.match(d, /30-trusted-proxies\.sh\s+\/docker-entrypoint\.d\/30-trusted-proxies\.sh/);
});

test('el gateway de dev usa la misma version de nginx que la imagen', () => {
  const dev = leer('docker-compose.dev.yml');
  assert.match(servicio(dev, 'gateway'), /image: nginxinc\/nginx-unprivileged:1\.28-alpine/);
});

// Revision de seguridad (#112): la imagen app-tools (migraciones) no corre como root.
test('la etapa tools del Dockerfile corre con el usuario node', () => {
  const d = leer('Dockerfile');
  const tools = d.split(/^FROM /m).find((etapa) => /\bAS tools\b/.test(etapa)) ?? '';
  assert.match(tools, /^USER node$/m);
  assert.match(tools, /COPY --chown=node:node \. \./);
});

test('deploy/backup/Dockerfile parte de postgres 16-alpine y usa backup.sh', () => {
  assert.ok(existsSync(join(raiz, 'deploy/backup/Dockerfile')));
  const d = leer('deploy/backup/Dockerfile');
  assert.match(d, /^FROM postgres:16-alpine/m);
  assert.match(d, /COPY .*backup\.sh\s+\/backup\.sh/);
  assert.match(d, /ENTRYPOINT \["sh", "\/backup\.sh"\]/);
});

test('el compose de prod usa las imagenes propias y no tiene rutas relativas', () => {
  const compose = leer('deploy/docker-compose.prod.yml');
  for (const [nombre, img] of [['gateway', 'app-gateway'], ['backup', 'app-backup']]) {
    const s = servicio(compose, nombre);
    assert.match(s, new RegExp(`image: ${IMG}/${img}:\\$\\{APP_VERSION:\\?`));
    assert.match(s, /pull_policy: always/);
  }
  assert.doesNotMatch(compose, /^\s+- \.\.?\//m);
  assert.match(servicio(compose, 'backup'), /BACKUP_HOST_DIR/);
});

test('deploy-dev y deploy-prod publican las cuatro imagenes con las mismas etiquetas', () => {
  const dev = leer('.github/workflows/deploy-dev.yml');
  const prod = leer('.github/workflows/deploy-prod.yml');
  for (const [wf, tags] of [
    [dev, ['${{ needs.version.outputs.version }}', 'dev']],
    [prod, ['v${{ needs.version.outputs.version }}', 'latest']],
  ]) {
    for (const [img, ctx] of [['app', '.'], ['app-tools', '.'], ['app-gateway', 'gateway'], ['app-backup', 'deploy/backup']]) {
      assert.match(wf, new RegExp(`imagen: ${img}\\n\\s+sufijo: .*\\n\\s+context: ${ctx.replace('.', '\\.')}\\n`), `falta ${img}`);
    }
    for (const t of tags) {
      assert.ok(wf.includes(`\${{ env.IMAGE }}\${{ matrix.sufijo }}:${t}`), `falta la etiqueta ${t}`);
    }
  }
});

test('el job docker del CI construye app, gateway y backup sin publicar', () => {
  const ci = leer('.github/workflows/ci.yml');
  const docker = ci.split(/^ {2}docker:\s*$/m)[1] ?? '';
  assert.match(docker, /imagen: app-gateway\n\s+context: gateway\n/);
  assert.match(docker, /imagen: app-backup\n\s+context: deploy\/backup\n/);
  assert.doesNotMatch(docker, /push: true/);
});
