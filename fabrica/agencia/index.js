// LA AGENCIA: varios agentes que se pasan el trabajo y se corrigen entre sí hasta que el guion es bueno.
//
//   Guionista (IA) → Director visual (IA) → [Revisor de reglas (código) + Crítico (IA)] ⟲ hasta 2 correcciones
//   → Director automático (código) → guion listo
//   (ya con voz:) Revisor visual (IA que VE los cuadros + mediciones) ⟲ 1 corrección → render
//
// Ideas tomadas de proyectos públicos: contratos y compuertas de calidad que bloquean (multi-agent-video-pipeline),
// "describe primero, califica después" y quedarse con la mejor versión (vidloop), riesgo de "presentación de diapositivas"
// (OpenMontage), errores reales convertidos en reglas (clayducation), director + crítico de plan + crítico de video (DataReel).
import { planDeVenta, cargarProducto } from '../lib/ventas.js';
import { reglasProducto } from './reglas.js';
import { pedirJSON, consumo } from '../lib/llm.js';
import { cargarCuenta } from '../lib/cuentas.js';
import { construirIndice } from '../lib/catalogo.js';
import { validarGuion } from '../lib/guion.js';
import { cargarEstiloJSON } from '../lib/elegir.js';
import { log } from '../lib/rutas.js';
import { formatosPara, temasCalientes, tecnicaDeEstilo } from '../lib/formatos.js';
export { tecnicaDeEstilo };
import { revisarReglas, resumenFallas } from './reglas.js';
import { dirigir } from './director-auto.js';
import { leccionesPara, anotarLeccion } from './lecciones.js';
import { promptsPara } from './prompts.js';
import { editarNativo } from './editor-nativo.js';
import { resumenIdioma, permitidasDe } from '../lib/idioma.js';

const RONDAS = Number(process.env.AGENCIA_RONDAS ?? 2);
const CHECKS_ESCENA = ['muestra', 'sinAudio', 'nuevo', 'accion'];
const CHECKS_GLOBAL = ['gancho', 'promesa', 'ritmo', 'creible', 'variedad', 'cierre', 'explica', 'nativo']; // 'nativo' solo lo contesta el crítico en inglés

const calificarCritica = (c) => {
  let si = 0;
  let total = 0;
  for (const e of c.escenas || []) for (const k of CHECKS_ESCENA) if (typeof e[k] === 'boolean') { total++; if (e[k]) si++; }
  // lo global pesa más: vale por 3 escenas
  for (const k of CHECKS_GLOBAL) if (typeof c.global?.[k] === 'boolean') { total += 3; if (c.global[k]) si += 3; }
  return total ? Math.round((si / total) * 100) : 0;
};

const problemasDeCritica = (c) => [
  ...(c.problemas || []),
  ...(c.escenas || []).filter((e) => CHECKS_ESCENA.some((k) => e[k] === false) && e.arreglo).map((e) => `escena ${e.escena}: ${e.arreglo}`),
  ...CHECKS_GLOBAL.filter((k) => c.global?.[k] === false).map((k) => `video completo: falla "${k}"`),
];

/**
 * Elige el formato del catálogo vivo (contenido/formatos.json): el pedido por id, o uno de la cuenta.
 * La cuenta toma los de sus "generos" y su "objetivo" (vistas por defecto), más los que fije en "formatos".
 * Se sortea con peso: los que más pegan (fuerza) y los que se vieron pegando hace poco salen más.
 */
