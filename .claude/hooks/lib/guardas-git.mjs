// Logica pura del hook guardas-git (AGENTS.md reglas 2 y 5).
// Decide si un comando Bash debe bloquearse. Las consultas a git/gh se inyectan
// para poder probar sin red.

const PROTEGIDAS = new Set(['main', 'develop']);

// Divide en segmentos por &&, ||, ; y | fuera de comillas, y tokeniza cada uno.
export function segmentar(comando) {
  const segmentos = [];
  let tokens = [];
  let actual = '';
  let comilla = null;
  const cerrarToken = () => {
    if (actual !== '') tokens.push(actual);
    actual = '';
  };
  const cerrarSegmento = () => {
    cerrarToken();
    if (tokens.length) segmentos.push(tokens);
    tokens = [];
  };
  for (let i = 0; i < comando.length; i++) {
    const c = comando[i];
    if (comilla) {
      if (c === comilla) comilla = null;
      else actual += c;
    } else if (c === '"' || c === "'") {
      comilla = c;
    } else if (c === ';' || c === '|' || c === '&' || c === '\n') {
      if ((c === '&' || c === '|') && comando[i + 1] === c) i++;
      cerrarSegmento();
    } else if (/\s/.test(c)) {
      cerrarToken();
    } else {
      actual += c;
    }
  }
  cerrarSegmento();
  return segmentos;
}

function evaluarPush(args, consultas) {
  const posicionales = [];
  for (const a of args) {
    if (a === '--force' || a === '-f' || a.startsWith('--force-with-lease') || a === '--force-if-includes') {
      return `force-push prohibido (${a})`;
    }
    if (!a.startsWith('-')) posicionales.push(a);
  }
  const refspecs = posicionales.slice(1);
  for (const r of refspecs) {
    if (r.startsWith('+')) return `force-push prohibido (refspec ${r})`;
  }
  if (refspecs.length === 0) {
    const rama = consultas.ramaActual();
    if (PROTEGIDAS.has(rama)) return `push desde la rama protegida ${rama}`;
    return null;
  }
  for (const r of refspecs) {
    const destino = (r.includes(':') ? r.split(':').pop() : r).replace(/^refs\/heads\//, '');
    if (PROTEGIDAS.has(destino)) return `push directo a ${destino}`;
  }
  return null;
}

function evaluarMerge(args, consultas) {
  const pr = args.find((a) => !a.startsWith('-'));
  const base = consultas.baseDelPr(pr);
  if (base === 'main') return 'el merge a main lo hace solo el usuario (D25)';
  if (!consultas.checksEnVerde(pr)) return 'hay checks que no estan en verde';
  return null;
}

export function evaluarComando(comando, consultas) {
  for (const tokens of segmentar(comando)) {
    let motivo = null;
    if (tokens[0] === 'git' && tokens[1] === 'push') {
      motivo = evaluarPush(tokens.slice(2), consultas);
    } else if (tokens[0] === 'gh' && tokens[1] === 'pr' && tokens[2] === 'merge') {
      motivo = evaluarMerge(tokens.slice(3), consultas);
    }
    if (motivo) return { bloquear: true, motivo };
  }
  return { bloquear: false };
}
