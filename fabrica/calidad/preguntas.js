// La MISMA lista de preguntas para los 3 jueces (Claude, Gemini y el local).
// Calibrada el 6 dic 2026 con la BASE 10 de Marcelo (contenido/referencias/base10/): esos videos son el 10.
// mala: el valor que es un problema. medible: el Medidor (código) la contesta sin IA.

export const PREGUNTAS = [
  // ── Ritmo (lo que más separa un 10 de un 6) ──
  { id: 'nada_nuevo_2s', mala: true, medible: true, texto: 'Hay algún tramo de más de 2 segundos sin un elemento NUEVO (objeto o letrero que entra, número que cambia, gesto, persona que entra, corte o viaje de cámara a otro objeto). Olas, nubes y subtítulos cambiando NO cuentan. Una toma larga NO es problema si la cámara viaja con la voz y van entrando cosas.' },
  { id: 'camara_muerta', mala: true, medible: true, texto: 'Hay más de 1 segundo seguido en que TODO el cuadro está quieto (ni cámara ni personajes ni objetos se mueven), sin que sea a propósito.' },
  // ── Gancho, guion y cierre ──
  { id: 'gancho_fuerte', mala: false, medible: false, texto: 'Antes de 2 segundos se dice Y se ve algo imposible, extremo, contraintuitivo o que te pasa a ti, y antes de 8 segundos hay una segunda razón para quedarse (dato-choque, respuesta sorpresa o promesa).' },
  { id: 'sin_giros', mala: true, medible: false, texto: 'Pasan más de 20 segundos sin un giro o sorpresa ("pero", "y aun así", un dato que cambia todo).' },
  { id: 'cierre_paga', mala: false, medible: false, texto: 'El final paga o reformula lo que prometió el gancho (o vuelve a la primera imagen en bucle, o deja una pregunta concreta / Parte 2).' },
  { id: 'imagen_contradice', mala: true, medible: false, texto: 'En algún momento lo que se ve NO corresponde a lo que dice la voz, o lo contradice.' },
  { id: 'mecanismo_visible', mala: false, medible: false, texto: 'Lo que se explica o se cuenta se VE pasar (objetos que se mueven, se llenan, se comparan a escala; personajes que actúan), no solo se dice.' },
  // ── Personajes y mundo ──
  { id: 'protagonista_fijo', mala: false, medible: false, texto: 'Hay un protagonista (persona, animal u objeto con carácter) que aparece en la mayoría de las tomas, siempre dibujado igual, y cambia de expresión o pose cuando cambia la historia.' },
  { id: 'lenguaje_visual', mala: false, medible: false, texto: 'Todo usa el mismo lenguaje visual (paleta, trazo, mismas etiquetas, protagonista igual), sin cosas fuera de lugar (objetos flotando sin razón, cambios de luz sin motivo).' },
  { id: 'detalle_pobre', mala: true, medible: false, texto: 'Los dibujos se ven pobres o de prueba (figuras simples, palitos, manchas, escenas casi vacías) comparados con una caricatura profesional de TikTok.' },
  { id: 'mitad_vacia', mala: true, medible: true, texto: 'Una mitad de la pantalla se ve vacía la mayor parte del video (mar, cielo, pared o color liso sin nada que ver). No cuenta si ese espacio lo usa el subtítulo y hay un protagonista moviéndose.' },
  // ── Datos ──
  { id: 'numero_muerto', mala: true, medible: false, texto: 'Algún número importante aparece fijo y suelto (flotando en el cielo o en un fondo liso, sin objeto, línea guía, píldora o contenedor) en vez de vivir en un objeto y animarse (contar, apilarse, llenar, mover un marcador).' },
  // ── Texto y audio ──
  { id: 'texto_cortado', mala: true, medible: false, texto: 'Algún letrero, número o subtítulo sale cortado por el borde, encimado, ilegible o tapa justo el objeto del que se habla.' },
  { id: 'oscuro', mala: true, medible: true, texto: 'Hay tramos tan oscuros que no se distingue lo importante.' },
  { id: 'audio_hueco', mala: true, medible: true, texto: 'Hay un silencio de más de 1 segundo (o uno a mitad de frase) que no es a propósito.' },
  { id: 'giro_sin_golpe', mala: true, medible: false, texto: 'En algún giro fuerte no hay a la vez un golpe de sonido claro y un cambio visual (sello, tinte, marcador que cae, acercamiento rápido).' },
];

// Escala con anclas: así los 3 jueces califican con la misma vara.
export const ESCALA = `Escala 1-10 (sé estricto, como alguien que desliza en TikTok):
- 10: como los mejores explicadores y caricaturas de TikTok: algo nuevo cada 1-1.5 s (aunque la toma sea larga, la cámara viaja con la voz),
  protagonista fijo que actúa, números vivos dentro de objetos, gancho imposible en 2 s, un giro cada 15-25 s, pago que reformula el gancho,
  efecto de sonido en cada aparición y golpe en cada giro, dibujo rico y con un solo lenguaje visual.
- 9: así, con un detalle menor.
- 8.5: PUBLICABLE. Se entiende, engancha y se ve profesional; le faltan 1-2 cosas del 10 (p. ej. sin protagonista o un tramo flojo).
- 7: bueno pero se notan fallas: tramos de 2-4 s sin nada nuevo, media pantalla vacía, dibujo simple, un número suelto.
- 6: se entiende pero se ve hecho por partes: varias pausas visuales, sin personaje, poco detalle.
- 5: varios errores visibles; amateur.
- 4 o menos: oscuro, vacío, roto o confuso; nadie lo terminaría.
Cada respuesta "mala" baja la calificación. Con 3 o más respuestas malas no pasa de 7.`;

/** Instrucciones que se le dan a cualquier juez con IA (Gemini o local). */
export const instruccionesJuez = () => `Eres el revisor más estricto de videos verticales cortos (TikTok/Reels/Shorts) de divulgación e historias.
No te importa el código ni la intención: solo lo que ve y oye alguien en el celular.
Contesta cada pregunta con true o false y, si es un problema, el segundo donde pasa.

${PREGUNTAS.map((p) => `- ${p.id}: ${p.texto}`).join('\n')}

${ESCALA}

Responde SOLO JSON:
{"respuestas": {${PREGUNTAS.map((p) => `"${p.id}": true|false`).join(', ')}},
 "problemas": [{"segundo": n, "que": "frase corta"}],
 "falta_para_10": ["lo que le falta para llegar al 10, concreto"],
 "lo_mejor": "frase corta",
 "calificacion": n}`;

/** Cuenta respuestas malas (las que son un problema). */
export const contarMalas = (respuestas = {}) =>
  PREGUNTAS.filter((p) => respuestas[p.id] !== undefined && respuestas[p.id] === p.mala).length;
