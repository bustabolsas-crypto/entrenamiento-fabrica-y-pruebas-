/**
 * TRAER VIDEOS del repo de entrenamiento (público) al original:
 *   - los videos que salieron bien → release "bandeja" de este repo (privado), con el nombre de la cuenta REAL
 *   - los guiones que fallaron o necesitan piezas → aprendido/entrenamiento.json en la rama "guiones" (para arreglarlos)
 *   - todos los procesados se anotan en usados/github.json (no se vuelven a mandar)
 * En el público los artifacts se borran solos en 1 día.
 *
 *   node herramientas/traer-videos.js              → lo hace (lo corre solo el workflow "Traer videos", cada 2 horas)
 *   node herramientas/traer-videos.js --probar     → solo dice qué traería, sin subir ni anotar nada
 * Necesita GH_TOKEN (en GitHub Actions es el token del workflow) y la herramienta gh.
 */
import fs from 'fs';
import path from 'path';
import os from 'os';
import { execFileSync } from 'child_process';
import { RAIZ } from '../fabrica/lib/rutas.js';
import { leerRama, subirArchivos } from '../fabrica/lib/rama-git.js';

const PUBLICO = process.env.REPO_ENTRENAMIENTO || 'bustabolsas-crypto/entrenamiento-fabrica-y-pruebas-';
const PREFIJO = process.env.PREFIJO_ARTIFACT || 'listo-';
const RAMA = process.env.RAMA_GUIONES || 'guiones';
const probar = process.argv.includes('--probar');
const gh = (...a) => execFileSync('gh', a, { cwd: RAIZ, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
const leerJSON = (ruta, def) => { try { return JSON.parse(leerRama(RAMA, ruta)[0]?.contenido || 'null') ?? def; } catch { return def; } };

const artifacts = JSON.parse(gh('api', `repos/${PUBLICO}/actions/artifacts?per_page=100`)).artifacts
  .filter((a) => a.name.startsWith(PREFIJO) && !a.expired);
const yaTraidos = new Set(leerJSON('usados/artifacts-github.json', []));
const nuevos = artifacts.filter((a) => !yaTraidos.has(a.id));
console.log(`📦 ${artifacts.length} artifact(s) en el público · ${nuevos.length} nuevo(s)`);
if (!nuevos.length) process.exit(0);

const usados = new Set(leerJSON('usados/github.json', []));
const aprendido = leerJSON('aprendido/entrenamiento.json', []);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'traer-'));
let subidos = 0;
if (!probar) { try { gh('release', 'view', 'bandeja'); } catch { gh('release', 'create', 'bandeja', '--prerelease', '--title', 'Bandeja: videos listos para publicar', '--notes', 'Videos que salieron bien en el repo de entrenamiento. El nombre empieza con la cuenta. Bájalos, publícalos y bórralos de aquí.'); } }

for (const a of nuevos) try {
  const dir = path.join(tmp, String(a.id));
  fs.mkdirSync(dir, { recursive: true });
  const zip = path.join(dir, 'a.zip');
  fs.writeFileSync(zip, execFileSync('gh', ['api', `repos/${PUBLICO}/actions/artifacts/${a.id}/zip`], { maxBuffer: 2 * 1024 * 1024 * 1024 }));
  execFileSync('unzip', ['-q', '-o', zip, '-d', dir]);
  const resumen = (() => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'output', 'resumen-render.json'), 'utf8')); } catch { return []; } })();
  console.log(`\n${a.name}: ${resumen.length} guion(es)`);
  for (const r of resumen) {
    const carpeta = { listo: 'completados', 'en-espera': 'en-espera', fallido: 'fallidos' }[r.estado];
    const g = (() => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'guiones', carpeta, r.guion), 'utf8')); } catch { return {}; } })();
    const cuenta = String(g.cuenta || 'sin-cuenta').replace(/^prueba_/, '');
    if (g._colaPrivada) usados.add(g._colaPrivada);
    if (r.estado === 'listo') {
      const mp4 = path.join(dir, r.salida);
      if (!fs.existsSync(mp4)) { console.log(`  ⚠ ${r.guion}: el video no venía en el artifact`); continue; }
      const nombre = path.join(dir, `${cuenta}--${path.basename(mp4)}`);
      fs.copyFileSync(mp4, nombre);
      if (!probar) gh('release', 'upload', 'bandeja', nombre, '--clobber');
      subidos++;
      console.log(`  ✓ ${cuenta}: ${path.basename(mp4)}`);
    } else {
      aprendido.push({ fecha: new Date().toISOString().slice(0, 10), cuenta, guion: r.guion, cola: g._colaPrivada || null, estado: r.estado, error: r.error || null, faltantes: r.faltantes || null });
      console.log(`  ✗ ${cuenta}: ${r.guion} (${r.estado}${r.error ? `: ${r.error.slice(0, 120)}` : ''}${r.faltantes ? `: falta ${r.faltantes.join(', ')}` : ''})`);
    }
  }
  yaTraidos.add(a.id);
} catch (e) { console.log(`⚠ ${a.name}: no lo pude traer (${String(e.message).split('\n')[0].slice(0, 160)}); se intenta en la siguiente vuelta`); }

if (probar) { console.log(`\n(prueba) traería ${subidos} video(s). No subí ni anoté nada.`); process.exit(0); }
subirArchivos(RAMA, {
  'usados/github.json': JSON.stringify([...usados], null, 1) + '\n',
  'usados/artifacts-github.json': JSON.stringify([...yaTraidos].slice(-500), null, 1) + '\n',
  'aprendido/entrenamiento.json': JSON.stringify(aprendido.slice(-300), null, 1) + '\n',
}, `entrenamiento: ${subidos} video(s) a la bandeja`);
console.log(`\n✓ ${subidos} video(s) en la bandeja (Releases → bandeja). Errores en la rama ${RAMA}: aprendido/entrenamiento.json`);
