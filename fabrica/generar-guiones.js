#!/usr/bin/env node
// Escribe guiones nuevos con IA (gratis) para una cuenta y los deja en guiones/pendientes/.
//   node fabrica/generar-guiones.js --cuenta datos_que_no_sabias --cantidad 10
//   node fabrica/generar-guiones.js --cuenta miedo_nocturno --cantidad 3 --tema "una casa en Valladolid"
//   node fabrica/generar-guiones.js --cuenta datos_que_no_sabias --cantidad 10 --simular   (muestra qué estilos saldrían, sin gastar IA)
//   node fabrica/generar-guiones.js --cuenta que_pasaria_si --serie 3 --tema "si la Luna desapareciera"   (historia en 3 partes)
//   --duracion corto | medio | largo   (25-45 s, 45-75 s, 75-120 s; o pon "duracion" en la cuenta)
// La IA solo puede usar piezas del catálogo. Si una historia necesita algo que no existe,
// lo pide como "NUEVA:NombreDeLaPieza" y el sistema lo anota en piezas-faltantes/ (no lo fuerza).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { RUTAS, log, slug, asegurarCarpetas } from './lib/rutas.js';
import { cargarCuenta } from './lib/cuentas.js';
import { construirIndice, catalogoParaPrompt } from './lib/catalogo.js';
import { pedirJSON } from './lib/llm.js';
import { elegirGanchos, ideasPendientes, marcarIdeas } from './lib/contenido.js';

import { elegirEstilos, leerReceta, piezasDeEstilo } from './lib/elegir.js';
import { listaSfx } from './lib/estilo.js';
// La receta de cada estilo (estilos/<id>/RECETA.md) le dice a la IA cómo usar sus piezas, énfasis, cámara...

const POR_LLAMADA = 4; // guiones por petición a la IA (ahorra cuota del nivel gratis)

// Duración: cada cuenta pone "duracion": "corto" | "medio" | "largo" (o se pasa --duracion)
export const DURACIONES = {
  corto: { texto: '25 a 45 segundos. Entre 5 y 9 escenas', porLlamada: 4 },
  medio: { texto: '45 a 75 segundos. Entre 8 y 12 escenas', porLlamada: 3 },
  largo: { texto: '75 a 120 segundos. Entre 12 y 18 escenas, con inicio, desarrollo con giros y final que paga lo prometido', porLlamada: 2 },
};

// Títulos ya hechos o en cola de esta cuenta (para no repetir temas) y cuántas veces usó cada gancho.
const ganchosUsados = {};
const estilosUsados = {};
const titulosPrevios = (cuentaId) => {
  const titulos = [];
  for (const k of Object.keys(ganchosUsados)) delete ganchosUsados[k];
  for (const k of Object.keys(estilosUsados)) delete estilosUsados[k];
  const leer = (archivo) => {
    try {
      const g = JSON.parse(fs.readFileSync(archivo, 'utf8'));
      if (g.cuenta === cuentaId && g.titulo) titulos.push(g.titulo);
      if (g.cuenta === cuentaId && g.gancho) ganchosUsados[g.gancho] = (ganchosUsados[g.gancho] || 0) + 1;
      if (g.cuenta === cuentaId && g.estilo) estilosUsados[g.estilo] = (estilosUsados[g.estilo] || 0) + 1;
    } catch { /* ignorar */ }
  };
  for (const dir of Object.values(RUTAS.guiones)) {
    if (fs.existsSync(dir)) fs.readdirSync(dir).filter((f) => f.endsWith('.json')).forEach((f) => leer(path.join(dir, f)));
  }
  const out = path.join(RUTAS.output, cuentaId);
  if (fs.existsSync(out)) {
    for (const dia of fs.readdirSync(out)) {
      const d = path.join(out, dia);
      if (fs.statSync(d).isDirectory()) fs.readdirSync(d).filter((f) => f.endsWith('.json')).forEach((f) => leer(path.join(d, f)));
    }
  }
  return titulos.slice(-80);
};

