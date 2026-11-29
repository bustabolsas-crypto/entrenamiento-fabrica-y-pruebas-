#!/usr/bin/env node
/**
 * TORRE DE CONTROL: junta los reportes diarios de todas las compus (rama `reportes`) con la pirámide
 * (config/organizacion.json) y la cuota de cada compu (config/maquinas.json). Lo ve el director general.
 *
 *   npm run torre                       → output/torre/<fecha>.html (abre en el navegador o el teléfono) y .md
 *   npm run torre -- --fecha 2026-11-25 [--local .trabajo/reportes] [--avisar]
 *
 * Con IA (Gemini), cada director escribe su resumen y qué hacer mañana. Con --avisar manda el resumen a Telegram.
 */
import fs from 'fs';
import path from 'path';
import { RUTAS, log } from './lib/rutas.js';
import { leerRama } from './lib/rama-git.js';
import { pedirJSON } from './lib/llm.js';
import { fechaLocal } from './reporte.js';
import { ubicarCuenta } from './lib/formatos.js';

const args = process.argv.slice(2);
const opt = (n, def) => { const i = args.indexOf(`--${n}`); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : def; };
const leer = (f) => JSON.parse(fs.readFileSync(path.join(RUTAS.raiz, f), 'utf8'));
const hayIA = process.env.LLM !== 'ninguno' && (process.env.GEMINI_API_KEY || process.env.LLM === 'grabado' || process.env.OPENAI_API_KEY || process.env.LLM_URL);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Junta reportes + pirámide + cuotas. Puro (sin red): sirve para probar. */
export const armarTorre = ({ reportes, org, maquinas, cuentas = {}, fecha }) => {
  const delDia = reportes.filter((r) => r.fecha === fecha);
  const porCuenta = {};
  for (const r of delDia) {
    for (const [id, c] of Object.entries(r.cuentas || {})) {
      const t = (porCuenta[id] ||= { hechos: 0, fallidos: 0, publicados: 0, errores: [], compus: new Set(), revisor: [] });
      t.hechos += c.hechos.length; t.fallidos += c.fallidos.length; t.publicados += c.publicados;
      t.errores.push(...c.fallidos.map((f) => f.error));
      t.revisor.push(...c.hechos.map((h) => h.revisor ?? h.agencia).filter((x) => typeof x === 'number'));
      t.compus.add(r.compu);
    }
  }
  const meta = {};
  for (const m of Object.values(maquinas.maquinas || {})) for (const [id, n] of Object.entries(m.cuentas || {})) meta[id] = (meta[id] || 0) + n;
  const fila = (id) => {
    const t = porCuenta[id] || { hechos: 0, fallidos: 0, publicados: 0, errores: [], compus: new Set(), revisor: [] };
    const m = meta[id] || 0;
    return { id, ...t, compus: [...t.compus], meta: m, activa: m > 0, calidad: t.revisor.length ? Math.round(t.revisor.reduce((a, b) => a + b, 0) / t.revisor.length) : null };
  };
  // cumplido = lo hecho por las cuentas que tienen cuota (las que están en espera no cuentan para el %)
  const suma = (filas) => filas.reduce((s, f) => ({ hechos: s.hechos + f.hechos, cumplido: s.cumplido + (f.meta ? Math.min(f.hechos, f.meta) : 0), meta: s.meta + f.meta, fallidos: s.fallidos + f.fallidos, publicados: s.publicados + f.publicados }), { hechos: 0, cumplido: 0, meta: 0, fallidos: 0, publicados: 0 });
  // cada cuenta (no pausada) en su técnica y su rama
  const pausadas = new Set(org.pausadas || []);
  const lugar = {};
  for (const [id, c] of Object.entries(cuentas)) if (!pausadas.has(id)) lugar[id] = ubicarCuenta(c, org);
  const tecnicas = org.tecnicas.map((tq) => {
    const ramas = org.ramas.map((r) => {
      const filas = Object.keys(lugar).filter((id) => lugar[id].tecnica === tq.id && lugar[id].rama === r.id).map(fila);
      return { ...r, filas, total: suma(filas) };
    }).filter((r) => r.filas.length);
    return { ...tq, ramas, total: suma(ramas.map((r) => r.total)) };
  });
  const sinRama = [...Object.keys(porCuenta).filter((id) => !lugar[id] && !pausadas.has(id)), ...Object.keys(lugar).filter((id) => lugar[id].rama === 'sin_rama')].map(fila);
  // compus: quién reportó, versión, alertas
  const versiones = {};
  for (const r of delDia) versiones[r.version] = (versiones[r.version] || 0) + 1;
  // la versión que tiene la mayoría; si no hay mayoría clara, no se acusa a nadie
  const [versionComun, cuantas] = Object.entries(versiones).sort((a, b) => b[1] - a[1])[0] || [];
  const hayMayoria = cuantas > delDia.length / 2;
  const compus = [...new Set([...Object.keys(maquinas.maquinas || {}), ...reportes.map((r) => r.compu)])].map((nombre) => {
    const r = delDia.find((x) => x.compu === nombre);
    const ultimo = reportes.filter((x) => x.compu === nombre).map((x) => x.fecha).sort().pop();
    return {
      nombre, reporto: !!r, ultimo, ...(r ? r.totales : {}), equipo: r?.equipo, version: r?.version,
      alertas: [...(r?.alertas || []), ...(!r ? ['no reportó hoy'] : []), ...(r && hayMayoria && r.version !== versionComun ? ['versión vieja: que corra npm run turno'] : [])],
    };
  });
  return { fecha, tecnicas, sinRama, compus, total: suma(tecnicas.map((t) => t.total)) };
};

