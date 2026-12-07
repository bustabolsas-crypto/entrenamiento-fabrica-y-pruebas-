// Validación de guiones, registro de piezas faltantes y cálculo de tiempos por escena.
import fs from 'fs';
import path from 'path';
import { RUTAS } from './rutas.js';
import { asegurarToma3D } from './tomas3d.js';

export const FPS = 30;
const HUECO_ENTRE_ESCENAS = 0.18; // segundos de silencio entre escenas (la voz ya viene recortada: base 10 sin pausas muertas)
const MINIMO_ESCENA = 1.8;        // segundos
const COLA_FINAL = 0.5;           // segundos extra al final (error real, nudos v4: con 1.0 + hueco + el silencio de la voz quedaban 2.2 s quietos)

const PREFIJO_NUEVA = 'NUEVA:';

const esOpcional = (descripcion) => /opcional/i.test(String(descripcion));

/**
 * Revisa un guion contra el catálogo.
 * Devuelve { errores: string[], faltantes: [{id, descripcion}] }.
 * - errores: cosas que hay que corregir en el guion (narración vacía, props obligatorias que faltan...)
 * - faltantes: piezas que la historia necesita y todavía no existen -> se piden, no se fuerzan.
 */
export const validarGuion = (guion, indice) => {
  const errores = [];
  const faltantes = [];
  const porId = Object.fromEntries(indice.piezas.map((p) => [p.id, p]));

  if (!Array.isArray(guion.escenas) || guion.escenas.length === 0) {
    return { errores: ['El guion no tiene escenas.'], faltantes };
  }
  const horizontal = guion.orientacion === 'horizontal';
  // los videos largos de YouTube (horizontal) pueden tener muchas más escenas que un corto
  const maximo = horizontal ? 160 : 40;
  if (guion.escenas.length > maximo) errores.push(`Demasiadas escenas (${guion.escenas.length}); máximo ${maximo}.`);

  guion.escenas.forEach((e, i) => {
    const n = i + 1;
    if (!guion.vozPropia && (!e.narracion || !String(e.narracion).trim())) errores.push(`Escena ${n}: falta "narracion".`);
    if (!e.pieza) {
      errores.push(`Escena ${n}: falta "pieza".`);
      return;
    }
    const id = String(e.pieza).replace(PREFIJO_NUEVA, '').trim();
    const ficha = porId[id];
    if (String(e.pieza).startsWith(PREFIJO_NUEVA) || !ficha) {
      faltantes.push({ id, descripcion: e.descripcionPieza || e.descripcion || '(sin descripción)', escena: n });
      return;
    }
    if (horizontal && !(ficha.formatos || ['vertical']).includes('horizontal')) {
      errores.push(`Escena ${n}: la pieza "${id}" todavía no sirve en horizontal (su ficha no dice "formatos": [..., "horizontal"]).`);
    }
    const props = e.props || {};
    // monitos: los fondos se hacen cuando un guion los pide. Si no existe, el guion espera (como una pieza faltante)
    if (id === 'EscenaMonitos' && props.fondo && !fs.existsSync(path.join(RUTAS.public, 'fondos-yt', `${props.fondo}.jpg`))) {
      faltantes.push({ id: `Fondo-${props.fondo}`, escena: n,
        descripcion: `Fondo fijo "${props.fondo}" para EscenaMonitos. Se arma en fabrica/blender/escenarios.py, se agrega a fabrica/fondos-yt.js y se saca con: npm run fondos-yt -- ${props.fondo}` });
    }
    // biblioteca 3D: se bajan solo los clips que pide el guion; si la toma no existe todavía, el guion espera
    if (id === 'Toma3D' && props.toma && !asegurarToma3D(props.toma, props.luz || 'dia')) {
      faltantes.push({ id: `Toma3D-${props.toma}-${props.luz || 'dia'}`, escena: n,
        descripcion: `Toma 3D "${props.toma}" con luz "${props.luz || 'dia'}". Se arma en fabrica/blender/biblioteca/ y se renderiza con el workflow "Biblioteca 3D" del repo público.` });
    }
    for (const [clave, desc] of Object.entries(ficha.props || {})) {
      if (!esOpcional(desc) && (props[clave] === undefined || props[clave] === null || props[clave] === '')) {
        errores.push(`Escena ${n} (${id}): falta la prop obligatoria "${clave}".`);
      }
    }
  });
  return { errores, faltantes };
};

