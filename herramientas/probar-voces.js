// Graba una frase con cada voz del catálogo (config/voces.json) en output/voces/ para escucharlas.
//   npm run voces              (todas)
//   npm run voces -- jorge-grave paloma   (solo esas)
// Si una voz falla (Edge la quitó o no existe), lo dice: bórrala del catálogo.
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { BIN, RUTAS } from '../fabrica/lib/rutas.js';
import { KIT_EN } from '../fabrica/lib/kit-idioma.js';

const cat = JSON.parse(fs.readFileSync(path.join(RUTAS.raiz, 'config/voces.json'), 'utf8'));
const pedidas = process.argv.slice(2);
// kit en inglés: solo las voces en inglés, con su descripción en inglés
const nombres = Object.keys(cat).filter((k) => !k.startsWith('_') && (!pedidas.length || pedidas.includes(k)) && (!KIT_EN || /^en-/i.test(cat[k].id)));
const dir = path.join(RUTAS.output, 'voces');
fs.mkdirSync(dir, { recursive: true });
const FRASE = KIT_EN ? 'Did you know your brain burns a fifth of your energy? Stick around, because what comes next will surprise you.' : '¿Sabías que el cerebro gasta la quinta parte de tu energía? Quédate, porque lo que sigue te va a sorprender.';

for (const n of nombres) {
  const v = cat[n];
  const pedido = path.join(dir, `${n}.json`);
  fs.writeFileSync(pedido, JSON.stringify({ voz: v.id, velocidad: v.velocidad, tono: v.tono, segmentos: [{ texto: FRASE, archivo: path.join(dir, `${n}.mp3`) }] }));
  try {
    execFileSync(BIN.python, [RUTAS.vozPy, pedido], { stdio: 'pipe' });
    console.log(KIT_EN ? `✓ ${n.padEnd(16)} ${v.paisEn || v.pais} · ${v.generoEn || v.genero} · ${v.paraEn || v.para}` : `✓ ${n.padEnd(16)} ${v.pais} · ${v.genero} · ${v.para}`);
  } catch (e) {
    console.log(`✗ ${n.padEnd(16)} ${KIT_EN ? 'failed' : 'falló'} (${v.id}): ${String(e.stderr || e.message).split('\n').filter(Boolean).pop()}`);
  }
  fs.rmSync(pedido, { force: true });
}
console.log(KIT_EN ? `\nListen to them in ${path.relative(RUTAS.raiz, dir)}/` : `\nEscúchalas en ${path.relative(RUTAS.raiz, dir)}/`);
