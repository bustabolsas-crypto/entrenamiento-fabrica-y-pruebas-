// Instrucciones de cada agente de la agencia, por idioma (ver INGLES.md).
//   idiomas/es.js  → la agencia en español de México
//   idiomas/en.js  → la agencia en inglés de EE. UU. (escrita nativa en inglés, no traducida)
// Las dos tienen las mismas funciones y piden el mismo JSON: el motor (index.js, reglas, director automático) es uno solo.
import * as ES from './idiomas/es.js';
import * as EN from './idiomas/en.js';

export const promptsPara = (idioma) => (idioma === 'en' ? EN : ES);
export * from './idiomas/es.js'; // compatibilidad: lo que importaba prompts.js directo sigue siendo la agencia en español
