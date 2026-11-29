#!/usr/bin/env node
/**
 * EL TURNO DIARIO DE ESTA COMPU (su "director de aparato"). Se deja programado una vez al día y hace todo solo:
 *   1. Se actualiza (git pull) para tener las mejoras de todas las demás compus
 *   2. Comparte y baja las lecciones del equipo
 *   3. Hace los videos de SUS cuentas (config/maquinas.json): animación con la agencia, clips con su corrida diaria
 *   4. Arma la bandeja para publicar a mano
 *   5. Manda su reporte diario (rama "reportes") para la torre de control
 *   Si es la compu del director general ("director": true): antes revisa tendencias y al final corre el director.
 *
 *   npm run turno                 → el turno completo
 *   npm run turno -- --sin-videos → solo actualizar + reporte (para probar)
 *
 * El nombre de la compu va en .env: COMPU_NOMBRE=chromebook-1 (el mismo que en config/maquinas.json).
 * Programarlo (Chromebook/Linux/Mac):  crontab -e  y agrega:
 *   0 1 * * * cd ~/proyectos-video-v2 && npm run turno >> turno.log 2>&1
 */
import fs from 'fs';
import path from 'path';
import { spawnSync, execFileSync } from 'child_process';
import { RUTAS, log } from './lib/rutas.js';
import { idCompu } from './agencia/compartir.js';

