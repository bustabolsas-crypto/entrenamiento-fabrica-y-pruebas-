// JUEZ GEMINI: le enseña el VIDEO COMPLETO (imagen + audio) a Gemini y contesta la misma lista
// de preguntas que Claude y el Medidor (preguntas.js). Gasta poco: un video corto = una llamada.
// Uso: GEMINI_API_KEY=... node fabrica/calidad/juez-gemini.js video1.mp4 [video2.mp4 ...]
import fs from 'fs';
import os from 'os';
import { execFileSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import { instruccionesJuez, contarMalas } from './preguntas.js';
import { leerInstruccionesExtra } from './jueces.js';

const MODELO = process.env.LLM_MODELO_JUEZ || 'gemini-flash-latest';
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

/** Lee el video; si pesa mucho lo baja a 540 px (Gemini no necesita más). */
const leerVideo = (video) => {
  const datos = fs.readFileSync(video);
  if (datos.length <= 12e6) return datos;
  const chico = path.join(os.tmpdir(), `juez-${path.basename(video)}-${Date.now()}.mp4`);
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', video, '-vf', 'scale=540:-2', '-c:v', 'libx264', '-crf', '30', '-preset', 'veryfast', '-c:a', 'aac', '-b:a', '64k', chico]);
  return fs.readFileSync(chico);
};

export const juzgarConGemini = async (video, { extra = leerInstruccionesExtra('gemini') } = {}) => {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('Falta GEMINI_API_KEY');
  const datos = leerVideo(video);
  // Ancla: un video BASE 10 en la misma llamada, para que compare contra el 10 real (JUEZ_ANCLA=ruta.mp4)
  const ancla = process.env.JUEZ_ANCLA && fs.existsSync(process.env.JUEZ_ANCLA) && path.basename(process.env.JUEZ_ANCLA) !== path.basename(video)
    ? leerVideo(process.env.JUEZ_ANCLA) : null;
  const sistema = instruccionesJuez() + (extra ? `\n\nAPRENDIDO AL COMPARAR CON OTROS JUECES (síguelo):\n${extra}` : '');
  const cuerpo = {
    systemInstruction: { parts: [{ text: sistema }] },
    contents: [{ role: 'user', parts: [
      ...(ancla ? [
        { text: 'VIDEO A = REFERENCIA. Este video vale 10: es la vara. No lo califiques.' },
        { inline_data: { mime_type: 'video/mp4', data: ancla.toString('base64') } },
        { text: 'VIDEO B = EL QUE CALIFICAS. Compáralo contra el A en ritmo, dibujo, personajes, datos y sonido.' },
      ] : []),
      { inline_data: { mime_type: 'video/mp4', data: datos.toString('base64') } },
      { text: 'Revisa este video completo con la lista. Sé estricto y concreto (segundos exactos). Si no llega al nivel de la referencia, dilo en la calificación.' },
    ] }],
    generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
  };
  let ultimo;
  for (let i = 0; i < 4; i++) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODELO}:generateContent?key=${key}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo),
    });
    if (r.ok) {
      const d = await r.json();
      const texto = d.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') ?? '{}';
      const res = JSON.parse(texto.slice(texto.indexOf('{'), texto.lastIndexOf('}') + 1));
      return { ...res, malas: contarMalas(res.respuestas), modelo: MODELO, tokens: d.usageMetadata?.totalTokenCount ?? null };
    }
    ultimo = `Gemini ${r.status}: ${(await r.text()).slice(0, 200)}`;
    await esperar(/429|503/.test(ultimo) ? 25000 * (i + 1) : 4000);
  }
  throw new Error(ultimo);
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const v of process.argv.slice(2).filter((a) => a.endsWith('.mp4'))) {
    try {
      console.log(JSON.stringify({ video: path.basename(v), juez: 'gemini', ...(await juzgarConGemini(v)) }));
    } catch (e) {
      console.log(JSON.stringify({ video: path.basename(v), juez: 'gemini', error: String(e.message) }));
    }
  }
}
