// EDITOR NATIVO (solo agencia en inglés): el último filtro de idioma antes de que el guion salga de la agencia.
//
//   1. Saca TODO lo que la gente va a oír o ver (narración, textos de las piezas, stickers, título, descripción, hashtags).
//   2. Una IA que escribe como creador de EE. UU. corrige lo que suene a traducción, Spanglish o tenga español.
//   3. El código vuelve a buscar español (guardia de idioma). Si sigue habiendo, le pasa la lista exacta y lo intenta otra vez.
// Lo que no se pudo limpiar queda en "pendientes" y producir.js NO deja hacer el video (la guardia lo bloquea).
import { pedirJSON } from '../lib/llm.js';
import { textoVisibleDelGuion, leerRuta, cambiarRuta, espanolEnGuion, permitidasDe, resumenIdioma } from '../lib/idioma.js';
import { promptEditorNativo, pedidoEditorNativo } from './idiomas/en.js';

const VUELTAS = 2;

/** Revisa y corrige el guion (no lo modifica: regresa una copia). → { guion, cambios, leccion, quedan } */
export const editarNativo = async (guionOriginal) => {
  const guion = JSON.parse(JSON.stringify(guionOriginal));
  const cambios = [];
  let leccion = '';
  for (let vuelta = 1; vuelta <= VUELTAS; vuelta++) {
    const textos = textoVisibleDelGuion(guion).map((t, i) => ({ id: `t${i + 1}`, ruta: t.ruta, donde: t.donde, texto: leerRuta(guion, t.ruta) }))
      .filter((t) => typeof t.texto === 'string');
    const hallazgos = espanolEnGuion(guion);
    // en la 2ª vuelta solo si la guardia todavía encuentra español
    if (vuelta > 1 && !hallazgos.length) break;
    const aviso = hallazgos.length
      ? `\n\nTHE LANGUAGE GUARD FOUND SPANISH (fix every one of these):\n${resumenIdioma(hallazgos, 30)}`
      : '';
    const r = await pedirJSON(promptEditorNativo(), pedidoEditorNativo(textos.map(({ id, texto }) => ({ id, texto })), permitidasDe(guion)) + aviso, { rol: 'editor', temperatura: 0.3 });
    leccion ||= r.leccion || '';
    for (const c of Array.isArray(r.cambios) ? r.cambios : []) {
      const t = textos.find((x) => x.id === c?.id);
      if (!t || typeof c.nuevo !== 'string' || !c.nuevo.trim() || c.nuevo === t.texto) continue;
      // la narración conserva sus *asteriscos* (resaltan subtítulos); si el editor los quitó, se queda el texto nuevo sin énfasis
      if (cambiarRuta(guion, t.ruta, c.nuevo.trim())) cambios.push({ donde: t.donde, antes: t.texto, despues: c.nuevo.trim(), por: c.por || '' });
    }
  }
  return { guion, cambios, leccion, quedan: espanolEnGuion(guion) };
};
