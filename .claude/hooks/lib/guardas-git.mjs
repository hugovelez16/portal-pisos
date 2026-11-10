// Logica pura del hook guardas-git (AGENTS.md reglas 2 y 5).
// Decide si un comando Bash debe bloquearse. Las consultas a git/gh se inyectan
// para poder probar sin red:
//   ramaActual(dir?)       rama de `dir` (o del directorio de la sesion)
//   baseDelPr(pr?, repo?)  rama base del PR
//   checksEnVerde(pr?, repo?)
import { join, isAbsolute } from 'node:path';

const PROTEGIDAS = new Set(['main', 'develop']);
const PREFIJOS = new Set(['env', 'command', 'sudo', 'time', 'nohup', 'exec', 'builtin', 'timeout', 'nice', 'xargs']);
// Opciones de cada prefijo que consumen el token siguiente.
const PREFIJOS_OPCIONES_CON_VALOR = {
  sudo: new Set(['-u', '-g', '-C', '-h', '-p', '-U', '-T', '-D', '-R']),
  env: new Set(['-u', '-C', '-S']),
  timeout: new Set(['-s', '-k', '--signal', '--kill-after']),
  nice: new Set(['-n']),
  xargs: new Set(['-I', '-n', '-P', '-d', '-E', '-L', '-s', '-a', '-l']),
};
const SHELLS = new Set(['bash', 'sh', 'zsh', 'dash']);
const GIT_OPCIONES_CON_VALOR = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--exec-path']);
const PUSH_OPCIONES_CON_VALOR = new Set(['--repo', '-o', '--push-option', '--receive-pack', '--exec']);
const MERGE_OPCIONES_CON_VALOR = new Set([
  '-R', '--repo', '-t', '--subject', '-b', '--body', '-F', '--body-file', '-A', '--author-email', '--match-head-commit',
]);

// Divide en segmentos por &&, ||, ;, |, ( y ) fuera de comillas, y tokeniza cada uno.
export function segmentar(comando) {
  const segmentos = [];
  let tokens = [];
  let actual = '';
  let enToken = false;
  let comilla = null;
  const cerrarToken = () => {
    if (enToken) tokens.push(actual);
    actual = '';
    enToken = false;
  };
  const cerrarSegmento = () => {
    cerrarToken();
    if (tokens.length) segmentos.push(tokens);
    tokens = [];
  };
  let heredocs = [];
  for (let i = 0; i < comando.length; i++) {
    const c = comando[i];
    if (!comilla && c === '<' && comando[i + 1] === '<' && comando[i + 2] !== '<') {
      const m = /^<<(-?)[ \t]*(?:'([^']*)'|"([^"]*)"|\\?([^\s;|&<>()'"]+))/.exec(comando.slice(i));
      if (m) {
        cerrarToken();
        heredocs.push({ guion: m[1] === '-', marca: m[2] ?? m[3] ?? m[4] });
        i += m[0].length - 1;
        continue;
      }
    }
    if (!comilla && c === '\n' && heredocs.length) {
      // El cuerpo de cada heredoc es texto, no comandos: se salta hasta su marca.
      cerrarSegmento();
      let pos = i + 1;
      for (const { guion, marca } of heredocs) {
        while (pos < comando.length) {
          let fin = comando.indexOf('\n', pos);
          if (fin < 0) fin = comando.length;
          const linea = comando.slice(pos, fin);
          pos = fin + 1;
          if ((guion ? linea.replace(/^\t+/, '') : linea) === marca) break;
        }
      }
      heredocs = [];
      i = pos - 1;
      continue;
    }
    if (comilla) {
      if (c === comilla) comilla = null;
      else actual += c;
    } else if (c === '"' || c === "'") {
      comilla = c;
      enToken = true;
    } else if (';|&\n()'.includes(c)) {
      if ((c === '&' || c === '|') && comando[i + 1] === c) i++;
      cerrarSegmento();
    } else if (/\s/.test(c)) {
      cerrarToken();
    } else {
      actual += c;
      enToken = true;
    }
  }
  cerrarSegmento();
  return segmentos;
}

const unirDir = (dir, ruta) => (isAbsolute(ruta) || dir === undefined ? ruta : join(dir, ruta));

