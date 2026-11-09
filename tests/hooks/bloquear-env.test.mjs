import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../../.claude/hooks/bloquear-env.mjs', import.meta.url));

function ejecutar(entrada) {
  return spawnSync('node', [script], { input: JSON.stringify(entrada), encoding: 'utf8' });
}

const casos = [
  ['Read', { file_path: '/x/.env' }, 2],
  ['Read', { file_path: '/x/.env.local' }, 2],
  ['Read', { file_path: '/x/.env.example' }, 0],
  ['Read', { file_path: '/x/docs/env.md' }, 0],
  ['Bash', { command: 'cat .env' }, 2],
  ['Bash', { command: 'grep KEY .env.production' }, 2],
  ['Bash', { command: 'cp .env.example .env.tmp' }, 2],
  ['Bash', { command: 'cat ./apps/.env' }, 2],
  ['Bash', { command: 'cat ".env"' }, 2],
  ['Bash', { command: 'cat .env.example' }, 0],
  ['Bash', { command: 'echo hola' }, 0],
  ['Bash', { command: 'cat .env*' }, 2],
  ['Grep', { pattern: 'KEY', path: '/x/.env' }, 2],
  ['Grep', { pattern: 'KEY', glob: '.env*' }, 2],
  ['Grep', { pattern: 'KEY', path: '/x/src', glob: '*.ts' }, 0],
];

for (const [tool_name, tool_input, codigo] of casos) {
  test(`${tool_name} ${JSON.stringify(tool_input)} -> exit ${codigo}`, () => {
    const r = ejecutar({ tool_name, tool_input });
    assert.equal(r.status, codigo, r.stderr);
    if (codigo === 2) assert.match(r.stderr, /\[ERROR\]/);
  });
}

test('JSON invalido se permite', () => {
  const r = spawnSync('node', [script], { input: 'no-json', encoding: 'utf8' });
  assert.equal(r.status, 0);
});
