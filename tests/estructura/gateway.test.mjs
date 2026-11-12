import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const raiz = fileURLToPath(new URL('../../', import.meta.url));
const leer = (ruta) => readFileSync(join(raiz, ruta), 'utf8');

test('el compose de dev solo publica el puerto del gateway', () => {
  const compose = leer('docker-compose.dev.yml');
  const puertos = [...compose.matchAll(/^\s+ports:\s*\n((?:\s+- .*\n)+)/gm)];
  assert.equal(puertos.length, 1, 'debe haber un unico bloque ports');
  assert.match(puertos[0][1], /APP_PORT/);
  const gateway = compose.split(/^ {2}gateway:/m)[1]?.split(/^ {2}\S+:\s*$/m)[0] ?? '';
  assert.match(gateway, /ports:/, 'ports debe estar en el servicio gateway');
});

test('nginx.conf tiene las cabeceras de seguridad, el rate limit y real_ip', () => {
  assert.ok(existsSync(join(raiz, 'gateway/nginx.conf.template')));
  const conf = leer('gateway/nginx.conf.template');
  for (const cabecera of [
    'Strict-Transport-Security',
    'X-Content-Type-Options',
    'Referrer-Policy',
    'X-Frame-Options',
  ]) {
    assert.ok(conf.includes(cabecera), `falta ${cabecera}`);
  }
  // Una sola CSP efectiva: la envia la app con nonce (src/proxy.ts), no el gateway.
  assert.doesNotMatch(conf, /add_header\s+Content-Security-Policy/i);
  assert.match(conf, /location \/api\/auth\b/);
  assert.match(conf, /limit_req_status 429/);
  assert.match(conf, /real_ip_header X-Forwarded-For/);
  assert.match(conf, /real_ip_recursive on/);
  assert.match(conf, /include \/etc\/nginx\/trusted-proxies\.conf/);
  assert.match(conf, /\$connection_upgrade/);
});

test('los proxies de confianza por defecto son los de infra.md y no hay set_real_ip_from fijo', () => {
  const conf = leer('gateway/nginx.conf.template');
  assert.doesNotMatch(conf, /set_real_ip_from/);
  const compose = leer('docker-compose.dev.yml');
  assert.match(compose, /GATEWAY_TRUSTED_PROXIES/);
  const infra = leer('docs/arquitectura/infra.md');
  for (const red of ['10.192.168.107/32', '127.0.0.0/8']) {
    assert.ok(infra.includes(red), `infra.md no documenta ${red}`);
    assert.ok(compose.includes(red), `el compose no usa ${red}`);
  }
});
