// Comparte las lecciones entre todas las compus del equipo.
//
// Cada compu sube SU archivo de lecciones a la rama `lecciones` de GitHub (compus/<id>.json) y baja los de
// las demás a contenido/lecciones-equipo.json. Cada compu escribe solo su propio archivo, así nunca chocan.
// No toca tus archivos ni la rama main: usa git "por dentro" (sin cambiar de rama).
//
// Se hace solo cada LECCIONES_DIAS días (1 por defecto: diario) al empezar `npm run fabrica` o `npm run agencia`.
// A mano: npm run compartir-lecciones
// Si no hay internet o no hay permiso para subir, avisa y sigue con el video.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { execFileSync } from 'child_process';
import { RUTAS, log } from '../lib/rutas.js';
import { ARCHIVOS } from './lecciones.js';

const RAMA = process.env.LECCIONES_RAMA || 'lecciones';
const REMOTO = process.env.LECCIONES_REMOTO || 'origin';
const DIAS = parseFloat(process.env.LECCIONES_DIAS || '1');
const ID_COMPU = path.join(RUTAS.raiz, '.compu-id');
const ULTIMA = path.join(RUTAS.trabajo, 'lecciones-ultima-vez.txt');
const INDICE = path.join(RUTAS.trabajo, 'indice-lecciones');

const git = (args, extra = {}) =>
  execFileSync('git', args, {
    cwd: RUTAS.raiz, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], timeout: 60000, ...extra,
    env: { ...(extra.env || process.env), GIT_TERMINAL_PROMPT: '0' }, // nunca se queda esperando una contraseña
  }).trim();

/** Nombre de esta compu (todas las Chromebook se llaman "penguin", por eso se inventa uno y se guarda). */
export const idCompu = () => {
  if (process.env.COMPU_NOMBRE) return process.env.COMPU_NOMBRE.replace(/[^a-z0-9_-]/gi, '-');
  if (fs.existsSync(ID_COMPU)) return fs.readFileSync(ID_COMPU, 'utf8').trim();
  const id = `compu-${crypto.randomBytes(3).toString('hex')}`;
  fs.writeFileSync(ID_COMPU, id + '\n');
  return id;
};

const leerJSON = (texto) => { try { return JSON.parse(texto); } catch { return []; } };
const ref = () => { try { return git(['rev-parse', '--verify', '-q', `refs/remotes/${REMOTO}/${RAMA}`]); } catch { return null; } };
const traer = () => { try { git(['fetch', '-q', REMOTO, `+refs/heads/${RAMA}:refs/remotes/${REMOTO}/${RAMA}`]); } catch { /* la rama aún no existe */ } };

/** Baja las lecciones de las demás compus a contenido/lecciones-equipo.json. Regresa cuántas compus más hay. */
const bajar = (yo) => {
  const base = ref();
  if (!base) return 0;
  const archivos = git(['ls-tree', '--name-only', base, 'compus/']).split('\n').filter((f) => f.endsWith('.json'));
  const equipo = [];
  let otras = 0;
  for (const f of archivos) {
    const compu = path.basename(f, '.json');
    if (compu === yo) continue;
    otras++;
    for (const l of leerJSON(git(['show', `${base}:${f}`]))) if (l?.texto) equipo.push({ ...l, compu });
  }
  fs.writeFileSync(ARCHIVOS.equipo, JSON.stringify(equipo, null, 2) + '\n');
  // las que pulió el director general (npm run director) para todos los equipos
  for (const [remoto, local] of [['director/lecciones.json', ARCHIVOS.director], ['director/formatos-vivos.json', path.join(RUTAS.raiz, 'contenido', 'formatos-vivos.json')], ['director/temas-calientes.json', path.join(RUTAS.raiz, 'contenido', 'temas-calientes.json')], ['director/temas-calientes-en.json', path.join(RUTAS.raiz, 'contenido', 'temas-calientes-en.json')]]) {
    try { fs.writeFileSync(local, git(['show', `${base}:${remoto}`]) + '\n'); } catch { /* el director aún no reparte eso */ }
  }
  return otras;
};

/** Sube el archivo de esta compu a la rama `lecciones` sin tocar la carpeta de trabajo. */
const subir = (yo) => {
  const propias = fs.existsSync(ARCHIVOS.aprendidas) ? fs.readFileSync(ARCHIVOS.aprendidas, 'utf8') : '[]\n';
  const env = {
    ...process.env,
    GIT_INDEX_FILE: INDICE,
    GIT_AUTHOR_NAME: process.env.GIT_AUTHOR_NAME || 'fabrica',
    GIT_AUTHOR_EMAIL: process.env.GIT_AUTHOR_EMAIL || 'fabrica@localhost',
    GIT_COMMITTER_NAME: process.env.GIT_COMMITTER_NAME || 'fabrica',
    GIT_COMMITTER_EMAIL: process.env.GIT_COMMITTER_EMAIL || 'fabrica@localhost',
  };
  for (let intento = 1; intento <= 3; intento++) {
    const base = ref();
    let antes = null;
    try { antes = base ? git(['show', `${base}:compus/${yo}.json`]) : null; } catch { /* primera vez de esta compu */ }
    if (antes === propias.trim()) return 'igual';
    fs.rmSync(INDICE, { force: true });
    git(base ? ['read-tree', base] : ['read-tree', '--empty'], { env });
    const blob = git(['hash-object', '-w', '--stdin'], { input: propias });
    git(['update-index', '--add', '--cacheinfo', `100644,${blob},compus/${yo}.json`], { env });
    const arbol = git(['write-tree'], { env });
    const commit = git(['commit-tree', arbol, ...(base ? ['-p', base] : []), '-m', `Lecciones de ${yo}`], { env });
    try {
      git(['push', '-q', REMOTO, `${commit}:refs/heads/${RAMA}`]);
      git(['update-ref', `refs/remotes/${REMOTO}/${RAMA}`, commit]);
      return 'subidas';
    } catch (e) {
      if (intento === 3) throw e;
      traer(); // otra compu subió al mismo tiempo: bajamos lo suyo y lo intentamos otra vez
    }
  }
};

const yaToca = () => {
  if (!fs.existsSync(ULTIMA)) return true;
  const dias = (Date.now() - new Date(fs.readFileSync(ULTIMA, 'utf8').trim()).getTime()) / 86400000;
  return !(dias < DIAS);
};

/** Junta las lecciones con las demás compus (solo si ya pasaron LECCIONES_DIAS días, o si forzar=true). */
export const compartirLecciones = ({ forzar = false } = {}) => {
  if (process.env.LECCIONES_COMPARTIR === '0') return;
  if (!forzar && !yaToca()) return;
  fs.mkdirSync(RUTAS.trabajo, { recursive: true });
  const yo = idCompu();
  try {
    traer();
    const compus = bajar(yo);
    let subida = 'no';
    try { subida = subir(yo); } catch (e) { log(`⚠ No pude subir las lecciones de esta compu (${String(e.message).split('\n')[0]}). Bajé las de las demás igual.`); }
    const equipo = leerJSON(fs.existsSync(ARCHIVOS.equipo) ? fs.readFileSync(ARCHIVOS.equipo, 'utf8') : '[]');
    log(`📚 Lecciones del equipo: ${equipo.length} de otras compus (${compus} compus) · las de "${yo}": ${subida}`);
    fs.writeFileSync(ULTIMA, new Date().toISOString() + '\n');
  } catch (e) {
    log(`⚠ No pude compartir lecciones (${String(e.message).split('\n')[0]}). Sigo sin eso.`);
  }
};

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  compartirLecciones({ forzar: true });
}