const instrucciones = (cuenta, estilo, indice, duracion = 'corto') => `
Eres guionista de videos verticales cortos (TikTok, Reels, Shorts) para la cuenta ${cuenta.handle}.
Los videos se animan con piezas de código ya hechas (no hay imágenes generadas por IA).

CUENTA
- Nicho: ${cuenta.nicho}
- Audiencia: ${cuenta.audiencia}
- Tono: ${cuenta.tono}
- CTA final: "${cuenta.cta}"
- Reglas de la cuenta: ${(cuenta.reglas || []).join(' ') || 'ninguna extra'}

REGLAS GENERALES
${cuenta.reglasGlobales.map((r) => `- ${r}`).join('\n')}
- Duración total: ${(DURACIONES[duracion] || DURACIONES.corto).texto}. Cada "narracion" de 1 o 2 frases cortas.
- La primera escena es el gancho: tiene que obligar a quedarse en menos de 3 segundos.
- Los textos que van en "props" son cortos y respetan los límites de cada pieza. No repitas en pantalla la narración palabra por palabra: la narración ya sale en subtítulos.
- Nunca uses marcas, logos ni nombres de empresas reales en piezas tipo recibo; inventa nombres.
- Datos y cifras: solo cosas verdaderas y verificables. Si no estás seguro de una cifra, no la uses.

RECETA DEL ESTILO "${estilo}" (todos estos guiones van en este estilo)
${leerReceta(estilo)}

PIEZAS DISPONIBLES (catálogo)
${catalogoParaPrompt(indice)}

EFECTOS DE SONIDO
Cada escena puede llevar "sfx": [{ "efecto": "nombre", "palabra": "palabra de la narración" }] para que suene justo ahí.
Úsalos con medida (0 a 2 por escena). Disponibles: ${listaSfx().join(', ')}

BIBLIOTECA DE OBJETOS
Cualquier objeto en "items" o "stickers" puede llevar "icono": una palabra común en español o en inglés
(pizza, cohete, dinero, cerebro, money-bag, bandera:mx). Hay más de 13,000. Úsalos para mostrar la cosa de la que se habla.

PIEZAS QUE NO EXISTEN TODAVÍA
No fuerces una pieza que no le queda a la escena. Si la historia necesita algo que el catálogo no tiene
(un pueblo, personajes, una carrera de obstáculos, un cohete...), usa "pieza": "NUEVA:NombreEnPascalCase"
y agrega "descripcionPieza" explicando qué se ve y qué se mueve. Esa escena se construirá después.

FORMATO DE RESPUESTA (solo JSON):
{
  "guiones": [
    {
      "titulo": "string",
      "descripcionPost": "texto para la publicación, 1 o 2 frases",
      "hashtags": ["3 a 6 hashtags sin #"],
      "etiqueta": "opcional, ej. PARTE 1",
      "escenas": [
        { "pieza": "IdDelCatalogo", "narracion": "lo que dice la voz, con la *palabra clave* entre asteriscos", "props": { ... }, "sfx": [opcional] }
      ]
    }
  ]
}`;