const args = process.argv.slice(2);
const nombre = idCompu();
const maquinas = JSON.parse(fs.readFileSync(path.join(RUTAS.raiz, 'config', 'maquinas.json'), 'utf8')).maquinas;
const cuentasCfg = JSON.parse(fs.readFileSync(path.join(RUTAS.raiz, 'config', 'cuentas.json'), 'utf8')).cuentas;
const yo = maquinas[nombre];
const git = (a) => execFileSync('git', a, { cwd: RUTAS.raiz, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
// un script que no existe (p. ej. en el repo de entrenamiento) se salta sin tronar
const correr = (script, extra = [], env = {}) => !fs.existsSync(path.join(RUTAS.raiz, 'fabrica', script)) ? 0 : spawnSync(process.execPath, [path.join(RUTAS.raiz, 'fabrica', script), ...extra], { stdio: 'inherit', env: { ...process.env, ...env } }).status;

log(`🏭 Turno de "${nombre}"`);
if (!yo) log(`⚠ "${nombre}" no está en config/maquinas.json: no le toca ninguna cuenta. Pon COMPU_NOMBRE=<nombre> en tu .env y agrégala allá.`);

// 1. actualizarse (solo si no hay cambios a medias y está en main)
try {
  const rama = git(['rev-parse', '--abbrev-ref', 'HEAD']);
  const sucio = git(['status', '--porcelain', '--untracked-files=no']);
  if (rama === 'main' && !sucio) {
    const antes = git(['rev-parse', 'HEAD']);
    const lockAntes = git(['rev-parse', 'HEAD:package-lock.json']).slice(0, 12);
    git(['pull', '--ff-only', '-q']);
    const despues = git(['rev-parse', 'HEAD']);
    if (antes !== despues) {
      log(`⬇ actualizada: ${antes.slice(0, 7)} → ${despues.slice(0, 7)}`);
      if (git(['rev-parse', 'HEAD:package-lock.json']).slice(0, 12) !== lockAntes) {
        log('📦 cambiaron las dependencias: npm install');
        spawnSync('npm', ['install', '--no-audit', '--no-fund'], { cwd: RUTAS.raiz, stdio: 'inherit' });
      }
      // ¿la versión nueva arranca? Si no, me regreso a la de antes y la fábrica sigue (no se pierde el día)
      if (spawnSync(process.execPath, [path.join(RUTAS.raiz, 'fabrica', 'salud.js')], { cwd: RUTAS.raiz, stdio: 'inherit' }).status !== 0) {
        git(['reset', '--hard', '-q', antes]);
        log(`🚑 la versión nueva (${despues.slice(0, 7)}) no arranca: regresé a ${antes.slice(0, 7)} y sigo con esa. Queda en el reporte para que se arregle.`);
        process.env.TURNO_REGRESO = `${despues.slice(0, 7)} no arrancó; se usó ${antes.slice(0, 7)}`;
      }
    } else log('✓ ya estaba al día');
  } else log(`(no me actualizo: estoy en "${rama}"${sucio ? ' con cambios sin guardar' : ''})`);
} catch (e) { log(`⚠ no pude actualizar (${String(e.message).split('\n')[0]}); sigo con la versión que tengo`); }

// 1b. guiones en espera que ya se pueden hacer (llegaron las piezas que les faltaban) regresan a la cola
if (!process.env.TURNO_REGRESO) correr('cola-guiones.js', ['liberar']);

// 2. lecciones, formatos vivos y temas calientes del equipo (todos los días)
correr('agencia/compartir.js');
// el director general revisa qué está pegando ANTES de hacer videos (catálogo vivo + temas calientes)
if (yo?.director) correr('tendencias.js');
// y lo que pega en EE. UU., solo si hay cuentas en inglés prendidas (temas calientes en inglés + fuerza de cada formato allá)
if (yo?.director && Object.values(cuentasCfg).some((c) => c.idioma === 'en' && c.activa !== false)) correr('tendencias.js', ['--en']);
// y sube las noticias del día a la cola, para que Claude escriba esos guiones (solo si hay cuentas de noticias activas)
// (una vez por idioma: las de inglés leen medios en inglés y suben a noticias-en/)
if (yo?.director) {
  const porIdioma = {};
  for (const [id, c] of Object.entries(cuentasCfg)) if (c.noticias && c.activa !== false) porIdioma[c.idioma === 'en' ? 'en' : 'es'] ??= id;
  for (const id of Object.values(porIdioma)) correr('noticias/cli.js', ['--subir-cola', '--cuenta', id]);
}
// y manda la herramienta diaria de bolsa y cripto a sus canales de Telegram (solo los mercados con "activo": true en config/diario.json)
if (yo?.director) {
  const diario = JSON.parse(fs.readFileSync(path.join(RUTAS.raiz, 'config', 'diario.json'), 'utf8'));
  for (const m of ['bolsa', 'cripto']) if (diario[m]?.activo) correr('diario/cli.js', [m, '--enviar']);
}
// y cada 15 días el radar de productos ganadores (si no toca, no hace nada; sin llaves se salta solo)
if (yo?.director) correr('../herramientas/radar.js', ['--si-toca']);

// 3. videos de mis cuentas
if (yo && !args.includes('--sin-videos')) {
  const env = yo.pesado ? {} : { ESTILOS_EXCLUIR: [process.env.ESTILOS_EXCLUIR, 'cine3d'].filter(Boolean).join(',') };
  for (const [id, n] of Object.entries(yo.cuentas || {})) {
    const c = cuentasCfg[id];
    if (!c) { log(`⚠ la cuenta "${id}" no existe en config/cuentas.json`); continue; }
    log(`\n━━ ${id}: ${n} videos ━━`);
    const soloClips = Object.keys(c.estilos || {}).every((e) => e === 'clips');
    const estado = soloClips ? correr('clips/diario.js', ['--cuenta', id], env) : correr('fabrica.js', ['--cuenta', id, '--cantidad', String(n)], env);
    if (estado !== 0) log(`⚠ ${id} terminó con error (va en el reporte)`);
  }
  if (yo.vigilar?.length) log(`\n👀 Esta compu también vigila streams en vivo de: ${yo.vigilar.join(', ')}. Eso corre aparte, siempre prendido: npm run clips-vivo -- --cuenta <id>`);
}

// 4. publicar solo (Postiz) las cuentas que ya tienen sus redes conectadas; las demás quedan en la bandeja para hacerlo a mano
if (process.env.POSTIZ_API_KEY && yo && !args.includes('--sin-videos')) {
  for (const id of Object.keys(yo.cuentas || {})) {
    if (!Object.values(cuentasCfg[id]?.postiz || {}).some(Boolean)) continue;
    log(`\n📤 publicando ${id}`);
    if (correr('clips/publicar.js', ['subir', '--cuenta', id]) !== 0) log(`⚠ no se pudo publicar ${id} (va en el reporte; los videos se quedan en la bandeja)`);
  }
} else if (!process.env.POSTIZ_API_KEY) log('(sin POSTIZ_API_KEY en el .env: no publico solo; todo queda en la bandeja)');
correr('bandeja.js');

// 5. reporte diario
correr('reporte.js');
// 6. el director general: torre, lecciones pulidas y repartidas, memo
if (yo?.director) correr('director.js');
log('✅ turno terminado');