export const elegirFormato = ({ cuenta, estilo, pedido, duracion = 'corto' }) => {
  // cada mercado con lo suyo: una cuenta en inglés toma la fuerza que se midió en EE. UU. y el gancho en inglés
  const todos = formatosPara(cuenta.idioma === 'en' ? 'en' : 'es').filter((f) => f.estado !== 'muerto');
  if (pedido) return todos.find((f) => f.id === pedido) || null;
  const tecnica = estilo ? tecnicaDeEstilo(estilo) : null;
  const objetivo = cuenta.objetivo || 'vistas';
  const candidatos = todos.filter((f) => {
    const deLaCuenta = (cuenta.formatos || []).includes(f.id) || ((cuenta.generos || []).includes(f.genero) && f.objetivo === objetivo);
    const tecnicaOk = !tecnica || !f.tecnicas?.length || f.tecnicas.includes(tecnica) || (tecnica !== 'clips' && f.tecnicas.includes('2d+3d'));
    const duracionOk = duracion === 'largo' ? f.duracion === 'largo' : f.duracion !== 'largo';
    return deLaCuenta && tecnicaOk && duracionOk;
  });
  if (!candidatos.length) return null;
  const hoy = Date.now();
  const peso = (f) => {
    const dias = f.visto ? (hoy - new Date(f.visto).getTime()) / 86400000 : null;
    const reciente = dias === null ? 0.7 : Math.max(0.3, 1 - dias / 90);
    return Math.max(0.5, f.fuerza || 5) * reciente * (f.estado === 'probando' ? 1.2 : 1);
  };
  const total = candidatos.reduce((s, f) => s + peso(f), 0);
  let r = Math.random() * total;
  for (const f of candidatos) { r -= peso(f); if (r <= 0) return f; }
  return candidatos[candidatos.length - 1];
};

const escenasValidas = (g) => g && Array.isArray(g.escenas) && g.escenas.length > 0 && g.escenas.every((e) => e && e.pieza && e.narracion);

/**
 * Crea un guion revisado. Regresa el guion listo para producir (con un informe en guion._agencia).
 */
