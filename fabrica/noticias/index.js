// NOTICIAS DEL DÍA: buscador (fuentes con fecha) → un guion por noticia con la agencia → (opcional) video.
// Lo usa `npm run noticias` y también `npm run fabrica` para las cuentas con "noticias": true.
import fs from 'fs';
import path from 'path';
import { RUTAS, log, slug, asegurarCarpetas } from '../lib/rutas.js';
import { cargarCuenta } from '../lib/cuentas.js';
import { elegirEstilos } from '../lib/elegir.js';
import { elegirGanchos } from '../lib/contenido.js';
import { crearGuion } from '../agencia/index.js';
import { buscarNoticias } from './buscar.js';
import { problemasNoticia, ponerFuentes, descripcionConFuentes, fechaCorta, numerosDeFuentes } from './verificar.js';

export const DIR_NOTICIAS = path.join(RUTAS.raiz, 'output', 'noticias');
const ARCH_HECHAS = path.join(DIR_NOTICIAS, 'hechas.json');
const leerHechas = () => { try { return JSON.parse(fs.readFileSync(ARCH_HECHAS, 'utf8')); } catch { return []; } };

/** Busca y guarda la lista del día en output/noticias/<fecha>.json y .md (con todas las fuentes y links). */
export const buscarYGuardar = async (opciones = {}) => {
  fs.mkdirSync(DIR_NOTICIAS, { recursive: true });
  const hechas = new Set(leerHechas().flatMap((h) => h.links));
  const r = await buscarNoticias({ ...opciones, excluirLinks: opciones.repetir ? undefined : hechas });
  const dia = r.buscado.slice(0, 10);
  // en inglés la lista va aparte (<fecha>-en.json): nunca se mezclan noticias de medios en inglés con las de español
  const base = path.join(DIR_NOTICIAS, `${dia}${opciones.idioma === 'en' ? '-en' : ''}${opciones.grabado ? '-prueba' : ''}`);
  r.idioma = opciones.idioma === 'en' ? 'en' : 'es';
  fs.writeFileSync(`${base}.json`, JSON.stringify(r, null, 1) + '\n');
  const md = [`# Noticias del ${dia}`, '', `Ventana: últimas ${r.horas} h · mínimo ${r.minFuentes} medio(s) por noticia`, '',
    ...r.noticias.map((n, i) => [`## ${i + 1}. ${n.titular}`, `${n.medios} medio(s) · ${fechaCorta(n.fecha)}`, '', n.resumen, '', ...n.fuentes.map((f) => `- ${f.medio} (${f.fecha}): [${f.titulo}](${f.link})`), ''].join('\n')),
    '## Fuentes', ...Object.entries(r.fuentes).map(([k, v]) => `- ${k}: ${v}`),
    '', '## Descartadas', ...Object.entries(r.descartadas).map(([k, v]) => `- ${k}: ${v}`)];
  fs.writeFileSync(`${base}.md`, md.join('\n') + '\n');
  log(`📰 ${r.noticias.length} noticias verificadas → ${path.relative(RUTAS.raiz, base)}.md`);
  return r;
};

/** Junta de qué fuente sale cada dato: cada escena lleva "fuente" (link) si su frase venía de una fuente. */
const ligarFuentes = (guion, noticia) => {
  const norm = (s) => String(s || '').replace(/\*/g, '').toLowerCase().replace(/[^a-z0-9áéíóúñü ]/g, '').trim();
  const frases = (guion._agencia?.frases || []).map((f) => ({ ...f, n: norm(f.narracion) }));
  const datos = frases.filter((f) => Number(f.fuente) > 0 && noticia.fuentes[Number(f.fuente) - 1]).map((f) => {
    const fu = noticia.fuentes[Number(f.fuente) - 1];
    return { narracion: f.narracion, medio: fu.medio, link: fu.link, fecha: fu.fecha };
  });
  const escenas = guion.escenas.map((e) => {
    const n = norm(e.narracion);
    const d = datos.find((x) => { const m = norm(x.narracion); return m && n && (m.includes(n) || n.includes(m)); });
    return d ? { ...e, fuente: d.link } : e;
  });
  return { escenas, datos };
};

