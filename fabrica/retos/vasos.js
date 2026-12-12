// Genera videos del juego de los vasos SIN IA (gratis). Cada video sale con semillas distintas.
// Uso: npm run retos -- vasos [--formato niveles|cincuenta|clasico] [--cantidad 3] [--idioma es|en] [--cuenta retos]
//  niveles:   nivel 1 (3 vasos de lado) → nivel 2 (12 vasos desde arriba) → nivel 3 (50 vasos desde arriba)
//  cincuenta: un solo reto de 50 vasos desde arriba, más largo
//  clasico:   3 vasos de lado, 3 rondas cada vez más rápidas
// Orden (estilos/retos/RECETA.md): gancho → explicación con calma → rondas en silencio con pausa para elegir → cierre que pide comentar.
import fs from 'node:fs';
import path from 'node:path';

const raiz = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
const idioma = arg('idioma', 'es');
const formato = arg('formato', 'niveles');
const cantidad = Number(arg('cantidad', 1));
const cuenta = arg('cuenta', idioma === 'en' ? 'retos_en' : 'retos');
const salida = arg('salida', path.join(raiz, 'guiones/pendientes'));
const es = idioma !== 'en';

const E = (narracion, pieza, props, extra = {}) => ({ pieza, narracion, props, apariciones: [], ...extra });
const NUM = es ? ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco'] : ['zero', 'one', 'two', 'three', 'four', 'five'];
const reloj = (pausa) => [{ efecto: 'reloj', desdeFinal: 2.2 + pausa, volumen: 0.5 }, { efecto: 'reloj', desdeFinal: 2.2 + pausa - 2, volumen: 0.5 }, { efecto: 'exito', desdeFinal: 2.0, volumen: 0.6 }];
// una ronda desde arriba
const arriba = (narr, vasos, pasos, pares, nivel, segPaso, semilla, pausa = 4) => E(narr, 'VasosArriba', { vasos, pasos, pares, alcance: 1, nivel, semilla, pausa },
  { duracionMinima: +(2.2 + pasos * segPaso + pausa + 2.2).toFixed(2), sfx: reloj(pausa) });
// una ronda de lado (3 vasos)
const lado = (narr, cambios, segPaso, semilla, pausa = 3.5) => E(narr, 'SigueElVaso', { vasos: 3, cambios, semilla, pausa },
  { duracionMinima: +(1.6 + cambios * segPaso + pausa + 2.2).toFixed(2), sfx: reloj(pausa) });
const cartel = (narr, titulo, reglas, color = 'verde') => E(narr, 'CartelNivel', { titulo, reglas, color });