export const crearGuion = async ({ cuentaId, estilo, tema, gancho, duracion = 'corto', previos = [], formato, noticia, revisarExtra, producto, serie }) => {
  const cuenta = cargarCuenta(cuentaId);
  // estrategia de venta de la cuenta (config/ventas.json): cierre con el curso, tipo de video del producto...
  // en una serie, solo la última parte vende (las demás terminan en suspenso)
  const [venta] = (serie && serie.parte < serie.de ? null : planDeVenta(cuentaId, cuenta, 1)) || [];
  if (venta?.producto && !producto) { try { producto = cargarProducto(venta.producto); } catch (e) { log(`  ⚠ ${e.message}`); } }
  if (venta?.formato && !formato && venta.formato !== 'anuncio_directo') formato = venta.formato;
  if (venta) log(`  💰 venta: ${venta.tipo}${venta.cierre === 'curso' ? ' · cierra con el curso' : ''}${venta.enfocado ? ' · ENFOCADO AL CURSO' : ''}`);
  // formato del video (contenido/formatos.json): el que pidan, o uno de los de la cuenta que le quede al estilo
  const fmt = elegirFormato({ cuenta, estilo, pedido: formato, duracion });
  if (fmt) log(`  📐 formato: ${fmt.nombre}`);
  const { indice: completo } = construirIndice();
  // piezas que esta cuenta no puede usar (ej. noticias: nada de personajes)
  const prohibidas = new Set(cuenta.piezasProhibidas || []);
  const indice = prohibidas.size ? { ...completo, piezas: completo.piezas.filter((p) => !prohibidas.has(p.id)) } : completo;
  const preferidas = cargarEstiloJSON(estilo).piezas || [];
  // UNA agencia, dos paquetes de idioma (idiomas/es.js, idiomas/en.js): cada agente trabaja nativo en el idioma de la cuenta
  const idioma = cuenta.idioma === 'en' ? 'en' : 'es';
  const P = promptsPara(idioma);
  if (idioma === 'en') log('  🇺🇸 agencia en inglés (paquete en.js + editor nativo + guardia de idioma)');
  const lecciones = leccionesPara(12, { tecnica: tecnicaDeEstilo(estilo), idioma });
  const inicio = { ...consumo };
  const bitacora = [];

  // 1. Guionista
  const guionista = await pedirJSON(P.promptGuionista({ cuenta, duracion, lecciones }), P.pedidoGuionista({ tema, gancho, previos, formato: fmt, calientes: temasCalientes(7, cuenta.idioma === 'en' ? 'en' : 'es').slice(-15), noticia, producto, venta, serie }), { rol: 'guionista', temperatura: 1.0 });
  if (!Array.isArray(guionista.frases) || !guionista.frases.length) throw new Error('El guionista no regresó frases.');
  log(`  🖊 guionista: "${guionista.titulo}" (${guionista.frases.length} frases)`);

  // 2. Director visual
  // el guion del director se marca con su idioma: así las reglas y la guardia saben cómo revisarlo
  const conIdioma = (g) => (g && typeof g === 'object' ? { ...g, idioma, ...(idioma === 'en' ? { espanolPermitido: [...new Set([...(guionista.espanolPermitido || []), ...(g.espanolPermitido || [])])] } : {}) } : g);
  const sistemaDirector = P.promptDirector({ cuenta, estilo, indice, preferidas, lecciones });
  let guion = conIdioma(await pedirJSON(sistemaDirector, P.pedidoDirector(guionista, producto, serie), { rol: 'director', temperatura: 0.7 }));
  if (guion && typeof guion === 'object') guion = { lugar: guionista.lugar, protagonista: guionista.protagonista, ...guion };
  if (!escenasValidas(guion)) guion = conIdioma(await pedirJSON(sistemaDirector, P.pedidoDirector(guionista, producto, serie) + (idioma === 'en' ? '\n\nIMPORTANT: reply with "escenas" (each with pieza, narracion and props).' : '\n\nIMPORTANTE: responde con "escenas" (cada una con pieza, narracion y props).'), { rol: 'director', temperatura: 0.5 }));
  if (!escenasValidas(guion)) throw new Error('El director no regresó escenas válidas.');

  // 3. Crítica y correcciones (se queda con la MEJOR versión, no con la última)
  let mejor = null;
  for (let ronda = 0; ronda <= RONDAS; ronda++) {
    const reglas = revisarReglas(guion, { duracion, estilo });
    const val = validarGuion(guion, indice);
    const erroresCatalogo = [...val.errores, ...val.faltantes.map((f) => `Escena ${f.escena}: la pieza "${f.id}" no existe; usa una del catálogo.`),
      ...guion.escenas.map((e, i) => (prohibidas.has(e.pieza) ? `Escena ${i + 1}: la pieza "${e.pieza}" no se usa en esta cuenta.` : null)).filter(Boolean),
      ...(revisarExtra ? revisarExtra(guion, guionista.frases) : []), ...(producto ? reglasProducto(guion) : [])]; // reglas propias de la rama (ej. noticias: cifras con fuente)
    const critica = await pedirJSON(P.promptCritico({ cuenta, indice }), P.pedidoCritico(guion, [resumenFallas(reglas), ...erroresCatalogo].filter(Boolean).join('\n'), noticia), { rol: 'critico', temperatura: 0.2 });
    const puntajeIA = calificarCritica(critica);
    const puntaje = Math.round(reglas.puntaje * 0.5 + puntajeIA * 0.5) - erroresCatalogo.length * 15;
    log(`  🔎 ronda ${ronda + 1}: reglas ${reglas.puntaje}/100 · crítico ${puntajeIA}/100 → ${puntaje}`);
    bitacora.push({ ronda: ronda + 1, reglas: reglas.puntaje, critico: puntajeIA, puntaje, fallas: reglas.fallas.map((f) => f.detalle), problemas: problemasDeCritica(critica) });
    if (!mejor || puntaje > mejor.puntaje) mejor = { guion, puntaje, reglas, critica, erroresCatalogo };
    const aprobado = reglas.aprobado && puntajeIA >= 85 && !erroresCatalogo.length;
    if (aprobado || ronda === RONDAS) break;
    const problemas = [...erroresCatalogo, resumenFallas(reglas), ...problemasDeCritica(critica).map((p) => `- ${p}`)].filter(Boolean).join('\n');
    const corregido = conIdioma(await pedirJSON(sistemaDirector, P.pedidoCorreccion(mejor.guion, problemas), { rol: 'director', temperatura: 0.6 }));
    // el director a veces olvida "lugar"/"protagonista" al corregir: sin ellos se apagan las reglas de un solo mundo
    if (escenasValidas(corregido)) guion = { lugar: guion.lugar ?? guionista.lugar, protagonista: guion.protagonista ?? guionista.protagonista, ...corregido };
  }
  anotarLeccion(mejor.critica?.leccion, 'critico', { tecnica: tecnicaDeEstilo(estilo), idioma });

  // 3b. Solo en inglés: el EDITOR NATIVO revisa cada texto que se oye o se ve; después la guardia vuelve a buscar español
  let edicion = null;
  if (idioma === 'en') {
    edicion = await editarNativo(mejor.guion);
    if (edicion.cambios.length) log(`  🗽 editor nativo: ${edicion.cambios.length} texto(s) corregido(s)`);
    anotarLeccion(edicion.leccion, 'editor-nativo', { tecnica: tecnicaDeEstilo(estilo), idioma });
    const reglas = revisarReglas(edicion.guion, { duracion, estilo });
    // el puntaje se recalcula con las reglas ya con el texto corregido (la nota del crítico se queda igual)
    mejor = { ...mejor, guion: edicion.guion, reglas, puntaje: Math.round(reglas.puntaje * 0.5 + calificarCritica(mejor.critica) * 0.5) - mejor.erroresCatalogo.length * 15 };
    if (edicion.quedan.length) log(`  ⛔ todavía hay español (producir no lo va a dejar pasar):\n${resumenIdioma(edicion.quedan)}`);
  }

  // 4. Director automático: tomas cortas, cámaras variadas, énfasis, sonido
  // el estilo va aparte del guion del director: se lo pasamos para que use su ritmo (palabrasPorToma)
  const { guion: dirigido, notas } = dirigir({ ...mejor.guion, estilo });
  const final = {
    cuenta: cuentaId,
    estilo,
    titulo: mejor.guion.titulo || guionista.titulo,
    descripcionPost: [mejor.guion.descripcionPost || guionista.descripcionPost, venta?.aviso].filter(Boolean).join("\n\n"),
    hashtags: mejor.guion.hashtags || guionista.hashtags,
    gancho: gancho?.tipo,
    idioma,
    // solo las palabras que de verdad se permiten (permitidasDe tira las comunes del español: "que", "para"...)
    ...(idioma === 'en' && permitidasDe({ espanolPermitido: mejor.guion.espanolPermitido }).length ? { espanolPermitido: permitidasDe({ espanolPermitido: mejor.guion.espanolPermitido }) } : {}),
    // error real (5 dic 2026): el guion final perdía "lugar" y "protagonista"; producir.js los necesita (transiciones sin oscuro)
    ...((mejor.guion.lugar ?? guionista.lugar) ? { lugar: mejor.guion.lugar ?? guionista.lugar } : {}),
    ...((mejor.guion.protagonista ?? guionista.protagonista) ? { protagonista: mejor.guion.protagonista ?? guionista.protagonista } : {}),
    escenas: dirigido.escenas,
    formato: fmt?.id,
    _agencia: {
      puntaje: mejor.puntaje,
      promesa: guionista.promesa,
      pago: guionista.pago,
      frases: noticia ? guionista.frases : undefined, // en noticias: de qué fuente sale cada dato
      rondas: bitacora,
      ...(edicion ? { editorNativo: edicion.cambios } : {}),
      director: notas,
      pendientes: [...mejor.erroresCatalogo, ...mejor.reglas.fallas.filter((f) => f.grave).map((f) => f.detalle)],
      llamadasIA: consumo.llamadas - inicio.llamadas,
      tokens: consumo.entrada - inicio.entrada + consumo.salida - inicio.salida,
    },
  };
  log(`  ✅ guion listo: ${final.escenas.length} tomas, puntaje ${mejor.puntaje}, ${final._agencia.llamadasIA} llamadas a la IA`);
  return final;
};