export const generarGuiones = async ({ cuentaId, cantidad, tema, simular = false, duracion: durPedida, serie = 0, agencia = process.env.AGENCIA !== '0' }) => {
  asegurarCarpetas();
  const cuenta = cargarCuenta(cuentaId);
  const { indice: completo } = construirIndice();
  const previos = titulosPrevios(cuentaId);
  const duracion = durPedida || cuenta.duracion || 'corto';
  // El método viejo (y las series) solo escriben en español: una cuenta en inglés SIEMPRE pasa por la agencia en inglés
  if (cuenta.idioma === 'en') agencia = true;
  // series: con la agencia (cada parte con críticos, en el idioma de la cuenta); el método viejo solo con --sin-agencia
  if (serie > 1) return agencia && !simular
    ? generarSerieAgencia({ cuenta, cuentaId, partes: serie, tema, duracion, previos })
    : generarSerie({ cuenta, cuentaId, partes: serie, tema, duracion, completo, previos, simular });
  // 1. Qué estilo lleva cada video (reparto justo según los pesos de la cuenta)
  const estilos = elegirEstilos(cuenta, cantidad, estilosUsados);
  // 2. Juntar los del mismo estilo en tandas de hasta POR_LLAMADA (una petición a la IA por tanda)
  const tandas = [];
  for (const id of [...new Set(estilos)]) {
    const n = estilos.filter((e) => e === id).length;
    const tope = (DURACIONES[duracion] || DURACIONES.corto).porLlamada;
    for (let k = 0; k < n; k += tope) tandas.push({ estilo: id, n: Math.min(tope, n - k) });
  }
  log(`${cuenta.handle}: ${cantidad} video(s) → ${tandas.map((t) => `${t.n} ${t.estilo}`).join(', ')}`);

  const archivos = [];
  for (const { estilo, n } of tandas) {
    // La IA solo ve las piezas de este estilo (más las universales): prompt más corto y videos coherentes
    const permitidas = piezasDeEstilo(estilo);
    const indice = permitidas.length ? { ...completo, piezas: completo.piezas.filter((p) => permitidas.includes(p.id)) } : completo;
    const sistema = instrucciones(cuenta, estilo, indice, duracion);
    const ganchos = elegirGanchos(n, ganchosUsados);
    const ideas = tema ? [] : ideasPendientes(cuentaId).slice(0, n);
    const encargos = Array.from({ length: n }, (_, i) => {
      const g = ganchos[i];
      const idea = tema || ideas[i]?.texto;
      return `Guion ${i + 1}:` +
        (idea ? ` tema "${idea}".` : ' tema libre del nicho con alto potencial viral.') +
        (g ? ` Gancho tipo "${g.tipo}": ${g.formula} (ej.: ${g.ejemplos[0]})` : '');
    }).join('\n');
    const usuario =
      `Escribe ${n} guiones distintos entre sí, uno por encargo:\n${encargos}\n` +
      'La primera narración de cada guion ES el gancho: debe cumplir el tipo pedido y enganchar en menos de 3 segundos.\n' +
      'En cada guion agrega el campo "gancho" con el tipo que usaste.\n' +
      (previos.length ? `No repitas estos temas ya hechos:\n- ${previos.join('\n- ')}\n` : '') +
      'Varía las piezas: no uses la misma pieza más de 2 veces por video.';

    // LA AGENCIA (por defecto): guionista → director → críticos que corrigen, un video a la vez
    if (agencia && !simular) {
      const { crearGuion } = await import('./agencia/index.js');
      for (let k = 0; k < n; k++) {
        const idea = tema || ideas[k]?.texto;
        log(`Agencia: video ${k + 1}/${n} estilo ${estilo}${idea ? ` · "${idea}"` : ''}`);
        try {
          const guion = await crearGuion({ cuentaId, estilo, tema: idea, gancho: ganchos[k], duracion, previos });
          if (ideas[k]) marcarIdeas(cuentaId, [ideas[k].linea]);
          const nombre = `${new Date().toISOString().slice(0, 10)}-${cuentaId}-${slug(guion.titulo)}.json`;
          const destino = path.join(RUTAS.guiones.pendientes, nombre);
          fs.writeFileSync(destino, JSON.stringify(guion, null, 2) + '\n');
          archivos.push(destino);
          previos.push(guion.titulo);
        } catch (e) {
          log(`  ✗ la agencia no pudo con este video: ${String(e.message).slice(0, 200)}`);
        }
      }
      continue;
    }
    if (simular) {
      log(`  [simulación] ${n} × ${estilo}: ${indice.piezas.length} piezas (${indice.piezas.map((p) => p.id).join(', ')}), prompt de ~${Math.round((sistema.length + usuario.length) / 4)} tokens`);
      ganchos.forEach((g) => g && (ganchosUsados[g.tipo] = (ganchosUsados[g.tipo] || 0) + 1));
      continue;
    }
    log(`Pidiendo ${n} guion(es) estilo ${estilo} a la IA...`);
    const respuesta = await pedirJSON(sistema, usuario);
    const guiones = Array.isArray(respuesta) ? respuesta : respuesta.guiones || [];
    if (!guiones.length) throw new Error('La IA respondió sin guiones.');

    marcarIdeas(cuentaId, ideas.slice(0, guiones.length).map((x) => x.linea));
    for (const [i, g] of guiones.slice(0, n).entries()) {
      const guion = { cuenta: cuentaId, estilo, ...g, gancho: ganchos[i]?.tipo || g.gancho };
      guion.estilo = estilo; // el estilo lo decide la fábrica, no la IA
      const nombre = `${new Date().toISOString().slice(0, 10)}-${cuentaId}-${slug(g.titulo)}.json`;
      const destino = path.join(RUTAS.guiones.pendientes, nombre);
      fs.writeFileSync(destino, JSON.stringify(guion, null, 2) + '\n');
      archivos.push(destino);
      log(`  + [${estilo}] ${g.titulo}`);
    }
  }
  return archivos;
};

