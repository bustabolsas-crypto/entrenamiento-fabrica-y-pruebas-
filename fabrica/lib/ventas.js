// ESTRATEGIA DE VENTA (config/ventas.json + VENDER-CON-HISTORIAS.md).
// Decide, video por video, cómo vende cada cuenta:
//   - cuentas de curso: todos cierran con una mención breve del curso; cada 8, uno dedica la mitad a explicar qué aprendes y qué ganas.
//   - cuentas de un producto: mezcla de historia, entretenimiento, demostración y anuncio directo.
//   - cuenta general de la tienda: la historia de cada producto con su link.
// El número de video sale de la fecha (igual en todas las compus y en las sesiones de Claude), así la mezcla sale pareja.
import fs from 'fs';
import path from 'path';
import { RUTAS } from './rutas.js';

const ARCH_CONFIG = path.join(RUTAS.raiz, 'config', 'ventas.json');
const ARCH_ESTADO = path.join(RUTAS.raiz, 'output', 'estado-ventas.json');
const leer = (f, def) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return def; } };

export const cargarVentas = () => leer(ARCH_CONFIG, { curso: {}, tienda: {} });

/** Reparte una mezcla { a: 2, b: 3 } en una secuencia que se repite: a b a b b ... */
const secuencia = (mezcla) => {
  const lista = [];
  const restantes = { ...mezcla };
  const total = Object.values(mezcla).reduce((s, n) => s + n, 0);
  for (let i = 0; i < total; i++) {
    const [k] = Object.entries(restantes).sort((x, y) => y[1] / mezcla[y[0]] - x[1] / mezcla[x[0]] || y[1] - x[1])[0];
    lista.push(k);
    restantes[k]--;
  }
  return lista;
};

/**
 * Plan de los siguientes `cantidad` videos de una cuenta. Con avanzar=true los cuenta como hechos.
 * Regresa [{ tipo, cierre: 'curso'|'producto'|'sigue', enfocado, formato?, curso?, producto?, aviso? }] o null si la cuenta no vende.
 */
export const planDeVenta = (cuentaId, cuenta, cantidad = 1, { avanzar = true } = {}) => {
  const vende = cuenta?.vende;
  if (!vende) return null;
  const cfg = cargarVentas();
  // Número de video SIN depender de un archivo de esta compu: los encargos los escribe Claude en una sesión nueva cada día
  // (sin memoria) y hay varias compus. Base = días desde 2026-01-01 × videos por día; más los que ya se pidieron hoy aquí.
  const estado = leer(ARCH_ESTADO, {});
  const hoy = new Date().toISOString().slice(0, 10);
  const porDia = Math.max(1, cuenta.videosPorDia || cantidad);
  const dia = Math.floor((Date.parse(hoy) - Date.parse('2026-01-01')) / 86400000);
  const yaHoy = estado[cuentaId]?.fecha === hoy ? estado[cuentaId].hoy : 0;
  const hechos = dia * porDia + yaHoy;
  const plan = [];
  for (let k = 0; k < cantidad; k++) {
    const n = hechos + k; // número de video de esta cuenta (desde 0)
    if (vende.tipo === 'curso') {
      const c = cfg.curso || {};
      const curso = c.cursos?.[vende.curso] || { nombre: vende.curso };
      if (curso.activo === false) { plan.push({ tipo: 'valor', cierre: 'sigue', enfocado: false, pendiente: `el curso "${vende.curso}" todavía no está activo` }); continue; }
      const cada5 = c.mencionanDeCada5 ?? 3;
      const enfocado = (n + 1) % (c.enfocadoCada ?? 30) === 0;
      // en cada bloque de 5, los primeros `cada5` (salteados) mencionan el curso: 0,1,3 con 3 de 5
      const posiciones = [0, 1, 3, 2, 4].slice(0, cada5); // con 5 de 5, todos
      // cuentas en inglés: los textos del curso salen de curso.en (nativos, no traducidos al vuelo)
      const ingles = cuenta.idioma === 'en';
      plan.push({ tipo: enfocado ? 'curso_enfocado' : 'valor', cierre: enfocado || posiciones.includes(n % 5) ? 'curso' : 'sigue', enfocado, curso, aviso: ingles ? curso.en?.aviso : curso.aviso });
    } else if (vende.tipo === 'producto') {
      const t = cfg.tienda || {};
      const seq = secuencia(t.mezclaCuentaProducto || { historia: 1 });
      const tipo = seq[n % seq.length];
      const formatos = t.formatosPorTipo?.[tipo] || [];
      // cuántas veces ya salió este tipo antes: así rota entre sus formatos (sketch, reto, usos raros...)
      const vez = Math.floor(n / seq.length) * seq.filter((x) => x === tipo).length + seq.slice(0, n % seq.length).filter((x) => x === tipo).length;
      plan.push({ tipo, cierre: 'producto', enfocado: false, producto: vende.producto, formato: formatos[vez % Math.max(1, formatos.length)] });
    } else if (vende.tipo === 'tienda') {
      const productos = vende.productos || [];
      const t = cfg.tienda || {};
      const formatos = t.formatosPorTipo?.historia || [];
      plan.push({ tipo: 'historia', cierre: 'producto', enfocado: false, producto: productos[n % Math.max(1, productos.length)], formato: formatos[Math.floor(n / Math.max(1, productos.length)) % Math.max(1, formatos.length)] });
    }
  }
  if (avanzar) {
    estado[cuentaId] = { fecha: hoy, hoy: yaHoy + cantidad };
    fs.mkdirSync(path.dirname(ARCH_ESTADO), { recursive: true });
    fs.writeFileSync(ARCH_ESTADO, JSON.stringify(estado, null, 2) + '\n');
  }
  return plan;
};

