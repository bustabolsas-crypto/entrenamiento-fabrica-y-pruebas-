// La MISMA lista de preguntas para los 3 jueces (Claude, Gemini y el local).
// Así, cuando no coinciden, se sabe en qué pregunta falló cada uno. Ver CALIDAD-AUTOMATICA.md.
// mala: el valor que es un problema. medible: el Medidor (código) la contesta sin IA.

export const PREGUNTAS = [
  { id: 'gancho_fuerte', mala: false, medible: false, texto: 'En los primeros 2 segundos hay una imagen fuerte del tema y una pregunta o apuesta clara que da ganas de seguir viendo.' },
  { id: 'toma_larga', mala: true, medible: true, texto: 'Alguna toma (sin corte ni cambio de encuadre) dura más de 3 segundos.' },
  { id: 'momento_quieto', mala: true, medible: true, texto: 'Hay algún tramo de 2 segundos o más donde no aparece nada NUEVO en pantalla (olas o nubes moviéndose y subtítulos cambiando NO cuentan como algo nuevo).' },
  { id: 'mitad_vacia', mala: true, medible: true, texto: 'La mitad de abajo (o de arriba) de la pantalla se ve vacía la mayor parte del video: mar, cielo, pared o color liso sin nada que ver (aunque tenga textura suave).' },
  { id: 'oscuro', mala: true, medible: true, texto: 'Hay tramos tan oscuros que no se distingue lo importante.' },
  { id: 'texto_cortado', mala: true, medible: false, texto: 'Algún letrero, número o subtítulo sale cortado por el borde, encimado o ilegible.' },
  { id: 'numero_flotando', mala: true, medible: false, texto: 'Algún número o dato flota en el aire (cielo, fondo liso) en vez de ir dentro de un objeto del mundo (letrero con poste, pantalla, marca en la cuerda). Una placa o tarjeta sin soporte flotando en el cielo SÍ cuenta como flotando.' },
  { id: 'imagen_contradice', mala: true, medible: false, texto: 'En algún momento lo que se ve NO corresponde a lo que dice la voz, o lo contradice.' },
  { id: 'mecanismo_visible', mala: false, medible: false, texto: 'El "cómo funciona" se VE paso a paso (objetos que se mueven, cambian, se comparan), no solo se cuenta.' },
  { id: 'mundo_coherente', mala: false, medible: false, texto: 'Todo pasa en un mismo mundo coherente (mismo estilo, misma luz), sin cosas flotando o fuera de lugar.' },
  { id: 'detalle_pobre', mala: true, medible: false, texto: 'Los dibujos se ven pobres, genéricos o de prueba (figuras simples, palitos, manchas) comparados con un video profesional de TikTok.' },
  { id: 'cierre_paga', mala: false, medible: false, texto: 'El final responde o paga lo que prometió el gancho, dentro del mismo mundo.' },
  { id: 'audio_hueco', mala: true, medible: true, texto: 'Hay huecos de silencio (sin voz ni música) de más de medio segundo que no son a propósito.' },
];

// Escala con anclas: así los 3 jueces califican con la misma vara.
export const ESCALA = `Escala 1-10 (sé estricto, como alguien que desliza en TikTok):
- 10: profesional viral (algo nuevo cada segundo, corte en cada palabra clave, mundo rico y lleno, números dentro de objetos, gancho y pago perfectos).
- 9: referencia profesional con un detalle menor.
- 8: publicable; nivel del mejor video de la cuenta (el de los nudos): mecanismo claro, un solo mundo, sin errores visibles.
- 7: bueno pero con 1-2 fallas que se notan (una toma larga, una placa cortada, media pantalla vacía en un tramo).
- 6: se entiende pero se ve hecho por partes: tomas largas, espacios vacíos, algo que no se lee.
- 5: varios errores visibles; se ve amateur.
- 4 o menos: oscuro, vacío, roto o confuso; nadie lo terminaría de ver.
Cada respuesta "mala" baja la calificación. No le pongas más de 7 a un video con 3 o más respuestas malas.`;

/** Instrucciones que se le dan a cualquier juez con IA (Gemini o local). */
export const instruccionesJuez = () => `Eres el revisor más estricto de videos verticales cortos (TikTok/Reels/Shorts) de divulgación.
No te importa el código ni la intención: solo lo que ve y oye alguien en el celular.
Contesta cada pregunta con true o false y, si es un problema, el segundo donde pasa.

${PREGUNTAS.map((p) => `- ${p.id}: ${p.texto}`).join('\n')}

${ESCALA}

Responde SOLO JSON:
{"respuestas": {${PREGUNTAS.map((p) => `"${p.id}": true|false`).join(', ')}},
 "problemas": [{"segundo": n, "que": "frase corta"}],
 "lo_mejor": "frase corta",
 "calificacion": n}`;

/** Cuenta respuestas malas (las que son un problema). */
export const contarMalas = (respuestas = {}) =>
  PREGUNTAS.filter((p) => respuestas[p.id] !== undefined && respuestas[p.id] === p.mala).length;
