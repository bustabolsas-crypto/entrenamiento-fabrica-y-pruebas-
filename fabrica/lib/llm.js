// Cliente de IA para escribir guiones. Funciona con opciones gratuitas:
//   LLM=gemini  (por defecto)  -> GEMINI_API_KEY de https://aistudio.google.com (tiene nivel gratis)
//   LLM=openai-compatible      -> cualquier API compatible con OpenAI:
//        Ollama local (gratis, sin internet):  LLM_URL=http://localhost:11434/v1  LLM_MODELO=qwen2.5:7b
//        Groq, OpenRouter, etc.:               LLM_URL=...  LLM_API_KEY=...  LLM_MODELO=...
// El modelo se cambia con LLM_MODELO (o GEMINI_MODEL) sin tocar código.
// Cada agente puede usar otro modelo: LLM_MODELO_CRITICO, LLM_MODELO_DIRECTOR, LLM_MODELO_GUIONISTA, LLM_MODELO_VISUAL.
// Pruebas sin internet:  LLM=grabado LLM_GRABACIONES=carpeta  (lee respuestas guardadas: <rol>-1.json, <rol>-2.json...)
// Guardar respuestas reales para revisarlas: LLM_GUARDAR=carpeta
import fs from 'fs';
import path from 'path';

const PROVEEDOR = process.env.LLM || 'gemini';

// Cuánto se ha usado (para imprimir al final de cada video)
export const consumo = { llamadas: 0, entrada: 0, salida: 0 };
export const reiniciarConsumo = () => Object.assign(consumo, { llamadas: 0, entrada: 0, salida: 0 });
const modeloDe = (rol, porDefecto) => (rol && process.env[`LLM_MODELO_${rol.toUpperCase()}`]) || process.env.LLM_MODELO || process.env.GEMINI_MODEL || porDefecto;
const imagenB64 = (ruta) => fs.readFileSync(ruta).toString('base64');

const extraerJSON = (texto) => {
  const limpio = texto.replace(/```json|```/g, '').trim();
  try {
    return JSON.parse(limpio);
  } catch {
    const ini = limpio.indexOf('{');
    const fin = limpio.lastIndexOf('}');
    if (ini !== -1 && fin > ini) return JSON.parse(limpio.slice(ini, fin + 1));
    throw new Error('La IA no devolvió JSON válido:\n' + texto.slice(0, 500));
  }
};

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

const conReintentos = async (fn, intentos = 4) => {
  let error;
  for (let i = 0; i < intentos; i++) {
    try {
      return await fn();
    } catch (e) {
      error = e;
      // 429 = límite del nivel gratis: espera más cada vez
      const espera = /429|quota|rate/i.test(String(e.message)) ? 20000 * (i + 1) : 3000 * (i + 1);
      if (i < intentos - 1) {
        console.log(`  IA ocupada (${String(e.message).slice(0, 80)}). Reintento en ${espera / 1000}s...`);
        await esperar(espera);
      }
    }
  }
  throw error;
};

const gemini = async (sistema, usuario, { imagenes = [], rol, temperatura = 1.0 } = {}) => {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('Falta GEMINI_API_KEY. Sácala gratis en https://aistudio.google.com/apikey y ponla en el archivo .env');
  const modelo = modeloDe(rol, 'gemini-flash-latest');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${key}`;
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: sistema }] },
      contents: [{ role: 'user', parts: [{ text: usuario }, ...imagenes.map((r) => ({ inline_data: { mime_type: 'image/png', data: imagenB64(r) } }))] }],
      generationConfig: { responseMimeType: 'application/json', temperature: temperatura },
    }),
  });
  if (!r.ok) throw new Error(`Gemini ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const data = await r.json();
  consumo.entrada += data.usageMetadata?.promptTokenCount ?? 0;
  consumo.salida += (data.usageMetadata?.candidatesTokenCount ?? 0) + (data.usageMetadata?.thoughtsTokenCount ?? 0);
  const texto = data.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') ?? '';
  return extraerJSON(texto);
};

const openaiCompatible = async (sistema, usuario, { imagenes = [], rol, temperatura = 1.0 } = {}) => {
  const base = (process.env.LLM_URL || 'http://localhost:11434/v1').replace(/\/$/, '');
  const modelo = modeloDe(rol, 'qwen2.5:7b');
  const r = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(process.env.LLM_API_KEY ? { Authorization: `Bearer ${process.env.LLM_API_KEY}` } : {}),
    },
    body: JSON.stringify({
      model: modelo,
      temperature: temperatura,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: sistema },
        { role: 'user', content: imagenes.length ? [{ type: 'text', text: usuario }, ...imagenes.map((r) => ({ type: 'image_url', image_url: { url: `data:image/png;base64,${imagenB64(r)}` } }))] : usuario },
      ],
    }),
  });
  if (!r.ok) throw new Error(`LLM ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const data = await r.json();
  consumo.entrada += data.usage?.prompt_tokens ?? 0;
  consumo.salida += data.usage?.completion_tokens ?? 0;
  return extraerJSON(data.choices?.[0]?.message?.content ?? '');
};

// Respuestas grabadas (para probar la agencia sin internet ni gasto)
const vecesPorRol = {};
const grabado = async (sistema, usuario, { rol = 'general' } = {}) => {
  const dir = process.env.LLM_GRABACIONES;
  if (!dir) throw new Error('LLM=grabado necesita LLM_GRABACIONES=carpeta');
  vecesPorRol[rol] = (vecesPorRol[rol] || 0) + 1;
  let archivo = path.join(dir, `${rol}-${vecesPorRol[rol]}.json`);
  if (!fs.existsSync(archivo)) archivo = path.join(dir, `${rol}.json`); // la misma respuesta para todas las vueltas
  if (!fs.existsSync(archivo)) throw new Error(`No hay respuesta grabada para "${rol}" (${archivo})`);
  return JSON.parse(fs.readFileSync(archivo, 'utf8'));
};

const guardar = (rol, sistema, usuario, respuesta) => {
  const dir = process.env.LLM_GUARDAR;
  if (!dir) return;
  fs.mkdirSync(dir, { recursive: true });
  const n = fs.readdirSync(dir).filter((f) => f.startsWith(`${rol}-`) && f.endsWith('.json') && !f.endsWith('.prompt.txt')).length + 1;
  fs.writeFileSync(path.join(dir, `${rol}-${n}.json`), JSON.stringify(respuesta, null, 2));
  fs.writeFileSync(path.join(dir, `${rol}-${n}.prompt.txt`), `${sistema}\n\n=== USUARIO ===\n${usuario}`);
};

/**
 * Pide una respuesta en JSON. opciones: { rol, imagenes: [rutas .png], temperatura }
 * (el segundo argumento puede seguir siendo solo texto, como antes)
 */
export const pedirJSON = async (sistema, usuario, opciones = {}) => {
  consumo.llamadas += 1;
  const fn = PROVEEDOR === 'grabado' ? grabado : PROVEEDOR === 'gemini' ? gemini : openaiCompatible;
  const respuesta = await conReintentos(() => fn(sistema, usuario, opciones));
  guardar(opciones.rol || 'general', sistema, usuario, respuesta);
  return respuesta;
};
