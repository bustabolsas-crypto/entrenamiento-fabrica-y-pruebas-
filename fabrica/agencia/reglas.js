import fs from 'fs';
// Revisor de guion con REGLAS MEDIBLES (sin IA, gratis, siempre igual).
// Cada regla salió de un error real (ver contenido/fallas.md). Lo que se puede medir no se le pregunta a la IA.
//
//   npm run revisar-guion -- guiones/pendientes/mi-guion.json
//
// Devuelve { puntaje 0-100, aprobado, fallas: [{ regla, escena?, detalle, grave }] }
import { KIT_EN } from '../lib/kit-idioma.js';
import { buscarIcono } from '../lib/recursos.js';
import { listaSfx } from '../lib/estilo.js';
import { espanolEnGuion, idiomaDelGuion } from '../lib/idioma.js';

export const PALABRAS_POR_SEGUNDO = 2.7; // voz de Edge a +5%

// Piezas que son casi solo texto o un número: si dominan, el video parece presentación
export const PIEZAS_TEXTO = new Set(['TextoCinetico', 'Dato', 'HookTexto', 'StatBig', 'CifraNeon', 'TarjetaTitulo', 'TituloCapitulo', 'Declaracion', 'Portada', 'Lista', 'QuoteEditorial', 'ListaNumerada']);
// Piezas con movimiento propio (cámara 3D, cosas que se dibujan o recorren): aguantan tomas más largas
export const TOMAS_POR_CAMARA = new Set(['Mundo3D', 'MundoIso', 'Recorrido', 'Cine3D']);
export const PIEZAS_DINAMICAS = new Set(['EscenaSombra', 'PreguntaRapida', 'CartelNivel', 'SigueElVaso', 'MedidorRanking', 'CelularCine', 'MapaNoche', 'PersonaCine', 'EleccionAB', 'PantallaDividida', 'Toma3D', 'OlaCorte', 'MuelleMarea', 'BarcoCorte', 'RadioBarco', 'CurvaHorizonte', 'CorteMar', 'PopaBarco', 'ManoCuerda', 'DiagramaCenital', 'Cine3D', 'Mundo3D', 'MundoCorte', 'MundoIso', 'CorteTierra', 'Recorrido', 'QuePrefieres', 'CitaCuaderno', 'PizarronClase', 'TerminalComando', 'GraficaLinea', 'BarrasDuelo', 'OrbitaAgentes', 'VentanaApp', 'Objetos', 'EscenaPersonajes', 'FichaEspecie', 'MockupWhatsApp', 'NotificationStack', 'ReciboAnimado', 'VinetaComic', 'Microbios', 'MapaNoticia', 'FlechaCambio', 'LineaTiempo', 'UltimaHora', 'EscenaMonitos', 'FinalYT', 'Producto', 'AcertijoReglas', 'CuentaRegresiva', 'RespondeComentario']);
// Piezas que MUESTRAN cosas (lugares, objetos, personajes): al menos la mitad del video debería ser de estas
export const PIEZAS_VISUALES = new Set(['EscenaSombra', 'MuelleMarea', 'BarcoCorte', 'RadioBarco', 'CurvaHorizonte', 'CorteMar', 'CieloNubes', 'PopaBarco', 'MarAtardecer', 'RelojArena', 'PlanetaTierra', 'Velocimetro', 'ManoCuerda', ...PIEZAS_DINAMICAS, 'EdificioSilueta', 'Periodico', 'Personaje', 'ReporteLupa', 'MascotaHabla', 'PhoneTilt', 'PolaroidCierre', 'AbanicoTarjetas', 'Testimonio', 'FuenteNoticia']);

// En qué mundo vive cada escenario (debe cuadrar con "lugares" de su ficha en catalogo/). Las piezas de solo texto
// son "fondo liso": fuera de cualquier mundo. Error real (5 dic 2026, video de los nudos, 3/10): el mundo se rompía 6 veces
// (espacio, tablero negro, cuarto, noche, día y negro) mientras la referencia pasa todo en el mismo mar.
export const lugarDeEscena = (e) => {
  if (PIEZAS_TEXTO.has(e.pieza)) return 'liso';
  const p = e.props || {};
  if (['MarAtardecer', 'PopaBarco'].includes(e.pieza)) return (p.hora && p.hora !== 'atardecer') ? `mar-${p.hora}` : 'mar';
  if (['ManoCuerda', 'BarcoCorte', 'RadioBarco', 'CurvaHorizonte', 'CorteMar', 'OlaCorte'].includes(e.pieza)) return 'mar';
  if (e.pieza === 'MuelleMarea') return (p.hora && p.hora !== 'atardecer') ? `mar-${p.hora}` : (p.hora ? 'mar' : 'mar-noche');
  if (e.pieza === 'CieloNubes') return (p.hora && p.hora !== 'dia') ? `cielo-${p.hora}` : 'cielo';
  if (e.pieza === 'RelojArena') return p.lugar === 'cubierta' ? 'mar' : (p.lugar || 'camarote');
  if (e.pieza === 'Toma3D') return String(p.toma || '').split('-')[0] || null;
  if (e.pieza === 'Mundo3D') return p.escenario || 'pueblo';
  if (e.pieza === 'MundoCorte') return p.volcan ? 'volcan' : 'subsuelo';
  if (e.pieza === 'PlanetaTierra') return 'espacio';
  if (e.pieza === 'Velocimetro') return 'tablero';
  return null; // pieza sin mundo conocido: no se juzga
};
// Toma de un escenario del mundo: cada momento/uso es otra imagen (popa tirando la tabla ≠ popa contando nudos)
const tomaMundo = (e) => {
  const p = e.props || {};
  if (e.pieza === 'PopaBarco') return `PopaBarco (${p.momento ?? 'corre'})`;
  if (e.pieza === 'OlaCorte') return `OlaCorte (${p.momento ?? 'circulos'}${e.encuadre ? ' cerca' : ''})`;
  if (e.pieza === 'Toma3D') return `Toma3D (${p.toma}${p.efecto ? ' ' + p.efecto : ''})`;
  // mundos armados por props: otra cámara u otro protagonista = otra toma
  if (e.pieza === 'Mundo3D') return `Mundo3D (${p.escenario ?? '-'} ${p.camara ?? 'orbita'} ${(p.personajes || []).map((x) => x.modelo + (x.anim ? ':' + x.anim : '')).join('+')} ${(p.objetos || []).map((x) => x.modelo).join('+')})`;
  if (e.pieza === 'MundoCorte') return `MundoCorte (${JSON.stringify(p.camara ?? null)} ${p.volcan ? 'volcan' : ''})`;
  if (e.pieza === 'EscenaPersonajes') return `EscenaPersonajes (${p.plano ?? ''} ${(p.personajes || []).map((x) => (x.accion || x.pose || '') + (x.camina ? ' camina' : '')).join('+')} ${p.fuga?.movil?.icono ?? ''} ${p.lejos?.icono ?? ''})`;
  if (['BarcoCorte', 'CorteMar'].includes(e.pieza)) return `${e.pieza} (${p.momento ?? '-'}${e.encuadre ? ' cerca' : ''})`;
  if (e.pieza === 'CurvaHorizonte') return `CurvaHorizonte (${p.vista === 'catalejo' ? 'catalejo ' : ''}${p.observador ?? 'playa'}${p.distancia ? ' placa' : ''}${p.alturaTexto ? ' altura' : ''}${p.barco === false ? '' : ` barco ${p.tramo ?? 'todo'}`}${e.encuadre ? ' cerca' : ''})`;
  if (e.pieza === 'MuelleMarea') return `MuelleMarea (${p.marea ?? 'normal'}${p.animales ? ' animales' : ''}${p.charcas ? ' charcas' : ''}${p.luna === 'se-va' ? ' luna se va' : ''}${e.encuadre ? ' cerca' : ''})`;
  if (e.pieza === 'RadioBarco') return `RadioBarco (${p.pantalla ?? 'MAYDAY'}${p.avion ? ' avion' : ''}${(p.banderas || []).length ? ' banderas' : ''}${e.encuadre ? ' cerca' : ''})`;
  // el tamaño del protagonista también es otra toma: barco/avión de cerca (escala ≥ 2) ≠ lejos ≠ sin barco
  const plano = (obj) => (!obj ? 'sin' : (obj.escala ?? 1.6) >= 2 ? 'cerca' : (obj.escala ?? 1.6) <= 0.9 ? 'lejos' : 'medio');
  if (e.pieza === 'MarAtardecer') return `MarAtardecer (${p.titulo ? 'titulo' : p.jalon ? `jalon${p.jalon.aleja ? ' aleja' : ''}` : p.luna === 'se-va' ? 'luna se va' : p.satelite ? 'satelite' : p.bandera ? 'bandera' : `barco ${plano(p.barco)}`})`;
  // cine 2D (historias A/B): cada modo del celular, cada mapa y cada expresión es otra toma
  if (e.pieza === 'EscenaSombra') return `EscenaSombra (${p.modo ?? 'solo'} ${p.pose ?? ''} ${p.frase ?? ''})`;
  if (e.pieza === 'PreguntaRapida') return `PreguntaRapida (${p.numero ?? ''} ${p.pregunta ?? ''})`;
  if (e.pieza === 'MedidorRanking') return `MedidorRanking (${p.mostrar ?? ''} ${p.soloRanking ? 'ranking' : ''})`;
  if (e.pieza === 'CartelNivel') return `CartelNivel (${p.nivel ?? ''} ${p.titulo ?? ''})`;
  if (e.pieza === 'Cine3D') return `Cine3D (${typeof p.camara === 'string' ? p.camara : p.camara?.tipo ?? '-'} ${(p.actores || []).map((a) => a.id + ':' + (a.anim ?? '')).join('+')})`;
  if (e.pieza === 'CelularCine') return `CelularCine (${p.modo ?? 'chat'} ${p.contacto ?? ''} ${p.hora ?? ''})`;
  if (e.pieza === 'MapaNoche') return `MapaNoche (${p.pin ?? 'pregunta'} ${JSON.stringify(p.ruta ?? null)})`;
  if (e.pieza === 'PersonaCine') return `PersonaCine (${p.expresion ?? ''} ${p.sostiene ?? ''})`;
  if (e.pieza === 'CieloNubes') return `CieloNubes (${p.titulo ? 'titulo' : p.letrero ? 'letrero' : p.altura ?? 'alto'} avion ${plano(p.avion)})`;
  return null;
};