/**
 * Serie por partes: una historia larga partida en N videos conectados (PARTE 1, PARTE 2...).
 * Mismo estilo y mismos personajes en todas; cada parte deja un gancho para la siguiente
 * y la parte 2 en adelante empieza con un resumen de una frase.
 */
const generarSerie = async ({ cuenta, cuentaId, partes, tema, duracion, completo, previos, simular }) => {
  const [estilo] = elegirEstilos(cuenta, 1, estilosUsados);
  const permitidas = piezasDeEstilo(estilo);
  const indice = permitidas.length ? { ...completo, piezas: completo.piezas.filter((p) => permitidas.includes(p.id)) } : completo;
  const sistema = instrucciones(cuenta, estilo, indice, duracion);
  const [g] = elegirGanchos(1, ganchosUsados);
  const idea = tema || ideasPendientes(cuentaId)[0]?.texto;
  const serieId = slug(idea || 'serie') + '-' + Date.now().toString(36);
  const usuario =
    `Escribe UNA historia contada en ${partes} partes (${partes} guiones conectados, en orden).\n` +
    (idea ? `Tema: "${idea}".\n` : 'Tema libre del nicho con mucho potencial de serie.\n') +
    (g ? `La parte 1 abre con gancho tipo "${g.tipo}": ${g.formula}.\n` : '') +
    'Reglas de la serie:\n' +
    '- Mismos personajes, lugares y props en todas las partes (copia los mismos valores de props de personajes y escenario).\n' +
    '- Cada parte, menos la última, termina en suspenso y su última narración invita a ver la siguiente parte.\n' +
    '- De la parte 2 en adelante, la primera narración resume en una frase lo anterior y engancha de nuevo.\n' +
    '- La última parte cierra la historia y paga lo prometido.\n' +
    `- El título de cada guion es el de la serie + " (parte N)".\n` +
    (previos.length ? `No repitas estos temas ya hechos:\n- ${previos.join('\n- ')}\n` : '');
  log(`${cuenta.handle}: serie de ${partes} partes en estilo ${estilo} (${duracion})`);
  if (simular) {
    log(`  [simulación] prompt de ~${Math.round((sistema.length + usuario.length) / 4)} tokens`);
    return [];
  }
  const respuesta = await pedirJSON(sistema, usuario);
  const guiones = (Array.isArray(respuesta) ? respuesta : respuesta.guiones || []).slice(0, partes);
  if (!guiones.length) throw new Error('La IA respondió sin guiones.');
  if (idea && !tema) marcarIdeas(cuentaId, [ideasPendientes(cuentaId)[0].linea]);
  const archivos = [];
  for (const [k, gn] of guiones.entries()) {
    const parte = k + 1;
    const guion = { cuenta: cuentaId, ...gn, estilo, serie: serieId, parte, totalPartes: guiones.length, etiqueta: `PARTE ${parte}`, gancho: g?.tipo || gn.gancho };
    // Al final de cada parte (menos la última), un sticker que manda a la siguiente
    if (parte < guiones.length && guion.escenas?.length) {
      const ultima = guion.escenas[guion.escenas.length - 1];
      ultima.stickers = [...(ultima.stickers || []), { texto: `PARTE ${parte + 1} →`, en: 0.6, x: 540, y: 1330, color: 'amarillo', rotacion: -4 }];
    }
    const nombre = `${new Date().toISOString().slice(0, 10)}-${cuentaId}-${serieId}-p${parte}.json`;
    const destino = path.join(RUTAS.guiones.pendientes, nombre);
    fs.writeFileSync(destino, JSON.stringify(guion, null, 2) + '\n');
    archivos.push(destino);
    log(`  + [${estilo}] ${gn.titulo}`);
  }
  return archivos;
};