/**
 * Hace los guiones de noticias de una cuenta.
 * opciones: { cuentaId, cantidad, estilo, duracion, grabado, ahora, minFuentes, horas, prueba, articulos }
 * Regresa [{ archivo, estado: 'pendiente' | 'en-espera' | 'prueba', noticia }]
 */
export const guionesDeNoticias = async ({ cuentaId, cantidad = 3, estilo, duracion, prueba = false, ...busqueda }) => {
  asegurarCarpetas();
  const cuenta = cargarCuenta(cuentaId);
  const idioma = cuenta.idioma === 'en' ? 'en' : 'es';
  const r = await buscarYGuardar({ articulos: true, ...busqueda, idioma });
  const elegidas = r.noticias.slice(0, cantidad);
  if (!elegidas.length) { log('  No hay noticias verificadas con fecha para hoy. Revisa output/noticias/*.md (fuentes y descartadas).'); return []; }
  const salida = prueba ? path.join(DIR_NOTICIAS, 'prueba') : null;
  if (salida) fs.mkdirSync(salida, { recursive: true });
  const hechas = leerHechas();
  const resultados = [];
  for (const noticia of elegidas) {
    const est = estilo || elegirEstilos(cuenta, 1)[0];
    log(`🗞  ${noticia.titular} (${noticia.medios} medios) · estilo ${est}`);
    try {
      const [gancho] = elegirGanchos(1, {});
      // "la noticia en números" solo si las fuentes traen al menos 3 cifras (fuera de fechas y conteos chicos)
      const cifras = [...numerosDeFuentes(noticia)].filter((v) => v > 31 && !(v >= 1900 && v <= 2100)).length;
      const formato = cifras >= 3 ? undefined : (cuenta.formatos || []).find((f) => f !== 'noticia_en_numeros');
      let guion = await crearGuion({
        cuentaId, estilo: est, tema: noticia.titular, gancho, duracion: duracion || cuenta.duracion || 'corto', noticia, formato,
        revisarExtra: (g, frases) => problemasNoticia(g, noticia, frases, idioma),
      });
      guion = ponerFuentes(guion, noticia, idioma);
      const { escenas, datos } = ligarFuentes(guion, noticia);
      const pendientes = problemasNoticia({ escenas }, noticia, guion._agencia?.frases, idioma);
      guion = {
        ...guion,
        escenas,
        descripcionPost: descripcionConFuentes(guion.descripcionPost, noticia, idioma),
        ...(prueba ? { prueba: true } : {}),
        _noticia: { titular: noticia.titular, fecha: noticia.fecha, medios: noticia.medios, fuentes: noticia.fuentes.map(({ texto, ...f }) => f), datos, pendientes },
      };
      const nombre = `${new Date().toISOString().slice(0, 10)}-${cuentaId}-${slug(guion.titulo)}.json`;
      const destino = salida || (pendientes.length ? RUTAS.guiones.enEspera : RUTAS.guiones.pendientes);
      const archivo = path.join(destino, nombre);
      fs.writeFileSync(archivo, JSON.stringify(guion, null, 2) + '\n');
      const estado = prueba ? 'prueba' : pendientes.length ? 'en-espera' : 'pendiente';
      if (pendientes.length) log(`  ⚠ ${pendientes.length} problema(s) sin resolver: ${pendientes[0]}`);
      log(`  → ${path.relative(RUTAS.raiz, archivo)} (${estado})`);
      if (!prueba) hechas.push({ dia: r.buscado.slice(0, 10), titular: noticia.titular, links: noticia.fuentes.map((f) => f.link) });
      resultados.push({ archivo, estado, noticia });
    } catch (e) {
      log(`  ✗ ${e.message}`);
    }
  }
  if (!prueba) fs.writeFileSync(ARCH_HECHAS, JSON.stringify(hechas.slice(-500), null, 1) + '\n');
  return resultados;
};