// Escenas con poco movimiento propio: más de 2 seguidas = "valle quieto" donde la gente se va
export const esQuieta = (e) => PIEZAS_TEXTO.has(e.pieza) || (e.pieza === 'Objetos' && (e.props?.modo ?? 'centro') === 'centro' && !(e.props?.items || []).some((it) => it?.efecto)) ||
  (e.pieza === 'EscenaPersonajes' && !(e.props?.personajes || []).some((p) => p?.camina || p?.caminando || p?.accion || ['saludar', 'celebrar', 'sorpresa', 'levantar'].includes(p?.pose)));

// Cuántas cosas nuevas trae una escena (base 10: algo nuevo cada ~1 s)
const novedadesPropias = (e) => {
  const p = e?.props || {};
  const rot = p.rotulo ? 1 : 0;
  if (e?.pieza === 'CelularCine') return rot + ({ chat: (p.mensajes || []).length, llamada: 3, ubicacion: 1 + (p.nota ? 1 : 0), marcar: String(p.numero ?? '911').length, notificacion: 1 }[p.modo ?? 'chat'] ?? 0);
  if (e?.pieza === 'MapaNoche') return rot + 2 + (p.carro === false ? 0 : 1);
  if (e?.pieza === 'PersonaCine') return rot + (p.sostiene ? 1 : 0);
  if (e?.pieza === 'EleccionAB') return 3;
  if (e?.pieza === 'PantallaDividida') return 3 + (p.arriba?.dato ? 1 : 0) + (p.abajo?.dato ? 1 : 0);
  if (e?.pieza === 'EscenaSombra') return (p.frase || '').split(/\s+/).length + ({ multitud: 3, escalera: 6, circulo: 3, meta: 2 }[p.modo] ?? 1);
  if (e?.pieza === 'PreguntaRapida') return 3 + Math.ceil(p.segundos ?? 3);
  if (e?.pieza === 'CartelNivel') return 2 + (p.reglas || []).length;
  if (e?.pieza === 'SigueElVaso') return 3 + (p.cambios ?? 8);
  if (e?.pieza === 'MedidorRanking') return typeof p.mostrar === 'number' ? 4 : (p.items || []).length * 3;
  if (e?.pieza === 'Cine3D') return rot + (p.actores || []).reduce((n, a) => n + 1 + (a.ir ? 1 : 0) + (a.anim_final ? 1 : 0) + (a.acciones || []).length, 0) + (p.tomas || []).length;
  if (e?.pieza === 'AcertijoReglas') return (p.filas || []).length * 2;
  if (e?.pieza === 'CuentaRegresiva') return Math.min(5, p.segundos ?? 5) + (p.pista ? 1 : 0);
  if (e?.pieza === 'RespondeComentario') return 2 + (p.cartel ? 1 : 0);
  return 0;
};
export const novedadesDe = (e) => 1 + novedadesPropias(e) + (Array.isArray(e?.tomas) ? e.tomas.length : 0) + (Array.isArray(e?.apariciones) ? e.apariciones.length : 0) + (Array.isArray(e?.stickers) ? e.stickers.length : 0);
// Escena viva: al menos una novedad cada ~2.2 s
const esViva = (e) => novedadesDe(e) >= 2 && ((e?.narracion || '').split(/\s+/).filter(Boolean).length / 2.7) / novedadesDe(e) <= 2.2;

export const LIMITES = {
  palabrasEstatica: 11, // ~4 s: más que eso con una pieza quieta aburre
  palabrasDinamica: 16, // ~6 s para piezas con movimiento propio
  palabrasGancho: 18, // base 10 (6 dic): la primera pregunta dura ≤5 s y tiene 14-17 palabras
  maxPorcentajeTexto: 0.35,
  minPorcentajeVisual: 0.5,
  maxRepeticionesSeguidas: 2,
  minPiezasDistintas: 3,
  minPorcentajeMuestra: 0.4, // escenas que enseñan la cosa (no el monito, no el pizarrón, no texto)
  maxPorcentajePresentador: 0.25, // monito + pizarrón
  minPiezasCorto: 5, // tipos de pieza distintos en un video corto
};

// El monito y el pizarrón PRESENTAN (hablan, escriben): no cuentan como "mostrar la cosa"
export const PIEZAS_PRESENTADOR = new Set(['MascotaHabla', 'PizarronClase']);
// Piezas que ENSEÑAN la cosa de la que se habla (objeto, animal, lugar, gente haciendo algo)
export const PIEZAS_MUESTRAN = new Set(['EscenaSombra', 'PreguntaRapida', 'CartelNivel', 'SigueElVaso', 'MedidorRanking', 'CelularCine', 'MapaNoche', 'PersonaCine', 'EleccionAB', 'PantallaDividida', 'Toma3D', 'OlaCorte', 'MuelleMarea', 'BarcoCorte', 'RadioBarco', 'CurvaHorizonte', 'CorteMar', 'CieloNubes', 'PopaBarco', 'MarAtardecer', 'RelojArena', 'PlanetaTierra', 'Velocimetro', 'ManoCuerda', 'Objetos', 'FichaEspecie', 'Microbios', 'CorteTierra', 'Recorrido', 'DiagramaCenital', 'MundoCorte',
  'MundoIso', 'Mundo3D', 'Cine3D', 'EscenaPersonajes', 'VinetaComic', 'MapaNoticia', 'Producto', 'QuePrefieres', 'EscenaMonitos', 'PhoneTilt',
  'MockupWhatsApp', 'EdificioSilueta', 'ClipJuego']);

