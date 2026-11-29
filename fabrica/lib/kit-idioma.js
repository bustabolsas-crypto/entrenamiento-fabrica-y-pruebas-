// IDIOMA DE LOS MENSAJES DEL KIT. En nuestra fábrica los mensajes salen en español. El kit en inglés que se vende
// (npm run kit -- --en) trae config/kit.json con {"idioma": "en"} y entonces los comandos principales hablan inglés.
// Uso: tx('Hoja de revisión', 'Frame sheet')
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
let idioma = process.env.KIT_IDIOMA;
if (!idioma) {
  try { idioma = JSON.parse(fs.readFileSync(path.join(RAIZ, 'config', 'kit.json'), 'utf8')).idioma; } catch { idioma = 'es'; }
}
export const KIT_EN = idioma === 'en';
export const tx = (es, en) => (KIT_EN ? en : es);