function quitarPrefijos(tokens) {
  let i = 0;
  let prefijo = null;
  let duracionPendiente = false;
  while (i < tokens.length) {
    const t = tokens[i];
    if (PREFIJOS.has(t)) {
      prefijo = t;
      duracionPendiente = t === 'timeout';
      i++;
    } else if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(t)) {
      i++;
    } else if (prefijo && t.startsWith('-')) {
      i += PREFIJOS_OPCIONES_CON_VALOR[prefijo]?.has(t) ? 2 : 1;
    } else if (duracionPendiente && /^\d/.test(t)) {
      duracionPendiente = false;
      i++;
    } else break;
  }
  return tokens.slice(i);
}

function evaluarPush(args, dir, consultas) {
  const posicionales = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (PUSH_OPCIONES_CON_VALOR.has(a)) {
      i++;
      continue;
    }
    if (a === '--force' || a.startsWith('--force-with-lease') || a === '--force-if-includes' || a === '--mirror') {
      return `force-push prohibido (${a})`;
    }
    if (/^-[A-Za-z]+$/.test(a) && a.includes('f')) return `force-push prohibido (${a})`;
    if (a === '--all' || a === '--branches') return `push de todas las ramas prohibido (${a})`;
    if (!a.startsWith('-')) posicionales.push(a);
  }
  const refspecs = posicionales.slice(1);
  for (const r of refspecs) {
    if (r.startsWith('+')) return `force-push prohibido (refspec ${r})`;
  }
  if (refspecs.length === 0) {
    const rama = consultas.ramaActual(dir);
    return PROTEGIDAS.has(rama) ? `push desde la rama protegida ${rama}` : null;
  }
  for (const r of refspecs) {
    let destino = (r.includes(':') ? r.split(':').pop() : r).replace(/^refs\/heads\//, '');
    if (destino === 'HEAD' || destino === '@') destino = consultas.ramaActual(dir);
    if (PROTEGIDAS.has(destino)) return `push directo a ${destino}`;
  }
  return null;
}

function evaluarGit(args, dir, consultas) {
  let i = 0;
  while (i < args.length && args[i].startsWith('-')) {
    if (args[i] === '-C') dir = unirDir(dir, args[i + 1] ?? '');
    if (GIT_OPCIONES_CON_VALOR.has(args[i])) i++;
    i++;
  }
  if (args[i] !== 'push') return null;
  return evaluarPush(args.slice(i + 1), dir, consultas);
}

function evaluarGh(args, consultas) {
  let repo;
  const resto = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-R' || args[i] === '--repo') repo = args[++i];
    else if (args[i].startsWith('--repo=')) repo = args[i].slice(7);
    else resto.push(args[i]);
  }
  if (resto[0] !== 'pr' || resto[1] !== 'merge') return null;
  let pr;
  const margs = resto.slice(2);
  for (let i = 0; i < margs.length; i++) {
    if (MERGE_OPCIONES_CON_VALOR.has(margs[i])) i++;
    else if (!margs[i].startsWith('-') && pr === undefined) pr = margs[i];
  }
  if (consultas.baseDelPr(pr, repo) === 'main') return 'el merge a main lo hace solo el usuario (D25)';
  if (!consultas.checksEnVerde(pr, repo)) return 'hay checks que no estan en verde';
  return null;
}

export function evaluarComando(comando, consultas, dirInicial) {
  let dir = dirInicial;
  for (const crudo of segmentar(comando)) {
    const tokens = quitarPrefijos(crudo);
    if (tokens.length === 0) continue;
    const [cmd, ...args] = tokens;
    let motivo = null;
    if (cmd === 'cd') {
      dir = unirDir(dir, args[0] ?? '');
    } else if (SHELLS.has(cmd)) {
      const c = args.findIndex((a) => /^-[A-Za-z]+$/.test(a) && a.includes('c'));
      if (c >= 0 && args[c + 1] !== undefined) {
        const r = evaluarComando(args[c + 1], consultas, dir);
        if (r.bloquear) return r;
      }
    } else if (cmd === 'eval') {
      const r = evaluarComando(args.join(' '), consultas, dir);
      if (r.bloquear) return r;
    } else if (cmd === 'git') {
      motivo = evaluarGit(args, dir, consultas);
    } else if (cmd === 'gh') {
      motivo = evaluarGh(args, consultas);
    }
    if (motivo) return { bloquear: true, motivo };
  }
  return { bloquear: false };
}