const limpio = (s) => String(s ?? '').replace(/\*/g, '');
export const palabras = (s) => limpio(s).split(/\s+/).filter(Boolean);
const norm = (s) => limpio(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]/g, ' ').split(/\s+/).filter((w) => w.length > 2);

/** Qué tanto del texto en pantalla repite la narración (0 a 1). */
export const repeticion = (textoPantalla, narracion) => {
  const a = norm(textoPantalla);
  if (a.length < 4) return 0;
  const b = new Set(norm(narracion));
  return a.filter((w) => b.has(w)).length / a.length;
};

// Para textos cortos: qué parte de sus palabras (aunque sean cortas) dice la voz
const repeticionSimple = (t, narracion) => {
  const a = limpio(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9ñ]+/).filter(Boolean);
  const b = new Set(limpio(narracion).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9ñ]+/).filter(Boolean));
  return a.length ? a.filter((w) => b.has(w)).length / a.length : 0;
};

// Textos que se ven en pantalla dentro de las props (los largos son los peligrosos)
const textosEnPantalla = (props = {}) => [
  ...['frase', 'titulo', 'texto', 'subtitulo', 'cita', 'declaracion', 'mensaje'].map((k) => props[k]),
  ...(Array.isArray(props.items) ? props.items.map((it) => it?.texto) : []),
  props.globo?.texto,
].filter((v) => typeof v === 'string');

// Todos los íconos pedidos en una escena
const iconosDe = (v, out = []) => {
  if (Array.isArray(v)) v.forEach((x) => iconosDe(x, out));
  else if (v && typeof v === 'object') {
    if (typeof v.icono === 'string') out.push(v.icono);
    Object.values(v).forEach((x) => iconosDe(x, out));
  }
  return out;
};

