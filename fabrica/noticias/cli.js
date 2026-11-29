#!/usr/bin/env node
// NOTICIAS DEL DÍA (ver ORGANIZACION.md → "Noticias del día"):
//   npm run noticias                                   busca + un guion por noticia (cuenta noticias_del_dia, su videosPorDia)
//   npm run noticias -- --cantidad 2 --producir        además hace los videos
//   npm run noticias -- --solo-buscar                  solo la lista del día (output/noticias/<fecha>.md)
//   npm run noticias -- --subir-cola [--desde x.json]  sube la lista del día a la cola para que Claude escriba los guiones
//   npm run noticias -- --probar-fuentes               qué feeds responden
//   en inglés: --cuenta news_today (medios en inglés de config/fuentes-noticias-en.json)
//   opciones: --cuenta <id> --estilo <id> --horas 30 --min-fuentes 2 --sin-voz --repetir (permite noticias ya hechas)
// Sin internet ni IA (prueba):
//   LLM=grabado LLM_GRABACIONES=guiones/pruebas/grabado-noticia npm run noticias -- \
//     --grabado guiones/pruebas/noticias-grabadas --ahora 2026-11-19T20:00:00Z --min-fuentes 1 --cantidad 1 --producir --sin-voz
//   (con --grabado los guiones van a output/noticias/prueba/ y llevan "prueba": true: nunca se publican)
import fs from 'fs';
import path from 'path';
import { RUTAS, log } from '../lib/rutas.js';
import { cargarConfig } from '../lib/cuentas.js';
import { buscarNoticias, cargarFuentes } from './buscar.js';
import { buscarYGuardar, guionesDeNoticias } from './index.js';

const args = process.argv.slice(2);
const valor = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : undefined);
const tiene = (k) => args.includes(k);
// la cuenta decide el idioma: news_today (inglés) lee medios en inglés y sube a noticias-en/; las de español, igual que siempre
const cuentaId = valor('--cuenta') || 'noticias_del_dia';
const cuenta = cargarConfig().cuentas[cuentaId];
if (!cuenta) { console.error(`No existe la cuenta "${cuentaId}" en config/cuentas.json`); process.exit(1); }
const idioma = cuenta.idioma === 'en' ? 'en' : 'es';
const busqueda = {
  idioma,
  grabado: valor('--grabado') ? path.resolve(valor('--grabado')) : undefined,
  ahora: valor('--ahora'),
  horas: valor('--horas'),
  minFuentes: valor('--min-fuentes'),
  repetir: tiene('--repetir'),
};

if (tiene('--probar-fuentes')) {
  const cfg = cargarFuentes(idioma);
  const r = await buscarNoticias({ ...busqueda, minFuentes: 1 });
  for (const f of cfg.fuentes) console.log(`${String(r.fuentes[f.id] ?? 'apagada').padEnd(28)} ${f.medio} (${f.url})`);
  process.exit(0);
}
// La lista del día a la cola de guiones (rama "guiones"), para que Claude escriba los guiones (ver fabrica/noticias/cola.js)
if (tiene('--subir-cola')) {
  const { subirNoticias, validarArchivoNoticias } = await import('./cola.js');
  let r;
  if (valor('--desde')) {
    r = JSON.parse(fs.readFileSync(path.resolve(valor('--desde')), 'utf8'));
    const problemas = validarArchivoNoticias(r);
    if (problemas.length) { console.log(`✗ El archivo no sirve todavía:\n  - ${problemas.join('\n  - ')}`); process.exit(1); }
  } else r = await buscarYGuardar({ ...busqueda, articulos: true });
  if (!r.noticias.length) { console.log('No hay noticias verificadas para subir.'); process.exit(1); }
  const { ruta, estado } = subirNoticias(r, idioma);
  console.log(`✓ ${r.noticias.length} noticias → rama guiones, ${ruta} (${estado}). Ahora: npm run cola-guiones -- encargo --cuenta ${cuentaId}`);
  process.exit(0);
}
if (tiene('--solo-buscar')) {
  const r = await buscarYGuardar(busqueda);
  r.noticias.slice(0, 15).forEach((n, i) => console.log(`${String(i + 1).padStart(2)}. [${n.medios} medios] ${n.titular}`));
  process.exit(0);
}

const cantidad = Number(valor('--cantidad') || cuenta.videosPorDia || 3);
const hechos = await guionesDeNoticias({ cuentaId, cantidad, estilo: valor('--estilo'), duracion: valor('--duracion'), prueba: Boolean(busqueda.grabado), ...busqueda });

if (tiene('--producir')) {
  const { producirVideo } = await import('../producir.js');
  for (const h of hechos.filter((x) => x.estado !== 'en-espera')) {
    const r = await producirVideo(h.archivo, { sinVoz: tiene('--sin-voz'), revisionVisual: process.env.AGENCIA !== '0', hilos: valor('--hilos') ? Number(valor('--hilos')) : undefined });
    if (r.estado === 'listo' && h.estado === 'pendiente') fs.renameSync(h.archivo, path.join(RUTAS.guiones.completados, path.basename(h.archivo)));
    log(`Video: ${r.estado} ${r.salida ? path.relative(RUTAS.raiz, r.salida) : (r.errores || []).join('; ')}`);
  }
}
log(`Listo: ${hechos.length} guion(es) de noticias.`);
