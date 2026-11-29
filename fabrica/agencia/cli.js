// Prueba la agencia con un solo video:
//   npm run agencia -- --cuenta datos_que_no_sabias --tema "Derinkuyu, la ciudad bajo tierra"
//   opciones: --estilo kurzgesagt  --duracion corto|medio|largo  --producir (además lo renderiza con revisión visual)  --sin-voz
import fs from 'fs';
import path from 'path';
import { RUTAS, log, slug, asegurarCarpetas } from '../lib/rutas.js';
import { cargarCuenta } from '../lib/cuentas.js';
import { elegirEstilos } from '../lib/elegir.js';
import { elegirGanchos } from '../lib/contenido.js';
import { consumo } from '../lib/llm.js';
import { crearGuion } from './index.js';
import { compartirLecciones } from './compartir.js';

const args = process.argv.slice(2);
const valor = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : undefined);
const cuentaId = valor('--cuenta');
if (!cuentaId) {
  console.log('Uso: npm run agencia -- --cuenta <id> [--tema "..."] [--formato id] [--producto id] [--estilo id] [--duracion corto] [--producir] [--sin-voz]');
  process.exit(1);
}
asegurarCarpetas();
compartirLecciones();
const cuenta = cargarCuenta(cuentaId);
const estilo = valor('--estilo') || elegirEstilos(cuenta, 1)[0];
const [gancho] = elegirGanchos(1, {});
log(`Agencia: ${cuenta.handle} · estilo ${estilo}`);
// --producto <id>: vende un producto de contenido/productos/<id>/ con una historia (prepara antes las fotos con npm run producto)
const { cargarProducto } = await import('../lib/ventas.js');
let producto;
if (valor('--producto')) {
  try { producto = cargarProducto(valor('--producto')); } catch (e) { console.log(`✗ ${e.message}`); process.exit(1); }
}
const guion = await crearGuion({ cuentaId, estilo, tema: valor('--tema'), formato: valor('--formato'), gancho, duracion: valor('--duracion') || cuenta.duracion || 'corto', producto });
const archivo = path.join(RUTAS.guiones.pendientes, `${new Date().toISOString().slice(0, 10)}-${cuentaId}-${slug(guion.titulo)}.json`);
fs.writeFileSync(archivo, JSON.stringify(guion, null, 2) + '\n');
log(`Guion: ${path.relative(RUTAS.raiz, archivo)}`);
if (valor('--guardar')) fs.copyFileSync(archivo, path.resolve(valor('--guardar'))); // copia en una ruta fija (la usa GitHub)
for (const r of guion._agencia.rondas) log(`  ronda ${r.ronda}: ${r.puntaje} (${r.problemas.length + r.fallas.length} observaciones)`);
if (args.includes('--producir')) {
  const { producirVideo } = await import('../producir.js');
  const r = await producirVideo(archivo, { sinVoz: args.includes('--sin-voz'), revisionVisual: true, hilos: valor('--hilos') ? Number(valor('--hilos')) : undefined });
  log(`Resultado: ${r.estado} ${r.salida ? path.relative(RUTAS.raiz, r.salida) : ''}`);
}
log(`IA: ${consumo.llamadas} llamadas, ${consumo.entrada + consumo.salida} tokens`);