export const revisarReglas = (guion, { duracion = 'corto', estilo = guion.estilo } = {}) => {
  const fallas = [];
  const escenas = guion.escenas || [];
  const falla = (regla, detalle, escena, grave = true) => fallas.push({ regla, detalle, ...(escena ? { escena } : {}), grave });

  if (!escenas.length) return { puntaje: 0, aprobado: false, fallas: [{ regla: 'vacio', detalle: 'El guion no tiene escenas.', grave: true }] };

  // 0. Idioma: en un video en inglés no puede ir ni una palabra en español (ver INGLES.md)
  // Las reglas sirven para los dos idiomas: lo que detectan palabras de la voz trae su versión en inglés.
  const ingles = idiomaDelGuion(guion) === 'en';
  // mensajes en inglés si el guion es en inglés (el director en inglés no debe ver ejemplos en español) o si es el kit en inglés
  const T = (es, en) => (KIT_EN || ingles ? en : es);
  if (ingles) {
    for (const h of espanolEnGuion(guion).slice(0, 8)) falla('idioma-mezclado', `Spanish in an English video: "${h.palabra}" (${h.motivo}) at ${h.donde}: "${h.texto}". Rewrite it in natural English; only if the topic truly needs that Spanish word, add it to "espanolPermitido".`, Number(String(h.donde).match(/escena (\d+)/)?.[1]) || undefined);
  }

  // 1. Gancho: la primera escena es corta, fuerte y con énfasis
  const g = escenas[0];
  if (palabras(g.narracion).length > LIMITES.palabrasGancho) falla('gancho-largo', T(`El gancho tiene ${palabras(g.narracion).length} palabras; máximo ${LIMITES.palabrasGancho}. Debe pegar en menos de 3 segundos.`, `The hook has ${palabras(g.narracion).length} words; max ${LIMITES.palabrasGancho}. It has to land in under 3 seconds.`), 1);
  if (!/\*/.test(g.narracion || '')) falla('gancho-sin-enfasis', T('El gancho no marca ninguna palabra con *asteriscos*.', 'The hook doesn\'t mark any word with *asterisks*.'), 1, false);
  if (PIEZAS_TEXTO.has(g.pieza) && escenas.length > 1 && PIEZAS_TEXTO.has(escenas[1].pieza)) falla('gancho-solo-texto', T('Las dos primeras escenas son solo texto: el gancho necesita una imagen que llame la atención.', 'The first two scenes are text only: the hook needs an eye-catching image.'), 1);

  // 2. Escenas cortas (el director automático parte las largas, pero el guion ya debería venir corto)
  escenas.forEach((e, i) => {
    const n = palabras(e.narracion).length;
    const max = PIEZAS_DINAMICAS.has(e.pieza) ? LIMITES.palabrasDinamica : LIMITES.palabrasEstatica;
    if (esViva(e)) return; // con apariciones/tomas cada ~2 s una escena larga NO se ve quieta (base 10: tomas de 7-22 s)
    if (n > max + 6) falla('escena-larga', T(`${n} palabras con la pieza ${e.pieza} (máximo ${max}). Pártela en dos escenas con imágenes distintas.`, `${n} words with the piece ${e.pieza} (max ${max}). Split it into two scenes with different images.`), i + 1);
    else if (n > max) falla('escena-larga', T(`${n} palabras con la pieza ${e.pieza} (máximo ${max}).`, `${n} words with the piece ${e.pieza} (max ${max}).`), i + 1, false);
    if (n < 2) falla('escena-vacia', T('La narración es demasiado corta.', 'The narration is too short.'), i + 1, false);
  });

  // 3. Duración total
  const totalPalabras = escenas.reduce((s, e) => s + palabras(e.narracion).length, 0);
  // Cada escena dura lo que tarda la voz o su duracionMinima (retos: la bomba/los vasos corren en silencio)
  const segundos = escenas.reduce((s, e) => s + Math.max(e.duracionMinima || 0, palabras(e.narracion).length / PALABRAS_POR_SEGUNDO), 0);
  const rango = { corto: [20, 62], medio: [40, 100], largo: [70, 125] }[duracion] || [20, 62]; // base 10: 39-102 s
  // YouTube largo (horizontal): de 30 s (pedazo de prueba) a 20 min
  if (guion.orientacion === 'horizontal' ? segundos > 1200 : segundos < rango[0] || segundos > rango[1]) falla('duracion', T(`Dura ~${Math.round(segundos)} s; para "${duracion}" debe estar entre ${rango[0]} y ${rango[1]} s.`, `It runs ~${Math.round(segundos)} s; a ${({ corto: 'short', medio: 'medium', largo: 'long' })[duracion] || duracion} video should be between ${rango[0]} and ${rango[1]} s.`), undefined, segundos > rango[1] + 15 || segundos < rango[0] - 8);

  // 4. Variedad de tomas. En los mundos 3D cada cámara cuenta como toma distinta (un solo escenario con
  // tomas de lado, desde arriba y de detalle se ve variado, como los videos de "caricatura 3D").
  const camaraDe = (c) => (typeof c === 'string' ? c : c?.tipo);
  // En escenas con personajes, cada lugar/plano/encuadre es otra toma (así se cuentan las historias de caricatura)
  const tomaPersonajes = (e) => e.pieza === 'EscenaPersonajes' && e.props?.lugar ? `${e.pieza} (${e.props.lugar}${e.props.plano === 'abierto' ? ' abierto' : ''}${e.encuadre?.tipo ? ` ${e.encuadre.tipo}` : ''})` : null;
  // En anuncios de producto cada modo (heroe, beneficios, precio...) es otra toma
  const tomaProducto = (e) => (e.pieza === 'Producto' ? `Producto (${e.props?.modo ?? 'heroe'})` : null);
  const ids = escenas.map((e) => tomaMundo(e) ?? tomaProducto(e) ?? (TOMAS_POR_CAMARA.has(e.pieza) && camaraDe(e.props?.camara) ? `${e.pieza} (${camaraDe(e.props.camara)})` : tomaPersonajes(e) ?? (e.encuadre?.tipo ? `${e.pieza} (${e.encuadre.tipo})` : e.pieza)))
    .map((x, i) => (esViva(escenas[i]) ? `${x} #${i + 1}` : x)); // escena viva (algo nuevo cada ~2 s) = otra toma aunque sea la misma pieza
  const distintas = new Set(ids).size;
  const monitos = escenas.filter((e) => e.pieza === 'EscenaMonitos').length > escenas.length / 2; // video largo de monitos: la variedad la dan fondo, plano y personajes
  if (!monitos && distintas < Math.min(LIMITES.minPiezasDistintas + 1, Math.ceil(escenas.length / 2.5))) falla('poca-variedad', T(`Solo usa ${distintas} piezas distintas en ${escenas.length} escenas.`, `It only uses ${distintas} different pieces in ${escenas.length} scenes.`));
  for (let i = 0; i + LIMITES.maxRepeticionesSeguidas < ids.length; i++) {
    const tramo = ids.slice(i, i + LIMITES.maxRepeticionesSeguidas + 1);
    if (tramo.every((x) => x === tramo[0]) && !PIEZAS_DINAMICAS.has(tramo[0])) { falla('repetida', T(`${tramo[0]} ${tramo.length} veces seguidas.`, `${tramo[0]} ${tramo.length} times in a row.`), i + 1); break; }
  }

  // 4b. La misma pieza en demasiadas escenas o muchas seguidas (aunque tenga movimiento propio)
  const conteo = {};
  ids.forEach((x) => { conteo[x] = (conteo[x] || 0) + 1; });
  // en los videos largos de monitos casi todo es la misma pieza a propósito (cambian fondo, plano y personajes)
  for (const [id, n] of Object.entries(conteo)) if (escenas.length >= 6 && n / escenas.length > 0.4 && id !== 'EscenaMonitos') falla('pieza-dominante', T(`${id} está en ${n} de ${escenas.length} escenas: se ve repetido. Alterna con otras tomas (primer plano, objeto, mapa, personaje).`, `${id} is in ${n} of ${escenas.length} scenes: it looks repetitive. Mix in other shots (close-up, object, map, character).`));
  // la misma pieza sin personajes dos veces seguidas con el mismo fondo se ve igual (error real: dos lupas de levaduras, 9 s)
  for (let i = 0; i + 1 < escenas.length; i++) {
    const [a, b] = [escenas[i], escenas[i + 1]];
    if (a.pieza === b.pieza && ['Microbios', 'Objetos', 'Dato', 'TextoCinetico', 'DiagramaCenital'].includes(a.pieza) && (a.props?.dentro ?? a.props?.modo) === (b.props?.dentro ?? b.props?.modo)) { falla('misma-toma', T(`Escenas ${i + 1} y ${i + 2} son la misma imagen (${a.pieza}): cambia una por otra pieza o por una cara.`, `Scenes ${i + 1} and ${i + 2} are the same image (${a.pieza}): swap one for another piece or a face.`), i + 2, false); break; }
  }
  for (let i = 0; i + 2 < ids.length; i++) if (ids[i] === ids[i + 1] && ids[i] === ids[i + 2] && PIEZAS_DINAMICAS.has(ids[i]) && ids[i] !== 'EscenaMonitos') { falla('repetida', T(`${ids[i]} 3 veces seguidas: intercala otra toma.`, `${ids[i]} 3 times in a row: put another shot in between.`), i + 1, false); break; }

  // 4c. Valle quieto: 3 o más escenas seguidas casi sin movimiento propio
  for (let i = 0; i + 2 < escenas.length; i++) {
    if ([0, 1, 2].every((k) => esQuieta(escenas[i + k]) && !esViva(escenas[i + k]))) { falla('valle-quieto', T(`Escenas ${i + 1} a ${i + 3} casi no se mueven (texto, objeto suelto o personas paradas). Mete un lugar, una acción o personajes caminando.`, `Scenes ${i + 1} to ${i + 3} barely move (text, a lone object or people standing still). Add a place, an action or characters walking.`), i + 1); break; }
  }

  // 4d. La voz dice una cifra de pisos/niveles y la pantalla dibuja otra
  escenas.forEach((e, i) => {
    const m = limpio(e.narracion).match(/(\d+)\s+(pisos|niveles|plantas|floors|levels|stories|storeys)/i);
    if (m && typeof e.props?.niveles === 'number' && Number(m[1]) !== e.props.niveles) falla('cifra-contradice', T(`La voz dice "${m[0]}" pero la escena dibuja ${e.props.niveles} niveles.`, `The voice says "${m[0]}" but the scene draws ${e.props.niveles} levels.`), i + 1);
  });

  // 4e. MOSTRAR LA COSA (error real 2 dic 2026: 9 videos de datos curiosos con monito + pizarrón + listas; en el del pulpo nunca
  // salió un pulpo y en el del teclado nunca salió un teclado). El monito y el pizarrón PRESENTAN, no muestran.
  if (guion.orientacion !== 'horizontal' && escenas.length >= 6) {
    const muestra = (e) => PIEZAS_MUESTRAN.has(e.pieza) || (e.pieza === 'PizarronClase' && (e.props?.items || e.props?.objetos || e.props?.icono));
    const pctMuestra = escenas.filter(muestra).length / escenas.length;
    if (pctMuestra < LIMITES.minPorcentajeMuestra) falla('no-muestra', T(`Solo ${Math.round(pctMuestra * 100)}% de las escenas MUESTRAN la cosa de la que se habla (mínimo ${LIMITES.minPorcentajeMuestra * 100}%). El monito, el pizarrón, las listas y los números no cuentan: usa Objetos, FichaEspecie, Microbios, mapas, mundos o personajes haciendo algo.`, `Only ${Math.round(pctMuestra * 100)}% of the scenes SHOW the thing being talked about (min ${LIMITES.minPorcentajeMuestra * 100}%). The mascot, the board, lists and numbers don't count: use Objetos, FichaEspecie, Microbios, maps, worlds or characters doing something.`));
    const pctPresentador = escenas.filter((e) => PIEZAS_PRESENTADOR.has(e.pieza)).length / escenas.length;
    if (pctPresentador > LIMITES.maxPorcentajePresentador) falla('mucho-presentador', T(`${Math.round(pctPresentador * 100)}% de las escenas son el monito o el pizarrón (máximo ${LIMITES.maxPorcentajePresentador * 100}%). Se ve como el mismo video de siempre.`, `${Math.round(pctPresentador * 100)}% of the scenes are the mascot or the board (max ${LIMITES.maxPorcentajePresentador * 100}%). It looks like the same video as always.`));
    // con un solo mundo (guion.lugar) la variedad la dan las tomas, no las piezas: cambiar de pieza rompería el mundo
    const enMundo = guion.lugar && (escenas.some((e) => lugarDeEscena(e) === guion.lugar) || escenas.every((e) => e.props?.lugar === guion.lugar));
    // historias con personajes (7 dic, Marcelo): cada lugar dibujado cuenta como otra toma; obligar a 5 piezas metía diapositivas
    const conPersonajes = escenas.filter((e) => e.pieza === 'EscenaPersonajes').length >= escenas.length * 0.5 || ['cine2d', 'cine3d', 'retos', 'sombra'].includes(guion.estilo);
    const tipos = enMundo || conPersonajes ? new Set(ids).size : new Set(escenas.map((e) => e.pieza)).size;
    if (!monitos && tipos < LIMITES.minPiezasCorto) falla('poca-variedad', T(`Solo usa ${tipos} piezas distintas (mínimo ${LIMITES.minPiezasCorto}). Cada video debe verse distinto al anterior.`, `It only uses ${tipos} different pieces (min ${LIMITES.minPiezasCorto}). Each video should look different from the last.`));
    // el protagonista (pulpo, teclado, Tierra…) tiene que aparecer: guion.protagonista = ['pulpo'] o se busca en el título
    const prot = (guion.protagonista || []).map((p) => String(p).toLowerCase());
    if (prot.length) {
      const sale = escenas.some((e) => (e.pieza + ' ' + JSON.stringify([e.props || {}, e.apariciones || []])).toLowerCase().match(new RegExp(prot.map((p) => p.replace(/[^a-z0-9ñáéíóú ]/g, '')).join('|'))));
      if (!sale) falla('sin-protagonista', T(`Nunca se ve el protagonista (${prot.join(', ')}). Ponlo en pantalla (ícono en Objetos o FichaEspecie).`, `The main subject (${prot.join(', ')}) never appears. Put it on screen (icon in Objetos or FichaEspecie).`));
    } else falla('sin-protagonista', T('Falta "protagonista" en el guion: la cosa de la que trata el video (ej. ["pulpo"]), para revisar que salga en pantalla.', 'Missing "protagonista" in the script: what the video is about (e.g. ["octopus"]), to check it appears on screen.'), undefined, false);
  }

  // Fondos que no combinan con el estilo (7 dic, Marcelo): en un video de animación no va un fondo de IA o de foto
  // (se nota la mezcla, como en horizonte y luna). Catálogo y tipos en contenido/biblioteca/fondos.json.
  try {
    const catFondos = JSON.parse(fs.readFileSync(new URL('../../contenido/biblioteca/fondos.json', import.meta.url), 'utf8'));
    if ((catFondos.estilosEstrictos || []).includes(guion.estilo)) {
      const malas = escenas.map((e, i) => ({ e, i })).filter(({ e }) => e?.props?.fondoIA);
      for (const { e, i } of malas.slice(0, 3)) falla('fondo-no-combina', T(`Fondo de IA ("${e.props.fondoIA}") en un video de animación "${guion.estilo}": usa un lugar dibujado ("lugar") del mismo trazo. Lista en contenido/biblioteca/fondos.json.`, `AI background ("${e.props.fondoIA}") in an animated "${guion.estilo}" video: use a drawn place ("lugar") in the same style. List in contenido/biblioteca/fondos.json.`), i + 1, true);
    }
  } catch { /* sin catálogo de fondos */ }

  // 4e-bis. UN SOLO MUNDO: si el guion dice dónde pasa ("lugar") y hay escenarios de ese lugar, ninguna escena se sale
  // (espacio, tablero negro, cuarto, otra hora, fondo liso). Los satélites/GPS se dibujan en el cielo del mismo mundo.
  if (guion.lugar && escenas.some((e) => lugarDeEscena(e) === guion.lugar)) {
    const rotas = escenas.map((e, i) => ({ i, l: lugarDeEscena(e) })).filter((x) => x.l && x.l !== guion.lugar);
    for (const r of rotas.slice(0, 4)) falla('lugar-roto', T(`La escena se sale del mundo del video (${r.l === 'liso' ? 'fondo liso de solo texto' : r.l} en vez de "${guion.lugar}"). Cuéntalo dentro del mismo lugar: otra toma, un objeto o un número dentro de la escena.`, `The scene leaves the video's world (${r.l === 'liso' ? 'plain text background' : r.l} instead of "${guion.lugar}"). Tell it inside the same place: another shot, an object or a number inside the scene.`), r.i + 1, rotas.length > 1);
  }

  // 4e-sinlugar. Video que explica algo SIN "lugar" (error real, lote 5 del 6 dic: 9 de 10 guiones sin mundo, cada escena con
  // otro fondo y otra plantilla; calificaciones de 2 a 5). Lo que explica pasa en UN mundo (ver CLAUDE.md, video de los nudos).
  if (!guion.lugar && /^¿?\s*(por qu[eé]|c[oó]mo|qu[eé] pasar[ií]a|qu[eé] tan)/i.test(guion.titulo || '')) {
    falla('sin-lugar', T('El video explica algo pero no tiene "lugar": cada escena sale en otro fondo y se ve como plantillas sueltas. Pon "lugar" y cuenta todo dentro de ese mundo (otras tomas del mismo lugar, objetos y números dentro de la escena).', 'The video explains something but has no "lugar": every scene looks like a loose template. Set "lugar" and tell everything inside that world.'), 1, true);
  }

  // 4e-mec. Explica "por qué / cómo / qué pasaría" con puro paisaje (error real, lote del 5 dic: 5 videos del mar con el mismo
  // barco 30 s, aprobados por reglas y vacíos de verdad): mínimo 2 escenas que ENSEÑEN el mecanismo (no el escenario base).
  if (guion.lugar && /^¿?\s*(por qu[eé]|c[oó]mo|qu[eé] pasar[ií]a)/i.test(guion.titulo || '')) {
    const BASE = new Set(['MarAtardecer', 'CieloNubes']);
    const mec = escenas.filter((e) => !BASE.has(e.pieza)).length;
    if (mec < 2) falla('sin-mecanismo', T(`El video explica algo pero solo ${mec} escena(s) lo enseñan; el resto es paisaje. Mínimo 2 escenas con el mecanismo (corte, primer plano, objeto en acción). Si no existe la pieza, va a piezas-faltantes.`, `The video explains something but only ${mec} scene(s) show it; the rest is scenery. At least 2 scenes showing the mechanism. If the piece doesn't exist, it goes to missing pieces.`), 1, true);
  }

  // 4e-gancho. Abrir con la toma general del mundo cuando el video explica algo (error real, lote del mar: 4 de 5 abrían con el
  // mismo galeón). Los primeros segundos van con la escena de mecanismo más viva.
  if (guion.lugar && /^¿?\s*(por qu[eé]|c[oó]mo|qu[eé] pasar[ií]a|qu[eé] tan)/i.test(guion.titulo || '') && ['MarAtardecer', 'CieloNubes'].includes(escenas[0]?.pieza) && escenas[0]?.props?.luna !== 'se-va' && !escenas[0]?.props?.jalon && !escenas[0]?.props?.avion?.cara && !escenas[0]?.props?.caraLuna) {
    falla('gancho-generico', T('El gancho abre con el paisaje general del mundo. Abre con la escena de mecanismo más viva (corte, primer plano, objeto en acción).', 'The hook opens on the generic scenery. Open on the most alive mechanism scene.'), 1, true);
  }
  // 4e-quieta. Misma toma (pieza + encuadre) varias escenas seguidas = 7-12 s sin cambiar de imagen (error real, lote del mar)
  {
    const clave = (e) => (esViva(e) ? `viva-${escenas.indexOf(e)}` : (tomaMundo(e) ?? e.pieza) + JSON.stringify(e.encuadre ?? null));
    let i0 = 0;
    for (let i = 1; i <= escenas.length; i++) {
      if (i < escenas.length && clave(escenas[i]) === clave(escenas[i0])) continue;
      const pal = escenas.slice(i0, i).reduce((s, e) => s + palabras(e.narracion || '').length, 0);
      if (i - i0 >= 2 && pal > 20) falla('toma-quieta', T(`Escenas ${i0 + 1}-${i}: la misma toma (${escenas[i0].pieza}) unos ${Math.round(pal / 2.7)} s seguidos. Cambia de encuadre ("encuadre") u otra toma cada ~4 s.`, `Scenes ${i0 + 1}-${i}: the same shot (${escenas[i0].pieza}) for about ${Math.round(pal / 2.7)} s. Change framing or shot every ~4 s.`), i0 + 1, true);
      i0 = i;
    }
  }

  // 4e-hora. La voz habla del atardecer o de la noche y el dibujo es de mediodía (cielo azul, 7 dic).
  escenas.forEach((e, i) => {
    if (e.pieza !== 'EscenaPersonajes' || !e.props?.lugar || ['salon', 'cocina', 'recamara', 'cabina', 'noche'].includes(e.props.lugar)) return;
    const n = (e.narracion || '').toLowerCase();
    const pide = /atardecer|puesta de sol|sunset|anochec/.test(n) ? 'tarde' : /\bde noche\b|\bat night\b/.test(n) ? 'noche' : null;
    if (pide && e.props.hora !== pide && !(pide === 'tarde' && e.props.hora === 'noche'))
      falla('hora-no-cuadra', T(`Escena ${i + 1}: la voz habla de ${pide === 'tarde' ? 'atardecer' : 'noche'} pero el lugar está de día. Pon "hora": "${pide}".`, `Scene ${i + 1}: the voice talks about ${pide === 'tarde' ? 'sunset' : 'night'} but the place is in daylight. Set "hora": "${pide}".`), i + 1, true);
  });

  // 4e-pizarrón (7 dic, Marcelo: "es el mismo pizarrón"): el salón de clases solo para temas de escuela, máximo 2 escenas
  {
    const enSalon = escenas.filter((e) => e.pieza === 'EscenaPersonajes' && e.props?.lugar === 'salon').length;
    if (enSalon >= 3) falla('mucho-salon', T(`${enSalon} escenas en el salón (pizarrón): se ve siempre igual. Usa ciudad, pueblo, azotea, cocina, playa… y el salón solo si el tema es de escuela.`, `${enSalon} scenes in the classroom: it always looks the same. Use other places.`), undefined, true);
  }

  // 4e-cuatro. Pocas novedades (base 10, 6 dic: algo nuevo cada 1-1.5 s; el largo de la toma NO importa si van entrando cosas).
  // Novedades de una escena = la escena misma + sus "tomas" (corte o viaje) + "apariciones" + stickers. Más de 2.2 s por novedad = flojo.
  {
    const flojas = escenas.map((e, i) => ({ i, seg: palabras(e.narracion || '').length / PALABRAS_POR_SEGUNDO, n: novedadesDe(e) }))
      .filter((x) => x.seg / x.n > 2.2 && x.seg > 2.5);
    if (flojas.length) falla('pocas-novedades', T(`${flojas.length} escena(s) con menos de una cosa nueva cada 2 s (escenas ${flojas.map((x) => x.i + 1).join(', ')}). Agrega "apariciones" (algo que entra en una palabra) o "tomas" (corte o viaje de cámara a otro objeto).`, `${flojas.length} scene(s) with less than one new thing every 2 s (scenes ${flojas.map((x) => x.i + 1).join(', ')}). Add "apariciones" (something that enters on a word) or "tomas" (cut or camera travel).`), flojas[0].i + 1, flojas.length >= 3 || process.env.REGLA_RITMO === 'grave');
  }

  // 4e-giros. Un giro cada 15-25 s (base 10, 6 dic). Giro = "pero", "y aun así", "el problema", ~tildes~ o "giro" en la escena.
  {
    const GIRO = /\b(pero|aun as[ií]|sin embargo|el problema|en realidad|resulta que|lo raro|but|and yet|however|the catch|turns out|actually)\b|~/i;
    let t = 0, ultimo = 0, peor = 0, donde = 1;
    escenas.forEach((e, i) => {
      if (e.giro || GIRO.test(e.narracion || '')) { if (t - ultimo > peor) { peor = t - ultimo; donde = i + 1; } ultimo = t; }
      t += palabras(e.narracion || '').length / PALABRAS_POR_SEGUNDO;
    });
    if (t - ultimo > peor) { peor = t - ultimo; donde = escenas.length; }
    if (t > 25 && peor > 26) falla('sin-giros', T(`Pasan ~${Math.round(peor)} s sin un giro (hasta la escena ${donde}). Los videos 10 meten uno cada 15-25 s: "pero…", "y aun así…", un dato que cambia todo (marca la palabra con ~tildes~).`, `~${Math.round(peor)} s go by without a twist (up to scene ${donde}). 10/10 videos add one every 15-25 s: "but…", "and yet…", a fact that flips everything (mark the word with ~tildes~).`), donde, false);
  }

  // 4e-elenco. Historias con personas: el protagonista va en "elenco" (guion) para que salga SIEMPRE igual (base 10: mismo diseño en 70-90% de las tomas)
  if (escenas.filter((e) => e.pieza === 'EscenaPersonajes').length >= 3 && !guion.elenco) falla('sin-elenco', T('Hay 3 o más escenas con personajes y no hay "elenco": define al protagonista una vez en el guion ("elenco": {"lalo": {...}}) y en cada escena usa {"elenco": "lalo", "pose": …} para que siempre se vea igual.', 'There are 3+ scenes with characters and no "elenco": define the hero once in the script ("elenco": {"lalo": {...}}) and in each scene use {"elenco": "lalo", "pose": …} so they always look the same.'), 1, false);

  // 4e-ter. Números flotando en el mar vacío (error real, nudos v1): en un mundo, los números van dentro de objetos
  escenas.forEach((e, i) => {
    if (guion.lugar && e.pieza === 'MarAtardecer' && (e.props?.etiquetas || []).length) falla('numero-flotando', T('Números flotando sobre el mar: ponlos dentro de un objeto (banderín, placa de PopaBarco, marca en la cuerda, reloj).', 'Numbers floating over the sea: put them inside an object (pennant, PopaBarco plaque, rope mark, clock).'), i + 1, false);
  });

  // 4e-relleno. El paisaje base como relleno (error real, mar v3, 5 dic): cada vez que la voz decía algo abstracto (tiempo,
  // historia, "en todo el mundo", una cifra) salía el mismo galeón quieto. En medio del video, el escenario base solo va si la
  // narración habla de lo que se ve ahí (barco/vela, avión/nube) o si la escena trae su propio evento (jalón, Luna que se va...).
  if (guion.lugar) escenas.forEach((e, i) => {
    if (i === 0 || i === escenas.length - 1) return;
    const p = e.props || {};
    if (p.jalon || p.luna === 'se-va' || p.satelite || p.bandera || p.titulo || p.nube?.cara || p.avion?.cara || p.caraLuna) return; // con protagonista con cara la escena ya muestra algo
    const n = (e.narracion || '').toLowerCase();
    const relleno = (e.pieza === 'MarAtardecer' && !/barco|vela|gale[oó]n|ship|sail|boat/.test(n)) || (e.pieza === 'CieloNubes' && !/avi[oó]n|nube|cielo|plane|cloud|sky/.test(n));
    if (relleno) falla('paisaje-relleno', T(`El paisaje de siempre (${e.pieza}) tapa lo que dice la voz: "${(e.narracion || '').slice(0, 60)}". Muestra eso (otra toma con un objeto, una placa, el evento) o, si no existe la pieza, va a piezas-faltantes.`, `The usual scenery (${e.pieza}) covers what the voice says. Show it (another shot with an object, a plaque, the event) or, if the piece doesn't exist, it goes to missing pieces.`), i + 1, true);
  });
  // 4e-cifra. Cifras que solo viven en el subtítulo (error real, mar v3: 384,000 km, 3.8 cm, 5 km): en un mundo, cada número de la
  // voz tiene que estar dentro de un objeto de la escena (placa, regla, pantalla, banderín). El gancho y el cierre no cuentan.
  if (guion.lugar) escenas.forEach((e, i) => {
    if (i === 0 || i === escenas.length - 1) return;
    const nums = ((e.narracion || '').match(/\d[\d.,]*/g) || []).map((x) => x.replace(/[.,]/g, '')).filter((x) => x.length >= 2 || Number(x) > 3);
    if (!nums.length) return;
    const enEscena = JSON.stringify([e.props || {}, e.apariciones || []]).replace(/[.,]/g, ''); // las apariciones (cifras en píldora/objeto) también cuentan
    const faltan = nums.filter((x) => !enEscena.includes(x));
    if (faltan.length) falla('cifra-sin-objeto', T(`La voz dice ${faltan.join(', ')} pero en la escena no hay ningún objeto con ese número (solo queda en el subtítulo). Ponlo en una placa, regla, pantalla o banderín de la toma.`, `The voice says ${faltan.join(', ')} but no object in the scene shows it. Put it on a plaque, ruler, screen or pennant.`), i + 1, true);
  });

  // 4e-cuater. Título de cierre largo: se arma mientras la voz dice el CTA y nadie puede leer las dos cosas (nudos v4)
  const ultimaE = escenas[escenas.length - 1];
  if (ultimaE?.props?.titulo?.texto && palabras(ultimaE.props.titulo.texto).length > 5) falla('titulo-cierre-largo', T(`El título del cierre tiene ${palabras(ultimaE.props.titulo.texto).length} palabras y compite con el subtítulo del CTA: máximo 5.`, `The closing title has ${palabras(ultimaE.props.titulo.texto).length} words and competes with the CTA caption: max 5.`), escenas.length, false);

  // 4f. Viñetas sin personajes = cuadros de color vacíos (error real 2 dic 2026: "Coche negro al sol" salió como un cuadro gris)
  escenas.forEach((e, i) => {
    if (e.pieza === 'VinetaComic' && (e.props?.vinetas || []).some((v) => !(v?.personajes || []).length)) falla('vineta-vacia', T('Una viñeta no tiene personajes: sale como un cuadro de color vacío. Cada viñeta necesita al menos una persona haciendo algo; para mostrar objetos usa Objetos.', 'A comic panel has no characters: it renders as an empty color box. Every panel needs at least one person doing something; to show objects use Objetos.'), i + 1);
  });

  // 5. Riesgo de "presentación de diapositivas": mucho texto, poca imagen
  const pctTexto = ids.filter((x) => PIEZAS_TEXTO.has(x)).length / ids.length;
  const pctVisual = escenas.map((e) => e.pieza).filter((x) => PIEZAS_VISUALES.has(x)).length / ids.length;
  if (pctTexto > LIMITES.maxPorcentajeTexto) falla('mucho-texto', T(`${Math.round(pctTexto * 100)}% de las escenas son solo texto o números (máximo ${LIMITES.maxPorcentajeTexto * 100}%). Muestra el lugar, el objeto o la acción.`, `${Math.round(pctTexto * 100)}% of the scenes are only text or numbers (max ${LIMITES.maxPorcentajeTexto * 100}%). Show the place, the object or the action.`));
  if (pctVisual < LIMITES.minPorcentajeVisual) falla('poca-imagen', T(`Solo ${Math.round(pctVisual * 100)}% de las escenas muestran algo concreto (mínimo ${LIMITES.minPorcentajeVisual * 100}%).`, `Only ${Math.round(pctVisual * 100)}% of the scenes show something concrete (min ${LIMITES.minPorcentajeVisual * 100}%).`));

  // 6. El texto en pantalla NO repite lo que dice la voz (EscenaSombra: el texto que se arma ES la voz; ese estilo va sin subtítulos)
  escenas.forEach((e, i) => {
    if (e.pieza === 'EscenaSombra') return;
    for (const t of textosEnPantalla(e.props)) {
      const r = repeticion(t, e.narracion);
      // también los rótulos de Objetos y los globos (error real: "SE QUEDÓ ATRÁS" encima de "…se queda atrás")
      const rotulo = ['frase', 'titulo', 'texto'].some((k) => e.props?.[k] === t) || (e.props?.items || []).some((it) => it?.texto === t) || e.props?.globo?.texto === t;
      const corto = palabras(t).length >= 3 && palabras(t).length <= 5 && repeticionSimple(t, e.narracion) >= 0.67 && rotulo;
      if ((palabras(t).length > 5 && r > 0.6) || corto) falla('texto-repite-voz', T(`El texto en pantalla "${t.slice(0, 50)}" repite lo que dice la voz. En pantalla van 1 a 4 palabras clave, no la frase.`, `The on-screen text "${t.slice(0, 50)}" repeats what the voice says. On screen: 1 to 4 key words, not the sentence.`), i + 1);
      else if (palabras(t).length > 9) falla('texto-largo', T(`Texto en pantalla de ${palabras(t).length} palabras: nadie lo lee mientras escucha. Máximo 8.`, `On-screen text with ${palabras(t).length} words: nobody reads that while listening. Max 8.`), i + 1, false);
    }
  });

  // 6b. Lo que la voz nombra se tiene que ver: si dice "puerta" y la escena de personajes no trae puerta (error real: "¡Fuiste tú, puerta!" señalando la nada)
  escenas.forEach((e, i) => {
    // monitos (YouTube largo): las cosas que nombra la voz tienen que salir en la mano de alguien, en un letrero o en el fondo
    // (error real: "los cajeros no dan nada y las tarjetas no pasan" sin cajero ni tarjeta; "tocan tu puerta" sin puerta)
    if (e.pieza === 'EscenaMonitos') {
      const visto = JSON.stringify([e.props?.fondo, (e.props?.personajes || []).map((p) => p?.sostiene?.icono), e.props?.titulo, e.props?.lista, e.props?.letrero, e.props?.marcas]).toLowerCase();
      const voz = limpio(e.narracion).toLowerCase();
      for (const [re, se, nombre] of [[/\b(puertas?|doors?)\b/, /puerta|door/, 'puerta'], [/\b(cajeros?|atms?)\b/, /cajero|banco|tarjeta|atm|bank|card/, 'cajero'], [/\b(tarjetas?|cards?)\b/, /tarjeta|card/, 'tarjeta'], [/\b(carteras?|wallets?)\b/, /cartera|billete|dinero|wallet|money|cash/, 'cartera'], [/\b(coche|carro|car)s?\b/, /carro|coche|car/, 'coche'], [/\b(celular|tel[eé]fono|phones?|cellphones?)\b/, /celular|tel[eé]fono|phone/, 'celular']]) {
        if (re.test(voz) && !se.test(visto) && !(e.props?.personajes || []).some((p) => p?.pose === 'telefono' && nombre === 'celular')) falla('no-muestra-objeto', T(`La voz dice "${nombre}" pero no se ve: ponlo en la mano de alguien (sostiene), en la lista o en una marca.`, `The voice says "${nombre}" but it isn't shown: put it in someone's hand (sostiene), in the list or in a callout.`), i + 1, nombre === 'puerta');
      }
    }
    if (e.pieza === 'EscenaPersonajes' && /\b(puertas?|doors?)\b/i.test(limpio(e.narracion)) && !e.props?.puerta) falla('no-muestra-objeto', T('La voz dice "puerta" pero la escena no tiene puerta: agrega "puerta": {"lado": "izq"|"der"}.', 'The voice mentions a door but the scene has none: add "puerta": {"lado": "izq"|"der"}.'), i + 1);
  });

  // 6c. La cara no puede contradecir la frase (error real: sonriendo justo cuando "…y nada", se le olvidó)
  escenas.forEach((e, i) => {
    if (e.pieza !== 'EscenaPersonajes' || !/\b(olvid\w*|se le borr\w*|no se acuerd\w*|nada|forg[eo]t\w*|nothing)\b/i.test(limpio(e.narracion))) return;
    if ((e.props?.personajes || []).some((p) => p?.expresion === 'feliz' || p?.expresion === 'riendo')) falla('cara-contradice', T('La voz habla de olvidar y el personaje sonríe: usa "confundido" (o "sorprendido").', 'The voice talks about forgetting and the character is smiling: give them a confused or surprised face.'), i + 1, false);
  });

  // 7. Íconos que no existen (salen vacíos)
  escenas.forEach((e, i) => {
    for (const ic of iconosDe([e.props, e.stickers])) if (!buscarIcono(ic)) falla('icono-inexistente', T(`El ícono "${ic}" no existe. Usa otra palabra (en inglés o español común).`, `The icon "${ic}" doesn\'t exist. Use another common word.`), i + 1);
  });

  // 8. Efectos de sonido que no existen (no suenan)
  const sfx = new Set(listaSfx());
  if (sfx.size) escenas.forEach((e, i) => (e.sfx || []).forEach((x) => { if (x?.efecto && !sfx.has(x.efecto)) falla('sfx-inexistente', T(`El efecto "${x.efecto}" no existe.`, `The sound effect "${x.efecto}" doesn\'t exist.`), i + 1, false); }));

  // 9. Cierre: la última escena paga la promesa o invita a algo
  const ultima = escenas[escenas.length - 1];
  if (palabras(ultima.narracion).length < 4) falla('cierre-debil', T('El cierre es muy corto: debe pagar la promesa del gancho o dejar una pregunta.', 'The ending is too short: it should pay off the hook or leave a question.'), escenas.length, false);
  const bucle = escenas.length >= 5 && ultima.pieza === escenas[0].pieza && JSON.stringify(ultima.props?.momento ?? null) === JSON.stringify(escenas[0].props?.momento ?? null); // cierre en bucle (base 10)
  if (escenas.length >= 5 && !bucle && !/síg|sig[uau]e|comenta|comparte|guarda|parte \d|p[ií]del[oa]|c[oó]mpral[oa]|link|enlace|perfil|curso|follow|comment|share|save|subscribe|\bbio\b|profile|course|part \d|\?|¿/i.test(limpio(ultima.narracion))) falla('sin-cta', T('El video termina en seco: la última frase lleva un remate, una pregunta o un CTA corto ("Síguenos para más").', 'The video ends abruptly: the last line needs a punchline, a question or a short CTA ("Follow for more").'), escenas.length, false);

  // 10. Lo que pregunta el gancho tiene que verse en algún lado (error real: "¿por qué el pan tiene agujeritos?" y nunca salió un pan partido)
  const clave = (g.narracion || '').match(/\*([^*]+)\*/)?.[1];
  const iconoClave = clave && buscarIcono(clave);
  if (iconoClave) {
    const usados = new Set(iconosDe(escenas.map((e) => [e.props, e.stickers])).map((ic) => buscarIcono(ic)?.nombre).filter(Boolean));
    if (!usados.has(iconoClave.nombre)) falla('gancho-no-se-ve', T(`El gancho habla de "${clave}" pero ninguna escena lo enseña. Ponlo en el gancho y en el pago (ícono "${clave}").`, `The hook talks about "${clave}" but no scene shows it. Put it in the hook and the payoff (icon "${clave}").`), 1, false);
  }

  // 11. Estilos de caricatura: la historia la cuentan los personajes (error real: 3 escenas de datos seguidas, 8 s sin nadie)
  const conPersonajes = (e) => ['EscenaPersonajes', 'VinetaComic', 'MascotaHabla', 'Cine3D', 'Microbios'].includes(e.pieza);
  if (['cartoon', 'comic', 'vectorial'].includes(estilo)) {
    let seguidas = 0;
    for (const [i, e] of escenas.entries()) {
      seguidas = conPersonajes(e) ? 0 : seguidas + 1;
      if (seguidas === 2) { falla('sin-personajes', T(`Escenas ${i} y ${i + 1} no tienen personajes: en la caricatura máximo una escena seguida sin ellos.`, `Scenes ${i} and ${i + 1} have no characters: in a cartoon, at most one scene in a row without them.`), i + 1, false); }
      if (seguidas === 3) { falla('sin-personajes', T(`Escenas ${i - 1} a ${i + 1} sin personajes: el mundo de la caricatura desaparece.`, `Scenes ${i - 1} to ${i + 1} have no characters: the cartoon world disappears.`), i + 1); break; }
    }
  }

  // 12. YouTube largo (horizontal): pantalla final de 5 s o más, cortinillas con nombre y sin clips repetidos
  // (error real: cierre de 2 s sobre el mismo pedazo del #1 y cortinillas "#4 LUGAR 4")
  if (guion.orientacion === 'horizontal') {
    const ultima = escenas[escenas.length - 1];
    const segUltima = Math.max(ultima.duracionMinima || 0, palabras(ultima.narracion).length / PALABRAS_POR_SEGUNDO);
    if (ultima.pieza !== 'FinalYT' && segUltima < 5) falla('sin-pantalla-final', T(`La última escena dura ~${segUltima.toFixed(1)} s: YouTube pide 5 a 20 s para la pantalla final. Termina con FinalYT.`, `The last scene runs ~${segUltima.toFixed(1)} s: YouTube needs 5 to 20 s for the end screen. End with FinalYT.`), escenas.length);
    const vistos = new Map();
    escenas.forEach((e, i) => {
      if (e.pieza === 'CapituloYT' && e.props?.titulo && (/^lugar\s*\d+$/i.test(e.props.titulo.trim()) || (e.props.numero !== undefined && new RegExp(`\\b${e.props.numero}\\b`).test(e.props.titulo))))
        falla('capitulo-sin-nombre', T(`La cortinilla dice "${e.props.titulo}": repite el número. Ponle el nombre del momento (2 a 4 palabras).`, `The chapter card says "${e.props.titulo}": it just repeats the number. Name the moment (2 to 4 words).`), i + 1, false);
      if (e.pieza !== 'ClipJuego' || !e.props?.src) return;
      const llave = `${e.props.src}@${Math.round(e.props.desde || 0)}`;
      if (vistos.has(llave)) falla('clip-repetido', T(`Repite el mismo pedazo de video que la escena ${vistos.get(llave)}.`, `It repeats the same clip segment as scene ${vistos.get(llave)}.`), i + 1, false);
      else vistos.set(llave, i + 1);
    });
  }

  const graves = fallas.filter((f) => f.grave).length;
  const leves = fallas.length - graves;
  const puntaje = Math.max(0, 100 - graves * 12 - leves * 4);
  return { puntaje, aprobado: graves === 0 && puntaje >= 75, fallas, segundos: Math.round(segundos), idioma: ingles ? 'en' : 'es' };
};

