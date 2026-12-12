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
const reloj = (pausa) => [{ efecto: 'reloj', desdeFinal: 2.0 + pausa, volumen: 0.5 }, { efecto: 'exito', desdeFinal: 1.8, volumen: 0.6 }];
// una ronda desde arriba
const arriba = (narr, vasos, pasos, pares, nivel, segPaso, semilla, pausa = 4) => E(narr, 'VasosArriba', { vasos, pasos, pares, alcance: 1, nivel, semilla, pausa, titulo: TIT[nivel] ?? `${vasos} ${es ? 'vasos' : 'cups'}` },
  { duracionMinima: +(1.4 + pasos * segPaso + pausa + 2.0).toFixed(2), sfx: reloj(pausa) });
// una ronda de lado (3 vasos)
const lado = (narr, cambios, segPaso, semilla, pausa = 3.5, titulo = es ? 'Nivel fácil' : 'Easy level') => E(narr, 'SigueElVaso', { vasos: 3, cambios, semilla, pausa, titulo },
  { duracionMinima: +(1.4 + cambios * segPaso + pausa + 2.0).toFixed(2), sfx: reloj(pausa) });
const TIT = es ? { 2: '12 vasos', 3: '50 vasos', 5: '50 vasos' } : { 2: '12 cups', 3: '50 cups', 5: '50 cups' };
const cartel = (narr, titulo, reglas, color = 'verde') => E(narr, 'CartelNivel', { titulo, reglas, color });

const T = es ? {
  gancho: 'Del nivel uno al *cincuenta*. ¿Hasta dónde llegas?', ganchoT: 'Del 1 al 50', ganchoR: '¿Hasta dónde llegas?',
  explica: 'Así se juega: la bolita dorada va debajo de un vaso. Los revuelvo. Cuando se detengan, tú eliges el número… y luego lo levanto.',
  explicaT: 'Reto de ojo', explicaR: [{ texto: 'Sigue el vaso de la bolita' }, { texto: 'Elige el número antes de que se levante', bien: true }],
  r1: 'Sigue la pelota. Nivel *fácil*.', r2: 'Ahí empieza lo bueno: *doce* vasos.', r3: 'Nivel imposible: *cincuenta* vasos.',
  cierre: '¿En qué nivel perdiste? Comenta: fácil, doce o cincuenta.', cierreT: '¿Dónde caíste?', cierreR: 'Fácil, 12 o 50',
  g50: 'Cincuenta vasos. Una pelota. Síguela.', g50T: '50 vasos', g50R: 'Una bolita. ¿La sigues?',
  e50: 'Mira bien dónde está. Los vasos se mueven de a varios a la vez. Al final, elige el número.', r50: 'Ahí va.',
  c50: '¿Qué número elegiste? Comenta antes de ver la respuesta.', c50T: '¿Qué número?', c50R: 'Comenta tu número',
  gc: 'Tres vasos. Tres rondas. Cada una más rápida.', gcT: 'Sigue la bolita', gcR: '3 rondas, cada una más rápida',
  rc: ['Sigue la pelota. Ronda uno, *fácil*.', 'Ronda dos. Más rápido.', 'Ronda tres. A toda velocidad.'], cc: '¿En cuántas le atinaste? Comenta del cero al tres.', ccT: '¿Cuántas?', ccR: 'Comenta del 0 al 3',
  titulo: { niveles: 'Sigue la pelota: de 3 a 50 vasos', cincuenta: '50 vasos, 1 bolita', clasico: 'Sigue la bolita: 3 rondas' },
  desc: 'Sigue el vaso de la bolita dorada y elige el número antes de que se levante. ¿En qué nivel caíste? Comenta.', tags: ['reto', 'siguelabolita', 'juegodeatencion', 'retovisual', 'vasos'],
} : {
  gancho: 'From level one to *fifty*. How far can you go?', ganchoT: 'From 1 to 50', ganchoR: 'How far can you go?',
  explica: "Here's the game: the gold ball goes under one cup. I shuffle them. When they stop, you pick the number… then I lift it.",
  explicaT: 'Eye test', explicaR: [{ texto: 'Follow the cup with the ball' }, { texto: 'Pick the number before it lifts', bien: true }],
  r1: 'Follow the ball. *Easy* level.', r2: 'Now it gets good: *twelve* cups.', r3: 'Impossible level: *fifty* cups.',
  cierre: 'Where did you lose it? Comment: easy, twelve, or fifty.', cierreT: 'Your level?', cierreR: 'Easy, 12 or 50',
  g50: 'Fifty cups. One ball. Follow it.', g50T: '50 cups', g50R: 'One ball. Can you follow it?',
  e50: 'Watch where it is. Several cups move at once. At the end, pick the number.', r50: 'Here we go.',
  c50: 'What number did you pick? Comment before you check.', c50T: 'What number?', c50R: 'Comment your number',
  gc: 'Three cups. Three rounds. Each one faster.', gcT: 'Follow the ball', gcR: '3 rounds, each one faster',
  rc: ['Follow the ball. Round one, *easy*.', 'Round two. Faster.', 'Round three. Full speed.'], cc: 'How many did you get right? Comment zero to three.', ccT: 'How many?', ccR: 'Comment 0 to 3',
  titulo: { niveles: 'Follow the ball: 3 to 50 cups', cincuenta: '50 cups, 1 ball', clasico: 'Follow the ball: 3 rounds' },
  desc: 'Follow the cup with the gold ball and pick the number before it lifts. What level did you fail? Comment.', tags: ['challenge', 'followtheball', 'shellgame', 'eyetest', 'cups'],
};

let semilla = Number(arg('semilla', Date.now() % 997));
for (let v = 0; v < cantidad; v++, semilla += 13) {
  let escenas;
  if (formato === 'cincuenta') escenas = [arriba(T.g50, 50, 20, 6, 5, 0.65, semilla, 3), cartel(T.c50, T.c50T, [{ texto: T.c50R, bien: true }], 'morado')];
  else if (formato === 'clasico') escenas = [lado(T.rc[0], 6, 0.7, semilla, 2.5), lado(T.rc[1], 10, 0.5, semilla + 1, 2.5, es ? 'Más rápido' : 'Faster'), lado(T.rc[2], 16, 0.35, semilla + 2, 2.5, es ? 'Ronda final' : 'Final round'), cartel(T.cc, T.ccT, [{ texto: T.ccR, bien: true }], 'morado')];
  // niveles (notas de Marcelo 12 dic): sin explicación. Arranca directo "Sigue la pelota. Nivel fácil." y sube rápido.
  else escenas = [lado(T.r1, 7, 0.6, semilla, 2.5), arriba(T.r2, 12, 12, 2, 2, 0.55, semilla + 1, 2.5), arriba(T.r3, 50, 16, 6, 3, 0.6, semilla + 2, 3), cartel(T.cierre, T.cierreT, [{ texto: T.cierreR, bien: true }], 'morado')];
  const g = { cuenta, estilo: 'retos', titulo: T.titulo[formato], gancho: escenas[0].narracion.replace(/~/g, ''), descripcionPost: T.desc, hashtags: T.tags, lugar: 'mesa de juego', escenas };
  if (!es) g.idioma = 'en';
  fs.mkdirSync(salida, { recursive: true });
  const archivo = path.join(salida, `vasos-${formato}-${idioma}-${Date.now()}-${v}.json`);
  fs.writeFileSync(archivo, JSON.stringify(g, null, 1));
  console.log('✓', path.relative(raiz, archivo));
}
