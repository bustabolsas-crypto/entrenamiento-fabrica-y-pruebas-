#!/usr/bin/env node
// La fábrica completa: escribe guiones con IA y los convierte en videos, por lotes.
//
//   npm run fabrica -- --cuenta datos_que_no_sabias --cantidad 10
//   npm run fabrica -- --todas                      (cada cuenta según su "videosPorDia")
//   npm run fabrica -- --solo-render                (solo renderiza lo que ya está en guiones/pendientes)
//   npm run fabrica -- --solo-guiones --todas       (solo escribe guiones, para revisarlos antes)
//   --parte 2/4   procesa solo la parte 2 de 4 de la cola (para repartir en varias máquinas o en GitHub Actions)
//   --sin-voz     no usa Edge TTS (prueba rápida)
//   --hilos N     hilos de render por video
//   --2k / --4k   exporta en más resolución (o pon "calidad": "2k" en la cuenta)
//   --sin-agencia            usa el método viejo (una sola llamada a la IA, sin críticos)
//   --sin-revision-visual    no revisa los cuadros con IA antes del render
//   Cuentas con "noticias": true usan el buscador de noticias del día (npm run noticias) en vez de inventar temas
//   Primero toma guiones de la cola de GitHub (los escribe Claude, ver COLA-GUIONES.md); COLA_GUIONES=0 la apaga
import fs from 'fs';
import path from 'path';
import { RUTAS, log, asegurarCarpetas } from './lib/rutas.js';
import { cargarConfig } from './lib/cuentas.js';
import { generarGuiones } from './generar-guiones.js';
import { producirVideo } from './producir.js';
import { compartirLecciones } from './agencia/compartir.js';
import { tomarDeLaCola } from './cola-guiones.js';

const args = process.argv.slice(2);
const valor = (f) => { const i = args.indexOf(f); return i !== -1 ? args[i + 1] : undefined; };
const tiene = (f) => args.includes(f);

const mover = (archivo, carpeta) => {
  const destino = path.join(carpeta, path.basename(archivo));
  fs.renameSync(archivo, destino);
  return destino;
};

