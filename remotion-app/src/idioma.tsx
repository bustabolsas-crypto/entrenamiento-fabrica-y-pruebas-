/* Idioma del video (ver INGLES.md). producir.js manda inputProps.idioma ('es' | 'en') y VideoFabrica lo pone en este
 * contexto. Toda pieza que dibuje un texto FIJO (no uno que venga en el guion) lo saca de aquí con useT(), y los números
 * y fechas con useLocale(). Así en un video en inglés no se cuela "SUSCRÍBETE" ni "RECIBO".
 */
import { createContext, useContext } from 'react';

export type Idioma = 'es' | 'en';
export const IdiomaContexto = createContext<Idioma>('es');
export const useIdioma = (): Idioma => useContext(IdiomaContexto);
export const useLocale = () => (useIdioma() === 'en' ? 'en-US' : 'es-MX');

const TEXTOS = {
  es: {
    suscribete: '¡SUSCRÍBETE!',
    preguntaComentarios: '¿Cuál fue tu favorito? Déjalo en los comentarios',
    fuente: 'FUENTE',
    fuentes: 'FUENTES',
    quePrefieres: '¿QUÉ PREFIERES...?',
    pista: 'PISTA',
    escribeRespuesta: 'Escribe tu respuesta…',
    respuesta: 'La respuesta',
    ahora: 'AHORA',
    antes: 'ANTES',
    medios: (n: number) => `${n} MEDIOS · CON FECHA`,
    conFechaYFuente: 'CON FECHA Y FUENTE',
    edicionEspecial: 'EDICIÓN ESPECIAL',
    pestanasApp: ['Código', 'Issues', 'Cambios', 'Actividad'],
    diasSemana: ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'],
    miNegocio: 'Mi Negocio',
    enLinea: 'en línea',
    mensaje: 'Mensaje',
    sin: 'SIN',
    con: 'CON',
    recibo: 'RECIBO',
    totalAPagar: 'TOTAL A PAGAR',
    o: 'O',
    risa: 'JA',
    piso: 'PISO',
    lamina: 'Lám.',
    cursoFabrica: 'Fábrica de Videos',
    presentacionCurso: 'Presentación del curso',
    presentacion: 'Presentación',
    leccion: 'Lección',
    resumen: 'Resumen',
    siguiente: 'Siguiente',
    ojo: 'OJO',
    trabajando: 'trabajando',
    carpetaKit: 'kit-fabrica-videos',
    necesitas: 'Necesitas',
    aire: 'aire',
  },
  en: {
    suscribete: 'SUBSCRIBE!',
    preguntaComentarios: 'Which one was your favorite? Tell me in the comments',
    fuente: 'SOURCE',
    fuentes: 'SOURCES',
    quePrefieres: 'WOULD YOU RATHER...?',
    pista: 'HINT',
    escribeRespuesta: 'Type your answer…',
    respuesta: 'The answer',
    ahora: 'NOW',
    antes: 'BEFORE',
    medios: (n: number) => `CONFIRMED BY ${n} OUTLETS`,
    conFechaYFuente: 'DATED AND SOURCED',
    edicionEspecial: 'SPECIAL EDITION',
    pestanasApp: ['Code', 'Issues', 'Changes', 'Activity'],
    diasSemana: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'],
    miNegocio: 'My Business',
    enLinea: 'online',
    mensaje: 'Message',
    sin: 'WITHOUT',
    con: 'WITH',
    recibo: 'RECEIPT',
    totalAPagar: 'TOTAL DUE',
    o: 'OR',
    risa: 'HA',
    piso: 'FLOOR',
    lamina: 'Plate',
    cursoFabrica: 'Video Factory',
    presentacionCurso: 'Course intro',
    presentacion: 'Intro',
    leccion: 'Lesson',
    resumen: 'Recap',
    siguiente: 'Next',
    ojo: 'HEADS UP',
    trabajando: 'working',
    carpetaKit: 'video-factory-kit',
    necesitas: 'You need',
    aire: 'air',
  },
};
export type Textos = typeof TEXTOS.es;
export const textosDe = (idioma: Idioma): Textos => TEXTOS[idioma] ?? TEXTOS.es;
export const useT = (): Textos => textosDe(useIdioma());