const T = es ? {
  gancho: 'Del nivel uno al *cincuenta*. ¿Hasta dónde llegas?', ganchoT: 'Del 1 al 50', ganchoR: '¿Hasta dónde llegas?',
  explica: 'Así se juega: la bolita dorada va debajo de un vaso. Los revuelvo. Cuando se detengan, tú eliges el número… y luego lo levanto.',
  explicaT: 'Reto de ojo', explicaR: [{ texto: 'Sigue el vaso de la bolita' }, { texto: 'Elige el número antes de que se levante', bien: true }],
  r1: 'Nivel uno: tres vasos. Ahí va.', r2: 'Nivel dos: doce vasos. Más rápido.', r3: 'Nivel tres: ~cincuenta~ vasos. Suerte.',
  cierre: '¿En qué nivel caíste? Comenta uno, dos o tres.', cierreT: '¿Dónde caíste?', cierreR: 'Comenta tu nivel: 1, 2 o 3',
  g50: 'Cincuenta vasos. Una bolita. Nadie la sigue.', g50T: '50 vasos', g50R: 'Una bolita. ¿La sigues?',
  e50: 'Mira bien dónde está. Los vasos se mueven de a varios a la vez. Al final, elige el número.', r50: 'Ahí va.',
  c50: '¿Qué número elegiste? Comenta antes de ver la respuesta.', c50T: '¿Qué número?', c50R: 'Comenta tu número',
  gc: 'Tres vasos. Tres rondas. Cada una más rápida.', gcT: 'Sigue la bolita', gcR: '3 rondas, cada una más rápida',
  rc: ['Ronda uno. Despacio.', 'Ronda dos. Más rápido.', 'Ronda tres. A toda velocidad.'], cc: '¿En cuántas le atinaste? Comenta del cero al tres.', ccT: '¿Cuántas?', ccR: 'Comenta del 0 al 3',
  titulo: { niveles: 'Del nivel 1 al 50', cincuenta: '50 vasos, 1 bolita', clasico: 'Sigue la bolita: 3 rondas' },
  desc: 'Sigue el vaso de la bolita dorada y elige el número antes de que se levante. ¿En qué nivel caíste? Comenta.', tags: ['reto', 'siguelabolita', 'juegodeatencion', 'retovisual', 'vasos'],
} : {
  gancho: 'From level one to *fifty*. How far can you go?', ganchoT: 'From 1 to 50', ganchoR: 'How far can you go?',
  explica: "Here's the game: the gold ball goes under one cup. I shuffle them. When they stop, you pick the number… then I lift it.",
  explicaT: 'Eye test', explicaR: [{ texto: 'Follow the cup with the ball' }, { texto: 'Pick the number before it lifts', bien: true }],
  r1: 'Level one: three cups. Here we go.', r2: 'Level two: twelve cups. Faster.', r3: 'Level three: ~fifty~ cups. Good luck.',
  cierre: 'What level did you fail? Comment one, two, or three.', cierreT: 'Your level?', cierreR: 'Comment your level: 1, 2 or 3',
  g50: 'Fifty cups. One ball. Nobody can follow it.', g50T: '50 cups', g50R: 'One ball. Can you follow it?',
  e50: 'Watch where it is. Several cups move at once. At the end, pick the number.', r50: 'Here we go.',
  c50: 'What number did you pick? Comment before you check.', c50T: 'What number?', c50R: 'Comment your number',
  gc: 'Three cups. Three rounds. Each one faster.', gcT: 'Follow the ball', gcR: '3 rounds, each one faster',
  rc: ['Round one. Slow.', 'Round two. Faster.', 'Round three. Full speed.'], cc: 'How many did you get right? Comment zero to three.', ccT: 'How many?', ccR: 'Comment 0 to 3',
  titulo: { niveles: 'From level 1 to 50', cincuenta: '50 cups, 1 ball', clasico: 'Follow the ball: 3 rounds' },
  desc: 'Follow the cup with the gold ball and pick the number before it lifts. What level did you fail? Comment.', tags: ['challenge', 'followtheball', 'shellgame', 'eyetest', 'cups'],
};

let semilla = Number(arg('semilla', Date.now() % 997));
for (let v = 0; v < cantidad; v++, semilla += 13) {
  let escenas;
  if (formato === 'cincuenta') escenas = [cartel(T.g50, T.g50T, [{ texto: T.g50R }]), cartel(T.e50, T.explicaT, T.explicaR), arriba(T.r50, 50, 20, 6, 5, 0.95, semilla, 4.5), cartel(T.c50, T.c50T, [{ texto: T.c50R, bien: true }], 'morado')];
  else if (formato === 'clasico') escenas = [cartel(T.gc, T.gcT, [{ texto: T.gcR }]), cartel(T.explica, T.explicaT, T.explicaR), lado(T.rc[0], 6, 1.1, semilla), lado(T.rc[1], 10, 0.75, semilla + 1), lado(T.rc[2], 16, 0.45, semilla + 2), cartel(T.cc, T.ccT, [{ texto: T.ccR, bien: true }], 'morado')];
  else escenas = [cartel(T.gancho, T.ganchoT, [{ texto: T.ganchoR }]), cartel(T.explica, T.explicaT, T.explicaR), lado(T.r1, 8, 0.9, semilla), arriba(T.r2, 12, 12, 2, 2, 0.8, semilla + 1), arriba(T.r3, 50, 16, 6, 3, 0.85, semilla + 2), cartel(T.cierre, T.cierreT, [{ texto: T.cierreR, bien: true }], 'morado')];
  const g = { cuenta, estilo: 'retos', titulo: T.titulo[formato], gancho: escenas[0].narracion.replace(/~/g, ''), descripcionPost: T.desc, hashtags: T.tags, lugar: 'mesa de juego', escenas };
  if (!es) g.idioma = 'en';
  fs.mkdirSync(salida, { recursive: true });
  const archivo = path.join(salida, `vasos-${formato}-${idioma}-${Date.now()}-${v}.json`);
  fs.writeFileSync(archivo, JSON.stringify(g, null, 1));
  console.log('✓', path.relative(raiz, archivo));
}
