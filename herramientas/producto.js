#!/usr/bin/env node
/**
 * FÁBRICA DE ANUNCIOS DE PRODUCTO (para la tienda).
 * Tú pones las fotos y una ficha; esto hace las fotos sin fondo y N guiones de anuncio distintos.
 *
 *   npm run producto -- ejemplo                 → prepara las fotos de contenido/productos/ejemplo/
 *   npm run producto -- ejemplo --guiones 10    → además deja 10 guiones en guiones/pendientes/ (luego: npm run lote)
 *   npm run producto -- ejemplo --historias 4   → encargo de 4 videos (historia, sketch, prueba...) para que Claude escriba los guiones
 *                                                 (--gemini: los hace la agencia con Gemini, solo de respaldo)
 *   npm run producto -- nuevo mi-producto       → crea la carpeta con una ficha para llenar
 *
 * Carpeta del producto: contenido/productos/<id>/
 *   producto.json   la ficha (ver contenido/productos/LEEME.md)
 *   *.jpg / *.png   las fotos (de preferencia el producto solo, buena luz)
 * Sale:
 *   remotion-app/public/productos/<id>/foto-1.png ...   fotos recortadas sin fondo
 *   contenido/productos/<id>/cuadricula-foto-1.png      la foto con una cuadrícula 0-1 para elegir puntos (x, y)
 *
 * Regla de oro: el guion solo dice lo que está en la ficha. Nada de reseñas, testimonios ni cifras inventadas.
 */
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { leerGuion } from '../fabrica/lib/leer-guion.js';
import { precioDicho } from '../fabrica/lib/letras.js';

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
const opcion = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const sueltos = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));

if (sueltos[0] === 'nuevo') {
  const id = sueltos[1];
  if (!id) { console.log('Uso: npm run producto -- nuevo <id>'); process.exit(1); }
  const dir = path.join(RAIZ, 'contenido', 'productos', id);
  fs.mkdirSync(dir, { recursive: true });
  const ficha = JSON.parse(fs.readFileSync(path.join(RAIZ, 'contenido', 'productos', 'ejemplo', 'producto.json'), 'utf8'));
  ficha.nombre = 'Nombre del producto';
  fs.writeFileSync(path.join(dir, 'producto.json'), JSON.stringify(ficha, null, 2) + '\n');
  console.log(`✓ Carpeta lista: contenido/productos/${id}/\n  1) Pon ahí las fotos del producto.\n  2) Llena producto.json (copia el estilo del ejemplo).\n  3) npm run producto -- ${id}`);
  process.exit(0);
}

const id = sueltos[0];
if (!id) { console.log('Uso: npm run producto -- <id> [--guiones N]'); process.exit(1); }
const dir = path.join(RAIZ, 'contenido', 'productos', id);
const rutaFicha = path.join(dir, 'producto.json');
if (!fs.existsSync(rutaFicha)) { console.log(`✗ No existe ${path.relative(RAIZ, rutaFicha)}. Créala con: npm run producto -- nuevo ${id}`); process.exit(1); }
const p = leerGuion(rutaFicha);

