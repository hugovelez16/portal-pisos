import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluarComando } from '../../.claude/hooks/lib/guardas-git.mjs';

function consultas({ rama = 'feat/1-x', base = 'develop', verde = true, onPr } = {}) {
  return {
    ramaActual: () => rama,
    baseDelPr: (pr) => {
      onPr?.(pr);
      return base;
    },
    checksEnVerde: () => verde,
  };
}

const casos = [
  ['git push origin main', {}, true],
  ['git push origin HEAD:develop', {}, true],
  ['git push -u origin chore/3-x', { rama: 'chore/3-x' }, false],
  ['git push', { rama: 'main' }, true],
  ['git push', { rama: 'develop' }, true],
  ['git push', { rama: 'feat/4-y' }, false],
  ['git push --force origin feat/4-y', {}, true],
  ['git push -f origin feat/4-y', {}, true],
  ['git push --force-with-lease', {}, true],
  ['git push origin +feat/4-y', {}, true],
  ['echo ok && git push origin main', {}, true],
  ['git status; git push origin "main"', {}, true],
  ['gh pr merge 5 --squash', { base: 'main' }, true],
  ['gh pr merge 5 --squash', { base: 'develop', verde: false }, true],
  ['gh pr merge 5 --squash', { base: 'develop', verde: true }, false],
  ['git status', {}, false],
  ['ls', {}, false],
  ['echo "git push origin main"', {}, false],
];

for (const [comando, ctx, esperado] of casos) {
  test(`${esperado ? 'bloquea' : 'permite'}: ${comando} ${JSON.stringify(ctx)}`, () => {
    const r = evaluarComando(comando, consultas(ctx));
    assert.equal(r.bloquear, esperado, r.motivo);
    if (esperado) assert.match(r.motivo, /\S/);
  });
}

test('gh pr merge sin numero consulta el PR de la rama actual', () => {
  const vistos = [];
  const r = evaluarComando('gh pr merge --squash', consultas({ onPr: (pr) => vistos.push(pr) }));
  assert.equal(r.bloquear, false);
  assert.deepEqual(vistos, [undefined]);
});

test('gh pr merge con numero pasa el numero a las consultas', () => {
  const vistos = [];
  evaluarComando('gh pr merge 12 --squash --delete-branch', consultas({ onPr: (pr) => vistos.push(pr) }));
  assert.deepEqual(vistos, ['12']);
});