const pct = (t) => (t.meta ? `${Math.round((t.cumplido / t.meta) * 100)}%` : '—');

const aMarkdown = (T, resumenes) => {
  const md = [`# Torre de control · ${T.fecha}`, '', `**${T.total.hechos} videos** de ${T.total.meta} (${pct(T.total)}) · ${T.total.publicados} publicados · ${T.total.fallidos} fallidos`, ''];
  for (const tq of T.tecnicas) {
    md.push(`## ${tq.nombre} — ${tq.total.hechos}/${tq.total.meta} (${pct(tq.total)})`, '');
    if (resumenes?.[tq.id]) md.push(`> ${resumenes[tq.id]}`, '');
    if (!tq.ramas.length) md.push('Sin cuentas todavía.', '');
    for (const r of tq.ramas) {
      md.push(`- **${r.nombre}**: ${r.total.hechos}/${r.total.meta}`);
      for (const f of r.filas) md.push(`  - ${f.id}${f.activa ? '' : ' (en espera)'}: ${f.hechos}/${f.meta || '—'} hechos, ${f.publicados} publicados${f.fallidos ? `, ${f.fallidos} fallidos (${f.errores[0]})` : ''}${f.calidad !== null ? `, calidad ${f.calidad}` : ''}`);
    }
    md.push('');
  }
  if (T.sinRama.length) md.push('## Cuentas sin lugar en la pirámide', '', ...T.sinRama.map((f) => `- ${f.id}: ${f.hechos} hechos (ponle "generos" u "objetivo" en config/cuentas.json)`), '');
  md.push('## Compus', '', '| Compu | Reportó | Hechos | Fallidos | Render prom. | Disco libre | Alertas |', '|---|---|---|---|---|---|---|',
    ...T.compus.map((c) => `| ${c.nombre} | ${c.reporto ? 'sí' : `no (último: ${c.ultimo || 'nunca'})`} | ${c.hechos ?? '—'} | ${c.fallidos ?? '—'} | ${c.renderPromedioSeg ? `${c.renderPromedioSeg} s` : '—'} | ${c.equipo?.discoLibreGB ?? '—'} GB | ${c.alertas.join('; ') || '—'} |`));
  return md.join('\n');
};