// en inglés (guion en inglés o kit en inglés): "SERIOUS / minor · scene N"
export const resumenFallas = (r) => {
  const en = KIT_EN || r.idioma === 'en';
  return r.fallas.map((f) => `- [${f.grave ? (en ? 'SERIOUS' : 'GRAVE') : (en ? 'minor' : 'leve')}] ${f.escena ? `${en ? 'scene' : 'escena'} ${f.escena}: ` : ''}${f.detalle}${en ? '' : ` (${f.regla})`}`).join('\n'); // en inglés sin el nombre interno de la regla
};

// Vender con historias: el producto real sale al final, no al principio (ver VENDER-CON-HISTORIAS.md)
export const reglasProducto = (g) => {
  const n = g.escenas.length;
  const conProducto = g.escenas.map((e, i) => (e.pieza === 'Producto' ? i : -1)).filter((i) => i >= 0);
  const errores = [];
  if (!conProducto.length) errores.push('El producto nunca aparece: usa la pieza Producto en las escenas finales.');
  else if (conProducto[0] < Math.floor(n * 0.55)) errores.push(`El producto aparece en la escena ${conProducto[0] + 1}: primero va la historia; el producto entra en el último 40% del video.`);
  if (g.escenas[n - 1]?.pieza !== 'Producto') errores.push('La última escena debe ser el producto (modo "precio" o "heroe") con el CTA.');
  return errores;
};


