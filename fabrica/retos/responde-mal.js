// Genera guiones de "Responde MAL" SIN IA (gratis) con el banco de preguntas.
// Uso: npm run retos -- responde-mal [--cantidad 3] [--idioma es|en] [--cuenta retos] [--desde 0]
// Orden (receta estilos/retos/RECETA.md): gancho → explicación con ejemplo → 3 niveles (5/4/3 s) → cierre que pide comentar.
import fs from 'node:fs';
import path from 'node:path';

const raiz = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
const idioma = arg('idioma', 'es');
const cantidad = Number(arg('cantidad', 1));
const cuenta = arg('cuenta', idioma === 'en' ? 'retos_en' : 'retos');
const desde = Number(arg('desde', -1));
const banco = JSON.parse(fs.readFileSync(path.join(raiz, 'fabrica/retos/banco-responde-mal.json'), 'utf8'))[idioma];
const usados = path.join(raiz, `fabrica/retos/usados-responde-mal-${idioma}.json`);
let inicio = desde >= 0 ? desde : (fs.existsSync(usados) ? JSON.parse(fs.readFileSync(usados, 'utf8')).siguiente : 0);

const TXT = {
  es: { gancho: 'Si respondes ~bien~… pierdes.', regla: 'Si aciertas, pierdes', titulo: 'Responde mal',
    ejemplo: (p, b, m) => `Así se juega: te hago una pregunta fácil, y tú contestas mal… pero de lo mismo. ${p} No digas ${b.toLowerCase()}. Di *${m.toLowerCase()}*.`,
    ejP: ['¿De qué color es el pasto?', 'Colores', 'Verde', 'Azul'],
    n1: '¿Listo? Tienes *cinco* segundos. Y cada nivel, menos tiempo.', n2: 'Nivel dos. Ahora, *cuatro* segundos.', n3: 'Nivel tres. Solo *tres* segundos.',
    cierre: (t) => `¿Cuántas aguantaste sin caer? Comenta tu número, del cero al ${t}.`, cierreR: (t) => `Comenta tu número del 0 al ${t}`, cuantas: '¿Cuántas?',
    desc: (t) => `Reglas: responde MAL pero de lo mismo, antes de que explote la bomba. Nivel 1: 5 segundos, nivel 2: 4, nivel 3: 3. ¿Cuántas aguantaste? Comenta tu número del 0 al ${t}.`,
    tags: ['reto', 'respondemal', 'juego', 'retomental', 'trivia'] },
  en: { gancho: 'If you answer ~right~… you lose.', regla: 'Get it right, you lose', titulo: 'Answer wrong',
    ejemplo: (p, b, m) => `Here's how it works: I ask an easy question, and you answer wrong… but same category. ${p} Don't say ${b.toLowerCase()}. Say *${m.toLowerCase()}*.`,
    ejP: ['What color is grass?', 'Colors', 'Green', 'Blue'],
    n1: 'Ready? You get *five* seconds. Less every level.', n2: 'Level two. Now, *four* seconds.', n3: 'Level three. Only *three* seconds.',
    cierre: (t) => `How many did you survive? Comment your number, zero to ${t}.`, cierreR: (t) => `Comment your number, 0 to ${t}`, cuantas: 'How many?',
    desc: (t) => `Rules: answer WRONG but same category before the bomb goes off. Level 1: 5 seconds, level 2: 4, level 3: 3. How many did you survive? Comment 0 to ${t}.`,
    tags: ['challenge', 'answerwrong', 'brain', 'quiz', 'trivia'] },
}[idioma];

const E = (narracion, pieza, props) => ({ pieza, narracion, props, apariciones: [] });
const lect = (t) => +(0.6 + t.split(/\s+/).length * 0.38).toFixed(2);
const Q = ([p, cat, bien, mal], nivel, numero, total, seg, color, boom = false, cola = 1.2) => ({
  ...E(p, 'PreguntaRapida', { pregunta: p, categoria: cat, nivel, numero, total, segundos: seg, color, boom, tachada: bien, respuesta: boom ? null : `${mal} ✓`, cola }),
  duracionMinima: +(lect(p) + seg + cola).toFixed(2),
  sfx: [...Array.from({ length: Math.ceil(seg / 2) }, (_, k) => ({ efecto: 'reloj', desdeFinal: cola + seg - k * 2, volumen: 0.5 })), { efecto: boom ? 'explosion' : 'exito', desdeFinal: cola, volumen: 0.6 }],
});

for (let v = 0; v < cantidad; v++) {
  const qs = Array.from({ length: 6 }, (_, k) => banco[(inicio + k) % banco.length]);
  inicio = (inicio + 6) % banco.length;
  const [ep, ec, eb, em] = TXT.ejP;
  const ej = { ...Q(TXT.ejP, 1, 0, 6, 2, 'turquesa', false, 2.2), narracion: TXT.ejemplo(ep, eb, em), duracionMinima: 10, sfx: [{ efecto: 'exito', desdeFinal: 2.2, volumen: 0.6 }] };
  const niveles = [[1, 5, 'turquesa', TXT.n1], [2, 4, 'naranja', TXT.n2], [3, 3, 'rosa', TXT.n3]];
  const escenas = [E(TXT.gancho, 'CartelNivel', { titulo: TXT.titulo, reglas: [{ texto: TXT.regla }], color: 'turquesa' }), ej];
  niveles.forEach(([niv, seg, col, voz], n) => {
    escenas.push(E(voz, 'CartelNivel', { nivel: niv, segundos: seg, color: col }));
    qs.slice(n * 2, n * 2 + 2).forEach((q, k) => { const num = n * 2 + k + 1; escenas.push(Q(q, niv, num, 6, seg, col, num === 6)); });
  });
  escenas.push(E(TXT.cierre(6), 'CartelNivel', { titulo: TXT.cuantas, reglas: [{ texto: TXT.cierreR(6), bien: true }], color: 'morado' }));
  const g = { cuenta, estilo: 'retos', titulo: idioma === 'en' ? 'Answer WRONG' : 'Responde MAL', gancho: TXT.gancho.replace(/~/g, ''), descripcionPost: TXT.desc(6), hashtags: TXT.tags, lugar: 'estudio de juego', escenas };
  if (idioma === 'en') g.idioma = 'en';
  const dir = path.join(raiz, 'guiones/pendientes');
  fs.mkdirSync(dir, { recursive: true });
  const archivo = path.join(dir, `responde-mal-${idioma}-${Date.now()}-${v}.json`);
  fs.writeFileSync(archivo, JSON.stringify(g, null, 1));
  console.log('✓', path.relative(raiz, archivo));
}
if (desde < 0) fs.writeFileSync(usados, JSON.stringify({ siguiente: inicio }));
