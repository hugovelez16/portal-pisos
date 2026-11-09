#!/usr/bin/env node
// Hook PreToolUse (Edit, Write, NotebookEdit): impide modificar ficheros del
// repositorio cuando su rama activa es main o develop (AGENTS.md regla 2).
// Se evalua la rama del directorio del fichero, no la de la sesion, de modo que
// se puede editar un worktree de <repo>.worktrees/ desde el checkout principal.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname } from 'node:path';

const RAMAS_PROTEGIDAS = new Set(['main', 'develop']);

let entrada = '';
for await (const trozo of process.stdin) entrada += trozo;

let datos;
try {
  datos = JSON.parse(entrada);
} catch {
  process.exit(0);
}

const fichero = datos.tool_input?.file_path ?? datos.tool_input?.notebook_path;
if (!fichero) process.exit(0);

// El fichero puede no existir todavia: subir hasta el primer directorio existente.
let directorio = dirname(fichero);
while (!existsSync(directorio) && dirname(directorio) !== directorio) {
  directorio = dirname(directorio);
}

let rama;
try {
  rama = execFileSync('git', ['-C', directorio, 'branch', '--show-current'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();
} catch {
  process.exit(0); // fuera de un repositorio git: no aplica
}

if (RAMAS_PROTEGIDAS.has(rama)) {
  process.stderr.write(
    `[ERROR] Edicion bloqueada: '${directorio}' esta en la rama protegida '${rama}'. ` +
      'Trabaja en una rama <tipo>/<n>-<descripcion> dentro de un worktree (skills issue-start e issue-work).\n',
  );
  process.exit(2);
}