// ---- Variedad del lote (error real, 5 dic 2026): Claude escribió 11 guiones seguidos con el mismo estilo y la misma luz,
// aunque la cuenta tiene 8 estilos. Todos los videos se veían iguales. En un lote de la misma cuenta:
// dos seguidos no repiten estilo, y ningún "look" (estilo + lugar + luz) pasa de la mitad del lote.
const luzDe = (g) => {
  const p = (g.escenas || []).find((e) => e.props?.hora || e.props?.luz)?.props || {};
  return p.luz || p.hora || 'atardecer';
};
export const lookDe = (g) => `${g.estilo || '-'} · ${g.lugar || '-'} · ${luzDe(g)}`;
/** guiones: [{ archivo, guion }] en el orden del lote. Regresa [{ archivo, problema }] de los que rompen la variedad. */
export const variedadLote = (guiones) => {
  const malos = [];
  const porCuenta = {};
  for (const x of guiones) (porCuenta[x.guion.cuenta] ??= []).push(x);
  for (const lista of Object.values(porCuenta)) {
    const cuenta = {};
    lista.forEach((x, i) => {
      const prev = lista[i - 1]?.guion;
      const look = lookDe(x.guion);
      cuenta[look] = (cuenta[look] || 0) + 1;
      if (prev && prev.estilo && prev.estilo === x.guion.estilo) malos.push({ archivo: x.archivo, problema: `mismo estilo ("${x.guion.estilo}") que el guion anterior de la cuenta: alterna los estilos de config/cuentas.json` });
      else if (lista.length >= 3 && cuenta[look] > Math.ceil(lista.length / 2)) malos.push({ archivo: x.archivo, problema: `más de la mitad del lote se ve igual (${look}): cambia estilo, lugar o luz (día, noche, tormenta)` });
    });
  }
  return malos;
};
