// Rutas del proyecto y binarios. Todo funciona en Linux, Mac, Chromebook (Linux) y GitHub Actions.
// Si un binario no está en el PATH, defínelo con variable de entorno (FFMPEG, FFPROBE, PYTHON).
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
export const RAIZ = path.resolve(aqui, '..', '..');

// Carga las llaves de .env (GEMINI_API_KEY, etc.) si existe.
const archivoEnv = path.join(RAIZ, '.env');
if (fs.existsSync(archivoEnv) && typeof process.loadEnvFile === 'function') process.loadEnvFile(archivoEnv);

export const RUTAS = {
  raiz: RAIZ,
  config: path.join(RAIZ, 'config', 'cuentas.json'),
  catalogo: path.join(RAIZ, 'catalogo'),
  indiceCatalogo: path.join(RAIZ, 'catalogo', '_indice.json'),
  registro: path.join(RAIZ, 'remotion-app', 'src', 'piezas', 'registro.ts'),
  entrada: path.join(RAIZ, 'remotion-app', 'src', 'index.jsx'),
  public: path.join(RAIZ, 'remotion-app', 'public'),
  musica: path.join(RAIZ, 'remotion-app', 'public', 'musica'),
  guiones: {
    pendientes: path.join(RAIZ, 'guiones', 'pendientes'),
    completados: path.join(RAIZ, 'guiones', 'completados'),
    fallidos: path.join(RAIZ, 'guiones', 'fallidos'),
    enEspera: path.join(RAIZ, 'guiones', 'en-espera'),
  },
  faltantes: path.join(RAIZ, 'piezas-faltantes'),
  trabajo: path.join(RAIZ, '.trabajo'),
  output: path.join(RAIZ, 'output'),
  vozPy: path.join(aqui, 'voz.py'),
  vozLocalPy: path.join(aqui, 'voz_local.py'),
};

export const BIN = {
  ffmpeg: process.env.FFMPEG || 'ffmpeg',
  ffprobe: process.env.FFPROBE || 'ffprobe',
  python: process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'),
};

export const asegurarCarpetas = () => {
  for (const d of [...Object.values(RUTAS.guiones), RUTAS.faltantes, RUTAS.trabajo, RUTAS.output]) {
    fs.mkdirSync(d, { recursive: true });
  }
};

export const log = (msg) => console.log(`[${new Date().toLocaleTimeString('es-MX', { hour12: false })}] ${msg}`);

export const slug = (s) =>
  String(s || 'video')
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim().replace(/\s+/g, '-').slice(0, 60) || 'video';