const aHTML = (T, resumenes) => {
  const barra = (t) => { const p = t.meta ? Math.min(100, Math.round((t.cumplido / t.meta) * 100)) : 0; return `<span class="barra"><i style="width:${p}%"></i></span><b>${t.hechos}</b>/${t.meta || '—'}`; };
  const dirs = T.tecnicas.map((tq) => `<section><h2>${esc(tq.nombre)} ${barra(tq.total)}</h2>${resumenes?.[tq.id] ? `<p class="nota">${esc(resumenes[tq.id])}</p>` : ''}${tq.ramas.length ? tq.ramas.map((r) => `<div class="sup"><h4>${esc(r.nombre)} ${barra(r.total)}</h4><table>${r.filas.map((f) => `<tr class="${f.meta && f.hechos < f.meta ? 'bajo' : ''}"><td>${esc(f.id)}${f.activa ? '' : ' <span class="vacio">en espera</span>'}</td><td>${f.hechos}/${f.meta || '—'}</td><td>${f.publicados} pub.</td><td>${f.fallidos ? `<span class="mal">${f.fallidos} fallidos</span>` : ''}</td><td>${f.calidad ?? ''}</td></tr>`).join('')}</table></div>`).join('') : '<p class="vacio">sin cuentas todavía</p>'}</section>`).join('');
  const compus = `<section><h2>Compus</h2><table><tr><th>Compu</th><th>Hechos</th><th>Fallidos</th><th>Render</th><th>Disco</th><th>Alertas</th></tr>${T.compus.map((c) => `<tr class="${c.alertas.length ? 'bajo' : ''}"><td>${esc(c.nombre)}</td><td>${c.hechos ?? '—'}</td><td>${c.fallidos ?? '—'}</td><td>${c.renderPromedioSeg ? `${c.renderPromedioSeg} s` : '—'}</td><td>${c.equipo?.discoLibreGB ?? '—'} GB</td><td>${esc(c.alertas.join('; '))}</td></tr>`).join('')}</table></section>`;
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Torre de control ${T.fecha}</title>
<style>body{font:15px/1.5 system-ui,sans-serif;margin:0 auto;max-width:860px;padding:16px;color:#1d1d1b;background:#fafaf7}h1{font-size:22px;margin:0 0 4px}h2{font-size:18px;margin:24px 0 8px}h4{margin:8px 0 4px;font-weight:600}section{background:#fff;border:1px solid #e3e1da;border-radius:12px;padding:12px 16px;margin:12px 0}summary{cursor:pointer;font-weight:600;padding:6px 0}.sup{margin-left:12px}table{border-collapse:collapse;width:100%;font-size:14px}td,th{padding:4px 8px;border-bottom:1px solid #eee;text-align:left}tr.bajo td{background:#fff6e5}.mal{color:#b3261e}.vacio{color:#999;margin:0 0 6px 12px}.nota{background:#eef4ff;border-radius:8px;padding:8px 12px}.barra{display:inline-block;width:90px;height:8px;background:#eee;border-radius:4px;margin:0 8px;vertical-align:middle}.barra i{display:block;height:100%;background:#1d9e75;border-radius:4px}.top{color:#555}</style></head>
<body><h1>Torre de control · ${T.fecha}</h1><p class="top">${barra(T.total)} videos · ${T.total.publicados} publicados · ${T.total.fallidos} fallidos</p>${dirs}${T.sinRama.length ? `<section><h2>Cuentas sin lugar en la pirámide</h2><p>${T.sinRama.map((f) => esc(f.id)).join(', ')}</p></section>` : ''}${compus}</body></html>`;
};

if (process.argv[1] && path.resolve(process.argv[1]).endsWith('torre.js')) {
  const fecha = opt('fecha', fechaLocal());
  let reportes;
  if (opt('local')) {
    const dir = path.resolve(opt('local'));
    reportes = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
  } else {
    reportes = leerRama('reportes').filter((a) => a.ruta.endsWith('.json')).map((a) => { try { return JSON.parse(a.contenido); } catch { return null; } }).filter(Boolean);
  }
  const T = armarTorre({ reportes, org: leer('config/organizacion.json'), maquinas: leer('config/maquinas.json'), cuentas: leer('config/cuentas.json').cuentas, fecha });
  let resumenes = null;
  if (hayIA && T.total.hechos) {
    try {
      resumenes = await pedirJSON(
        'Eres el equipo de directores de una fábrica de videos (un director por técnica: 2D, 3D, 2D+3D, clips). Cada director resume SU técnica en 2 frases: cómo fue el día y la acción más importante para mañana. Directo, en español mexicano, con números.',
        `Datos del día (JSON):\n${JSON.stringify({ tecnicas: T.tecnicas.map((tq) => ({ id: tq.id, nombre: tq.nombre, total: tq.total, ramas: tq.ramas.map((r) => ({ nombre: r.nombre, total: r.total, cuentas: r.filas.map((f) => ({ id: f.id, hechos: f.hechos, meta: f.meta, fallidos: f.fallidos, error: f.errores[0], calidad: f.calidad })) })) })), compus: T.compus.map((c) => ({ nombre: c.nombre, alertas: c.alertas })) }).slice(0, 20000)}\n\nDevuelve JSON {${T.tecnicas.map((tq) => `"${tq.id}": "..."`).join(', ')}}`,
        { rol: 'torre' },
      );
    } catch (e) { log(`  (sin resúmenes de la IA: ${e.message})`); }
  }
  const dir = path.join(RUTAS.output, 'torre');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${fecha}.md`), aMarkdown(T, resumenes));
  fs.writeFileSync(path.join(dir, `${fecha}.html`), aHTML(T, resumenes));
  log(`🗼 ${T.total.hechos}/${T.total.meta} videos (${pct(T.total)}), ${T.compus.filter((c) => c.reporto).length}/${T.compus.length} compus reportaron → output/torre/${fecha}.html`);
  if (args.includes('--avisar') && process.env.TELEGRAM_TOKEN && process.env.TELEGRAM_CHAT_ID) {
    const texto = [`🗼 ${fecha}: ${T.total.hechos}/${T.total.meta} videos (${pct(T.total)}), ${T.total.publicados} publicados, ${T.total.fallidos} fallidos`, ...T.compus.filter((c) => c.alertas.length).map((c) => `⚠ ${c.nombre}: ${c.alertas.join('; ')}`), ...(resumenes ? Object.values(resumenes) : [])].join('\n');
    await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_TOKEN}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, text: texto }) }).catch(() => {});
  }
}