const main = async () => {
  asegurarCarpetas();
  const cfg = cargarConfig();
  const cuentas = tiene('--todas') ? Object.keys(cfg.cuentas).filter((id) => cfg.cuentas[id].activa !== false) : valor('--cuenta') ? [valor('--cuenta')] : [];
  const inicio = Date.now();
  if (!tiene('--solo-render')) compartirLecciones(); // cada 3 días junta lo aprendido con las demás compus

  // 1. Guiones
  if (!tiene('--solo-render')) {
    if (!cuentas.length) {
      console.error('Indica --cuenta <id> o --todas (o usa --solo-render).');
      process.exit(1);
    }
    for (const id of cuentas) {
      let cantidad = parseInt(valor('--cantidad') || cfg.cuentas[id]?.videosPorDia || 3, 10);
      // primero los guiones que dejó Claude en la cola de GitHub (rama "guiones"); Gemini solo completa lo que falte
      if (!valor('--tema')) cantidad -= tomarDeLaCola(id, cantidad);
      if (cantidad <= 0) continue;
      try {
        // cuentas de noticias: nada de temas inventados; un guion por noticia real del día (ver fabrica/noticias/)
        if (cfg.cuentas[id]?.noticias && !valor('--tema')) {
          const { guionesDeNoticias } = await import('./noticias/index.js');
          await guionesDeNoticias({ cuentaId: id, cantidad, duracion: valor('--duracion') });
          continue;
        }
        await generarGuiones({ cuentaId: id, cantidad, tema: valor('--tema'), duracion: valor('--duracion'), serie: parseInt(valor('--serie') || '0', 10), agencia: !tiene('--sin-agencia') });
      } catch (e) {
        log(`✗ No se pudieron generar guiones para ${id}: ${e.message}`);
      }
    }
  }
  if (tiene('--solo-guiones')) return log('Guiones listos en guiones/pendientes/. Revísalos y corre: npm run fabrica -- --solo-render');

  // 2. Cola de render
  let cola = fs.readdirSync(RUTAS.guiones.pendientes).filter((f) => f.endsWith('.json')).sort()
    .map((f) => path.join(RUTAS.guiones.pendientes, f));
  if (cuentas.length) {
    cola = cola.filter((f) => {
      try { return cuentas.includes(JSON.parse(fs.readFileSync(f, 'utf8')).cuenta); } catch { return false; }
    });
  }
  const parte = valor('--parte');
  if (parte) {
    const [k, n] = parte.split('/').map(Number);
    cola = cola.filter((_, i) => i % n === k - 1);
  }
  log(`Cola: ${cola.length} guion(es)`);

  const resumen = { listos: [], enEspera: [], fallidos: [] };
  const detalle = []; // guion → resultado (para que otro programa sepa qué video salió de qué guion)
  for (const [i, archivo] of cola.entries()) {
    log(`(${i + 1}/${cola.length}) ${path.basename(archivo)}`);
    try {
      const r = await producirVideo(archivo, {
        sinVoz: tiene('--sin-voz'),
        hilos: valor('--hilos') ? parseInt(valor('--hilos'), 10) : undefined,
        calidad: tiene('--4k') ? '4k' : tiene('--2k') ? '2k' : undefined,
        // el revisor visual de la agencia mira los cuadros antes del render (se apaga con --sin-revision-visual)
        revisionVisual: !tiene('--sin-agencia') && !tiene('--sin-revision-visual') && process.env.AGENCIA !== '0',
      });
      if (r.estado === 'listo') {
        mover(archivo, RUTAS.guiones.completados);
        resumen.listos.push(r.salida);
        // Los jueces automáticos califican el video terminado (Medidor gratis + Gemini): ver CALIDAD-AUTOMATICA.md
        let calidad = null;
        if (process.env.CALIDAD !== '0') {
          try {
            calidad = await (await import('./calidad/calificar.js')).calificar(r.salida);
            log(`  ⭐ calidad ${calidad.calificacion ?? '?'}/10 → ${calidad.veredicto === 'publicar' ? 'PUBLICAR' : 'MEJORAR'} (local ${calidad.jueces.local?.calificacion ?? '-'} · gemini ${calidad.jueces.gemini?.calificacion ?? '-'})${calidad.errores.length ? ' · ' + calidad.errores.join(', ') : ''}`);
          } catch (e) { log(`  Aviso: no se pudo calificar (${String(e.message).slice(0, 100)})`); }
        }
        detalle.push({ guion: path.basename(archivo), estado: 'listo', salida: path.relative(RUTAS.raiz, r.salida), ...(calidad ? { calidad } : {}) });
      } else if (r.estado === 'en-espera') {
        // si venía de la cola de Claude, regresa a espera/ en la rama para que Claude haga lo que falta (todo junto)
        try { const g = JSON.parse(fs.readFileSync(archivo, 'utf8')); if (g._cola) (await import('./cola-guiones.js')).mandarAEspera(archivo, r.faltantes); } catch { /* sin internet: queda local */ }
        mover(archivo, RUTAS.guiones.enEspera);
        resumen.enEspera.push(`${path.basename(archivo)} → necesita: ${r.faltantes.map((f) => f.id).join(', ')}`);
        detalle.push({ guion: path.basename(archivo), estado: 'en-espera', faltantes: r.faltantes.map((f) => f.id) });
      } else {
        mover(archivo, RUTAS.guiones.fallidos);
        fs.writeFileSync(path.join(RUTAS.guiones.fallidos, path.basename(archivo) + '.error.txt'), r.errores.join('\n'));
        resumen.fallidos.push(`${path.basename(archivo)}: ${r.errores[0]}`);
        detalle.push({ guion: path.basename(archivo), estado: 'fallido', error: r.errores.join(' | ').slice(0, 500) });
      }
    } catch (e) {
      mover(archivo, RUTAS.guiones.fallidos);
      fs.writeFileSync(path.join(RUTAS.guiones.fallidos, path.basename(archivo) + '.error.txt'), String(e.stack || e));
      resumen.fallidos.push(`${path.basename(archivo)}: ${e.message}`);
      detalle.push({ guion: path.basename(archivo), estado: 'fallido', error: String(e.message).slice(0, 500) });
      log(`  ✗ ${e.message}`);
    }
  }

  fs.mkdirSync(RUTAS.output, { recursive: true });
  fs.writeFileSync(path.join(RUTAS.output, 'resumen-render.json'), JSON.stringify(detalle, null, 2) + '\n');
  const min = ((Date.now() - inicio) / 60000).toFixed(1);
  console.log(`\n════════ RESUMEN (${min} min) ════════`);
  console.log(`✓ Videos listos: ${resumen.listos.length}`);
  if (resumen.enEspera.length) {
    console.log(`⏸ En espera de piezas nuevas: ${resumen.enEspera.length}`);
    resumen.enEspera.forEach((x) => console.log(`   - ${x}`));
    console.log('   Revisa piezas-faltantes/ (npm run faltantes)');
  }
  if (resumen.fallidos.length) {
    console.log(`✗ Fallidos: ${resumen.fallidos.length}`);
    resumen.fallidos.forEach((x) => console.log(`   - ${x}`));
  }
};

main().catch((e) => { console.error(e); process.exit(1); });