/** Guarda/actualiza una ficha en piezas-faltantes/<Id>.md con quién la pidió y para qué. */
export const registrarFaltantes = (faltantes, guion, archivoGuion) => {
  fs.mkdirSync(RUTAS.faltantes, { recursive: true });
  for (const f of faltantes) {
    const archivo = path.join(RUTAS.faltantes, `${f.id}.md`);
    const nuevo = !fs.existsSync(archivo);
    const linea = `- ${new Date().toISOString().slice(0, 10)} · cuenta ${guion.cuenta} · "${guion.titulo || 'sin título'}" (escena ${f.escena}) · guion: ${path.basename(archivoGuion || 'sin-archivo')}\n  Necesita: ${f.descripcion}\n`;
    if (nuevo) {
      fs.writeFileSync(archivo,
        `# Pieza faltante: ${f.id}\n\n` +
        `Estado: PENDIENTE\n\n` +
        `## Qué debe mostrar\n${f.descripcion}\n\n` +
        `## Dónde buscarla antes de hacerla desde cero\n` +
        `Revisa FUENTES-DE-PIEZAS.md (Kenney, Open Peeps, GitHub, repos de Remotion...).\n\n` +
        `## Cuando esté lista\n` +
        `1. Componente en remotion-app/src/... y registrarlo en piezas/registro.ts\n` +
        `2. Ficha en catalogo/<tipo>/${f.id}.json\n` +
        `3. npm run catalogo\n` +
        `4. npm run faltantes -- --reintentar  (regresa los guiones en espera a la cola)\n\n` +
        `## Guiones que la pidieron\n${linea}`);
    } else {
      fs.appendFileSync(archivo, linea);
    }
  }
};

/**
 * Convierte guion + voces en las props de la composición VideoFabrica.
 * voces: [{duracion, palabras}] por escena (tiempos relativos a la escena).
 */
export const calcularTiempos = (guion, voces, { hueco = HUECO_ENTRE_ESCENAS, indice } = {}) => {
  const fichas = Object.fromEntries((indice?.piezas || []).map((p) => [p.id, p]));
  let t = 0;
  const escenas = [];
  const palabras = [];
  const palabrasPorEscena = [];
  const huecos = [];
  guion.escenas.forEach((e, i) => {
    const ultima = i === guion.escenas.length - 1;
    const habla = voces[i].duracion;
    // duracionMinima: la escena dura al menos eso aunque la voz sea corta (un clip de juego de 7 s con "Número 3")
    // la última escena no lleva hueco (no viene nada después): solo la cola corta
    const dur = Math.max(hueco > 0 ? MINIMO_ESCENA : 0, habla + (ultima && !guion.vozPropia ? 0 : hueco), e.duracionMinima || 0) + (ultima && !guion.vozPropia ? COLA_FINAL : 0);
    huecos.push(dur - habla);
    const inicio = Math.round(t * FPS);
    const fin = Math.round((t + dur) * FPS);
    escenas.push({ pieza: e.pieza, props: e.props || {}, inicio, duracion: fin - inicio, subtitulosY: e.subtitulosY ?? guion.subtitulosY ?? fichas[e.pieza]?.subtitulosY, sinSubtitulos: fichas[e.pieza]?.sinSubtitulos || undefined }); // el guion puede mover los subtítulos a la franja libre (base 10)
    palabrasPorEscena.push(voces[i].palabras);
    for (const p of voces[i].palabras) {
      palabras.push({ ...p, inicio: +(t + p.inicio).toFixed(3), fin: +(t + p.fin).toFixed(3) });
    }
    t += dur;
  });
  return { escenas, palabras, palabrasPorEscena, huecos, duracionFrames: Math.round(t * FPS) };
};