/** Instrucciones para el guionista según el plan de ese video. En inglés usa los textos de curso.en. */
export const bloqueVenta = (v, idioma = 'es') => {
  if (!v || v.pendiente) return ''; // curso que todavía no se vende: el video cierra con el CTA normal de la cuenta
  if (idioma === 'en') {
    if (!v.curso) return '';
    const c = v.curso.en;
    // sin textos en inglés del curso NO se menciona: nunca le pasamos al guionista frases en español para el cierre
    if (!c) return 'CLOSING: this video does NOT mention any course; end with "follow for part 2" or a question to comment on.\n';
    if (v.enfocado) {
      return `THIS VIDEO IS FOR THE COURSE: the first half is value (an amazing story or fact about the topic) and the second half explains ${c.nombre}:
what you learn (${(c.queAprendes || []).join('; ')}), what you get (${c.ganas || 'the skill'}) and who it's for. No promises of money or results. End with: "${c.cta}".\n`;
    }
    if (v.cierre === 'curso') {
      return `CLOSE WITH THE COURSE (super short): the video is pure value and the LAST line is only this mention (14 words max): "${(c.cierreCorto || c.cta).replace(/\.$/, '')}". Don't spend more time on it. No promises of gains.\n`;
    }
    return 'CLOSING: this video does NOT mention the course; end with "follow for part 2" or a question to comment on.\n';
  }
  if (v.curso) {
    const c = v.curso;
    if (v.enfocado) {
      return `ESTE VIDEO ES PARA EL CURSO: la primera mitad es valor (una historia o dato increíble del tema) y la segunda mitad explica ${c.nombre}:
qué aprendes (${(c.queAprendes || []).join('; ')}), qué ganas (${c.ganas || 'la habilidad'}) y para quién es. Sin prometer dinero ni resultados. Cierra con: "${c.cta}".\n`;
    }
    if (v.cierre === 'curso') {
      return `CIERRE CON EL CURSO (súper breve): el video es de puro valor y la ÚLTIMA frase es solo esta mención (máximo 14 palabras): "${(c.cierreCorto || c.cta).replace(/\.$/, '')}". No le dediques más tiempo. Sin prometer ganancias.\n`;
    }
    return 'CIERRE: este video NO menciona el curso; cierra con "sigue para la parte 2" o una pregunta para comentar.\n';
  }
  return '';
};

/** Ficha de un producto (contenido/productos/<id>/producto.json) + sus fotos preparadas en public/productos/<id>/. */
export const cargarProducto = (id) => {
  const ficha = path.join(RUTAS.raiz, 'contenido', 'productos', id, 'producto.json');
  const p = leer(ficha, null);
  if (!p) throw new Error(`No existe ${path.relative(RUTAS.raiz, ficha)} (créala con: npm run producto -- nuevo ${id})`);
  const dir = path.join(RUTAS.raiz, 'remotion-app', 'public', 'productos', id);
  const fotos = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.png')).sort() : [];
  if (!fotos.length) throw new Error(`Primero prepara las fotos: npm run producto -- ${id}`);
  // medida del PNG sin librerías: ancho y alto vienen en los bytes 16-23
  p.fotos = fotos.map((f) => {
    const b = fs.readFileSync(path.join(dir, f));
    const w = b.readUInt32BE(16);
    const h = b.readUInt32BE(20);
    return { ruta: `productos/${id}/${f}`, proporcion: Math.round((w / h) * 1000) / 1000 };
  });
  p.id = id;
  return p;
};
