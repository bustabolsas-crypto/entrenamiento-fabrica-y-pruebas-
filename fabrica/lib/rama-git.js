// Guardar y leer archivos en una rama de GitHub "por dentro" (sin cambiar de rama ni tocar tus archivos).
// Lo usan las compus para mandar su reporte diario (rama `reportes`) y la torre de control para leerlos.
// Cada compu escribe solo SUS archivos, así nunca chocan; si dos suben al mismo tiempo, se reintenta.
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { RUTAS } from './rutas.js';

// se lee cada vez (no al cargar): así una prueba puede apuntar a otro remoto sin tocar GitHub
const remoto = () => process.env.REPORTES_REMOTO || 'origin';
const git = (args, extra = {}) =>
  execFileSync('git', args, {
    cwd: RUTAS.raiz, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], timeout: 60000, maxBuffer: 64 * 1024 * 1024, ...extra,
    env: { ...(extra.env || process.env), GIT_TERMINAL_PROMPT: '0' },
  }).trim();

const ref = (rama) => { try { return git(['rev-parse', '--verify', '-q', `refs/remotes/${remoto()}/${rama}`]); } catch { return null; } };
export const traerRama = (rama) => { try { git(['fetch', '-q', remoto(), `+refs/heads/${rama}:refs/remotes/${remoto()}/${rama}`]); } catch { /* aún no existe */ } };

/** Sube (o reemplaza) archivos en la rama. archivos = { "ruta/en/la/rama.json": "contenido" } */
export const subirArchivos = (rama, archivos, mensaje) => {
  const indice = path.join(RUTAS.trabajo, `indice-${rama}`);
  fs.mkdirSync(RUTAS.trabajo, { recursive: true });
  const env = {
    ...process.env, GIT_INDEX_FILE: indice,
    GIT_AUTHOR_NAME: process.env.GIT_AUTHOR_NAME || 'fabrica', GIT_AUTHOR_EMAIL: process.env.GIT_AUTHOR_EMAIL || 'fabrica@localhost',
    GIT_COMMITTER_NAME: process.env.GIT_COMMITTER_NAME || 'fabrica', GIT_COMMITTER_EMAIL: process.env.GIT_COMMITTER_EMAIL || 'fabrica@localhost',
  };
  traerRama(rama);
  for (let intento = 1; intento <= 3; intento++) {
    const base = ref(rama);
    fs.rmSync(indice, { force: true });
    git(base ? ['read-tree', base] : ['read-tree', '--empty'], { env });
    for (const [ruta, contenido] of Object.entries(archivos)) {
      const blob = git(['hash-object', '-w', '--stdin'], { input: contenido });
      git(['update-index', '--add', '--cacheinfo', `100644,${blob},${ruta}`], { env });
    }
    const arbol = git(['write-tree'], { env });
    if (base && git(['rev-parse', `${base}^{tree}`]) === arbol) return 'igual';
    const commit = git(['commit-tree', arbol, ...(base ? ['-p', base] : []), '-m', mensaje], { env });
    try {
      git(['push', '-q', remoto(), `${commit}:refs/heads/${rama}`]);
      git(['update-ref', `refs/remotes/${remoto()}/${rama}`, commit]);
      return 'subido';
    } catch (e) {
      if (intento === 3) throw e;
      traerRama(rama);
    }
  }
  return 'no';
};

/** Lee los archivos de la rama que empiezan con `prefijo`. Regresa [{ ruta, contenido }]. */
export const leerRama = (rama, prefijo = '') => {
  traerRama(rama);
  const base = ref(rama);
  if (!base) return [];
  const lista = git(['ls-tree', '-r', '--name-only', base, ...(prefijo ? [prefijo] : [])]).split('\n').filter(Boolean);
  return lista.map((ruta) => ({ ruta, contenido: git(['show', `${base}:${ruta}`]) }));
};