/**
 * SERIE CON LA AGENCIA: cada parte pasa por guionista → director → crítico (→ editor nativo en inglés), en orden.
 * Lo que une las partes: el título de la serie, lo que ya pasó (las frases de las partes anteriores) y el reparto
 * (personajes y lugares de la parte anterior, para que se vean iguales).
 */
const generarSerieAgencia = async ({ cuenta, cuentaId, partes, tema, duracion, previos }) => {
  const { crearGuion } = await import('./agencia/index.js');
  const [estilo] = elegirEstilos(cuenta, 1, estilosUsados);
  const [g] = elegirGanchos(1, ganchosUsados);
  const idea = tema || ideasPendientes(cuentaId)[0]?.texto;
  const serieId = slug(idea || 'serie') + '-' + Date.now().toString(36);
  const en = cuenta.idioma === 'en';
  log(`${cuenta.handle}: serie de ${partes} partes con la agencia, estilo ${estilo} (${duracion})`);
  const archivos = [];
  const antes = [];
  let titulo = '';
  let reparto = [];
  for (let parte = 1; parte <= partes; parte++) {
    log(`Agencia: serie, parte ${parte}/${partes}`);
    const gn = await crearGuion({ cuentaId, estilo, tema: idea, gancho: parte === 1 ? g : undefined, duracion, previos,
      serie: { parte, de: partes, titulo, antes, reparto } });
    titulo ||= String(gn.titulo || idea || '').replace(/\s*\((parte|part) \d+\)\s*$/i, '');
    const guion = { ...gn, titulo: `${titulo} (${en ? 'part' : 'parte'} ${parte})`, serie: serieId, parte, totalPartes: partes, etiqueta: `${en ? 'PART' : 'PARTE'} ${parte}` };
    // Al final de cada parte (menos la última), un sticker que manda a la siguiente
    if (parte < partes && guion.escenas?.length) {
      const ultima = guion.escenas[guion.escenas.length - 1];
      ultima.stickers = [...(ultima.stickers || []), { texto: `${en ? 'PART' : 'PARTE'} ${parte + 1} →`, en: 0.6, x: 540, y: 1330, color: 'amarillo', rotacion: -4 }];
    }
    antes.push(guion.escenas.map((e) => String(e.narracion).replace(/\*/g, '')).join(' ').slice(0, 600));
    // reparto para la siguiente parte: las escenas con personajes o lugar (las props que hay que copiar)
    reparto = guion.escenas.filter((e) => e.props?.personajes || e.props?.lugar || e.props?.vinetas).slice(0, 3).map((e) => ({ pieza: e.pieza, props: e.props }));
    const destino = path.join(RUTAS.guiones.pendientes, `${new Date().toISOString().slice(0, 10)}-${cuentaId}-${serieId}-p${parte}.json`);
    fs.writeFileSync(destino, JSON.stringify(guion, null, 2) + '\n');
    archivos.push(destino);
    log(`  + [${estilo}] ${guion.titulo}`);
  }
  if (idea && !tema) marcarIdeas(cuentaId, [ideasPendientes(cuentaId)[0].linea]);
  return archivos;
};

// ── CLI ──────────────────────────────────────────────────────────────────────
const esCLI = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (esCLI) {
  const args = process.argv.slice(2);
  const valor = (f) => { const i = args.indexOf(f); return i !== -1 ? args[i + 1] : undefined; };
  const cuentaId = valor('--cuenta');
  if (!cuentaId) {
    console.error('Uso: node fabrica/generar-guiones.js --cuenta <id> [--cantidad N] [--tema "..."]');
    process.exit(1);
  }
  generarGuiones({ cuentaId, cantidad: parseInt(valor('--cantidad') || '3', 10), tema: valor('--tema'), simular: args.includes('--simular'), duracion: valor('--duracion'), serie: parseInt(valor('--serie') || '0', 10) })
    .then((a) => log(`Listo: ${a.length} guiones en guiones/pendientes/`))
    .catch((e) => { console.error(e.message); process.exit(1); });
}
