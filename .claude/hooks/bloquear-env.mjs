#!/usr/bin/env node
// Hook PreToolUse (Read, Grep, Bash): impide leer ficheros .env* salvo
// .env.example (AGENTS.md regla 8). Tambien bloquea globs como .env* o .env?.
// Limite conocido: no detecta ofuscaciones de shell ($(...), comillas partidas).
import { basename } from 'node:path';

const esEnvSecreto = (ruta) => {
  const nombre = basename(ruta.replace(/^["']|["']$/g, ''));
  return /^\.env([.*?].*)?$/.test(nombre) && nombre !== '.env.example';
};

let entrada = '';
for await (const trozo of process.stdin) entrada += trozo;

let datos;
try {
  datos = JSON.parse(entrada);
} catch {
  process.exit(0);
}

const { tool_name: herramienta, tool_input: params = {} } = datos;
let objetivo = null;

if (herramienta === 'Read' && typeof params.file_path === 'string') {
  if (esEnvSecreto(params.file_path)) objetivo = params.file_path;
} else if (herramienta === 'Grep') {
  objetivo = [params.path, params.glob].find((v) => typeof v === 'string' && esEnvSecreto(v)) ?? null;
} else if (herramienta === 'Bash' && typeof params.command === 'string') {
  objetivo = params.command.split(/[\s;|&<>()=]+/).find((t) => t && esEnvSecreto(t)) ?? null;
}

if (objetivo) {
  process.stderr.write(`[ERROR] Acceso bloqueado a '${objetivo}': los ficheros .env no se leen (AGENTS.md regla 8). Usa .env.example.\n`);
  process.exit(2);
}