// ── 1. Fotos sin fondo ──────────────────────────────────────────────
const fotos = (p.fotos?.length ? p.fotos : fs.readdirSync(dir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f) && !f.startsWith('cuadricula-')).sort());
if (!fotos.length) { console.log(`✗ No hay fotos en contenido/productos/${id}/`); process.exit(1); }
const salida = path.join(RAIZ, 'remotion-app', 'public', 'productos', id);
fs.mkdirSync(salida, { recursive: true });
const py = String.raw`
import sys, io
from PIL import Image, ImageDraw, ImageFont
ent, sal, cuad = sys.argv[1], sys.argv[2], sys.argv[3]
im = Image.open(ent).convert('RGBA')
a = im.getchannel('A')
w, h = im.size
esquinas = [a.getpixel((0, 0)), a.getpixel((w - 1, 0)), a.getpixel((0, h - 1)), a.getpixel((w - 1, h - 1))]
import numpy as np
rgb = np.asarray(im.convert('RGB')).astype(int)
borde = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
fondo_liso = max(esquinas) > 10 and borde.std(axis=0).max() < 40
if fondo_liso:  # fondo de un solo color (foto de catálogo): lo quitamos desde las orillas
    from scipy import ndimage
    color = np.median(borde, axis=0)
    cerca = np.abs(rgb - color).max(axis=2) < 28
    etiquetas, _ = ndimage.label(cerca)
    tocan = set(np.unique(np.concatenate([etiquetas[0], etiquetas[-1], etiquetas[:, 0], etiquetas[:, -1]]))) - {0}
    fuera = np.isin(etiquetas, list(tocan))
    alfa = (~fuera).astype(np.uint8) * 255
    alfa = ndimage.binary_fill_holes(alfa > 0).astype(np.uint8) * 255
    from PIL import ImageFilter
    a2 = Image.fromarray(alfa).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1))
    im.putalpha(a2)
    print('fondo liso quitado')
elif max(esquinas) > 10:  # fondo con cosas: lo quita la IA de recorte (rembg)
    import os
    from rembg import remove, new_session
    # isnet-general-use: buena calidad para productos y pesa ~170 MB (el de por defecto pesa 1 GB y es lento)
    im = remove(im, session=new_session(os.environ.get('QUITAFONDO', 'isnet-general-use'))).convert('RGBA')
    print('fondo quitado')
else:
    print('ya venía sin fondo')
caja = im.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox()
if caja: im = im.crop(caja)
if im.height > 1600:
    im = im.resize((round(im.width * 1600 / im.height), 1600), Image.LANCZOS)
elif im.height < 1100:  # foto chica (de internet): la agrandamos con cuidado y le damos nitidez
    from PIL import ImageFilter
    im = im.resize((round(im.width * 1200 / im.height), 1200), Image.LANCZOS)
    r, g, b, a = im.split()
    rgb = Image.merge('RGB', (r, g, b)).filter(ImageFilter.UnsharpMask(radius=2, percent=80, threshold=2))
    im = Image.merge('RGBA', (*rgb.split(), a))
    print('agrandada', file=sys.stderr)
im.save(sal)
# cuadrícula de ayuda para elegir puntos x,y (0 a 1)
g = Image.new('RGBA', im.size, (235, 235, 235, 255)); g.alpha_composite(im)
d = ImageDraw.Draw(g)
try: f = ImageFont.truetype('DejaVuSans-Bold.ttf', max(14, im.width // 30))
except Exception: f = ImageFont.load_default()
for i in range(1, 10):
    x = im.width * i / 10; y = im.height * i / 10
    d.line([(x, 0), (x, im.height)], fill=(255, 0, 80, 140), width=2)
    d.line([(0, y), (im.width, y)], fill=(255, 0, 80, 140), width=2)
    d.text((x + 3, 3), f'{i/10:.1f}', fill=(200, 0, 60, 255), font=f)
    d.text((3, y + 3), f'{i/10:.1f}', fill=(200, 0, 60, 255), font=f)
g.convert('RGB').save(cuad)
print(f'{im.width}x{im.height}')
`;
const rutasPublic = [];
for (const [i, f] of fotos.entries()) {
  const nombre = `foto-${i + 1}.png`;
  const r = spawnSync('python3', ['-c', py, path.join(dir, f), path.join(salida, nombre), path.join(dir, `cuadricula-${nombre}`)], { encoding: 'utf8' });
  if (r.status !== 0) {
    const err = (r.stderr || '').split(/[\r\n]+/).filter((l) => l && !/%\|/.test(l));
    console.log(`✗ ${f}: no se pudo preparar.\n${err.slice(-3).join('\n')}`);
    if (/No module named 'rembg'/.test(r.stderr)) console.log('  Instala el quitafondos una vez: pip install rembg onnxruntime');
    process.exit(1);
  }
  const [que, medida] = r.stdout.trim().split('\n');
  console.log(`✓ ${f} → public/productos/${id}/${nombre} (${que}, ${medida})`);
  const [an, al] = medida.split('x').map(Number);
  rutasPublic.push({ ruta: `productos/${id}/${nombre}`, proporcion: Math.round((an / al) * 1000) / 1000 });
}
console.log(`  Para elegir puntos (x, y) de beneficios y detalles, abre contenido/productos/${id}/cuadricula-foto-1.png\n`);

// ── 2. Videos-historia: los escribe Claude (cola de guiones); Gemini solo es respaldo ─
const historias = Number(opcion('--historias', 0));
if (historias) {
  const cuenta = opcion('--cuenta', p.cuenta || 'producto_ganador_1');
  if (args.includes('--gemini')) {
    // respaldo: la agencia con Gemini (necesita GEMINI_API_KEY en el .env)
    const angulos = ['producto_historia_origen', 'producto_por_que_es_asi', 'producto_momento_de_vida', 'producto_genio_detras'];
    for (let n = 0; n < historias; n++) {
      spawnSync(process.execPath, [path.join(RAIZ, 'fabrica', 'agencia', 'cli.js'), '--cuenta', cuenta, '--producto', id, '--formato', angulos[n % angulos.length]], { cwd: RAIZ, stdio: 'inherit' });
    }
  } else {
    const r = spawnSync(process.execPath, [path.join(RAIZ, 'fabrica', 'cola-guiones.js'), 'encargo', '--cuenta', cuenta, '--cantidad', String(historias)], { cwd: RAIZ, stdio: 'inherit' });
    if (r.status === 0) console.log(`\n✍ Encargo listo. Dile a Claude: "escribe los guiones de output/encargo-${cuenta}.md y súbelos a la cola".\n  (la cuenta ${cuenta} debe tener "vende": { "tipo": "producto", "producto": "${id}" } en config/cuentas.json)`);
  }
}

// ── 3. Anuncios directos (sin IA) ───────────────────────────────────
const cuantos = Number(opcion('--guiones', 0));
if (!cuantos) process.exit(0);

const falta = ['nombre', 'precio', 'beneficios'].filter((k) => !p[k] || (Array.isArray(p[k]) && !p[k].length));
if (falta.length) { console.log(`✗ A la ficha le falta: ${falta.join(', ')}`); process.exit(1); }
const cuenta = opcion('--cuenta', p.cuenta || 'producto_ganador_1');
const fotoDe = (n) => rutasPublic[n % rutasPublic.length];
const foto = (n) => fotoDe(n).ruta;
const dicho = (t) => String(t).replace(/\$\s?[\d,.]+/g, (m) => precioDicho(m));
const ganchos = [...(p.ganchos || []), ...(p.problema ? [`¿${p.problema.replace(/^¿|\?$/g, '')}?`] : [])];
if (!ganchos.length) ganchos.push(`Mira lo que hace ${p.nombre}`);
const rotar = (arr, n) => arr.map((_, i) => arr[(i + n) % arr.length]);
const bens = p.beneficios.map((b) => (typeof b === 'string' ? { texto: b } : b));

const escenasDe = (n) => {
  const esc = [];
  let g = ganchos[n % ganchos.length];
  if (!g.includes('*')) { const larga = [...g.matchAll(/[\p{L}]+/gu)].map((m) => m[0]).sort((a, b) => b.length - a.length)[0]; if (larga) g = g.replace(larga, `*${larga}*`); }
  esc.push({ pieza: 'Producto', narracion: g, props: { modo: 'heroe', imagen: foto(n), frase: p.frasesCortas?.[n % (p.frasesCortas.length || 1)] ?? p.nombre, sello: p.sello } });
  const comparar = p.problema && p.solucion ? { pieza: 'Producto', narracion: p.comparacionDicha ?? `Sin él: ${p.problema.toLowerCase()}. Con él: ${p.solucion.toLowerCase()}.`, props: { modo: 'comparar', imagen: foto(n), sin: p.sinCorto ?? p.problema, con: p.conCorto ?? p.solucion } } : null;
  // variaciones: unas veces SIN/CON antes de los beneficios, otras después
  if (comparar && n % 2 === 0) esc.push(comparar);
  const lista = rotar(bens, n).slice(0, Math.min(3, bens.length));
  esc.push({
    pieza: 'Producto',
    narracion: (() => { const t = lista.map((b, i) => { const x = b.dicho ?? b.texto; return i ? x.charAt(0).toLowerCase() + x.slice(1) : x.charAt(0).toUpperCase() + x.slice(1); }).join(', '); return t + '.'; })(),
    props: { modo: 'beneficios', imagen: foto(n + 1), nombre: p.nombre, beneficios: lista.map(({ texto, x, y }) => ({ texto, x, y })) },
  });
  if (comparar && n % 2 === 1) esc.push(comparar);
  const detalles = p.detalles || [];
  if (detalles.length) {
    const d = detalles[n % detalles.length];
    esc.push({ pieza: 'Producto', narracion: d.dicho ?? d.etiqueta, props: { modo: 'detalle', imagen: foto(n), punto: { x: d.x ?? 0.5, y: d.y ?? 0.3 }, etiqueta: d.etiqueta, frase: d.frase } });
  }
  const cta = p.cta || 'Link en el perfil';
  const antes = p.precioAntes ? `Antes ${dicho(p.precioAntes).replace(/ pesos$/, '')}, ` : '';
  esc.push({ pieza: 'Producto', narracion: `${antes}hoy ${dicho(p.precio)}. ${p.ctaDicho ?? cta}.`, props: { modo: 'precio', imagen: foto(n), nombre: p.nombre, precio: p.precio, precioAntes: p.precioAntes, cta } });
  for (const [k, e] of esc.entries()) { e.props.proporcion = rutasPublic.find((r) => r.ruta === e.props.imagen)?.proporcion; void k; if (p.acento) e.props.acento = p.acento; if (p.fondo) e.props.fondo = p.fondo; if (p.oscuro) e.props.oscuro = true; if (p.ambiente) e.props.ambiente = p.ambiente; }
  return esc;
};

const pend = path.join(RAIZ, 'guiones', 'pendientes');
fs.mkdirSync(pend, { recursive: true });
const hoy = new Date().toISOString().slice(0, 10);
for (let n = 0; n < cuantos; n++) {
  const guion = {
    cuenta,
    estilo: 'producto',
    titulo: `${p.nombre} · anuncio ${n + 1}`,
    descripcionPost: p.descripcionPost ?? `${p.nombre}. ${p.cta || 'Link en el perfil'}.`,
    hashtags: p.hashtags ?? [],
    gancho: 'problema',
    formato: 'anuncio_producto',
    escenas: escenasDe(n),
  };
  const nombre = `${hoy}-${cuenta}-${id}-${n + 1}.json`;
  fs.writeFileSync(path.join(pend, nombre), JSON.stringify(guion, null, 2) + '\n');
  console.log(`✓ guiones/pendientes/${nombre} (${guion.escenas.length} escenas)`);
}
console.log(`\nSigue: npm run lote -- --revisar   (hojas rápidas)  y luego  npm run lote`);
