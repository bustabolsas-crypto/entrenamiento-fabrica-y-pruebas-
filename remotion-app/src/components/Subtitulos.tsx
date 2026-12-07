/* Subtitulos — palabra por palabra, con varios estilos. Los tiempos vienen de Edge TTS (en segundos).
 *
 * estilos:
 *   'karaoke'    1-3 palabras gruesas con contorno; la que se dice cambia de color (TikTok clásico)
 *   'editorial'  frase corta en blanco; lo que aún no se dice va tenue; las palabras *enfatizadas*
 *                salen en cursiva serif dentro de un recuadro (estilo "Superpowers")
 *   'mayusculas' 2-3 palabras en mayúsculas muy gruesas con brillo (estilo noticiero / "11 días")
 *   'minimal'    texto mediano sobre una pastilla oscura (antes era chico y no se leía)
 *
 * Una palabra con enfasis: true (marcada con *asteriscos* en la narración) se destaca en todos los estilos.
 */
import type { CSSProperties, ReactNode } from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SANS as FUENTE_SANS, SERIF as FUENTE_SERIF } from '../fuentes';

export interface Palabra {
  texto: string;
  inicio: number; // segundos
  fin: number;    // segundos
  enfasis?: boolean;
  peligro?: boolean; // ~palabra~ en la narración: rojo en el estilo 'bloque'
}

export type EstiloSubtitulos = 'karaoke' | 'editorial' | 'mayusculas' | 'minimal' | 'bloque' | 'ninguno';

interface Grupo {
  palabras: Palabra[];
  inicio: number;
  fin: number;
}

const REGLAS: Record<Exclude<EstiloSubtitulos, 'ninguno'>, { maxPalabras: number; maxCaracteres: number }> = {
  karaoke: { maxPalabras: 3, maxCaracteres: 16 },
  editorial: { maxPalabras: 6, maxCaracteres: 30 },
  mayusculas: { maxPalabras: 3, maxCaracteres: 18 },
  minimal: { maxPalabras: 4, maxCaracteres: 22 },
  bloque: { maxPalabras: 4, maxCaracteres: 22 }, // base 10: 1-4 palabras, una línea, 2 colores con significado
};

export const agruparPalabras = (palabras: Palabra[], maxPalabras = 3, maxCaracteres = 16): Grupo[] => {
  const grupos: Grupo[] = [];
  let actual: Palabra[] = [];
  const cerrar = () => {
    if (!actual.length) return;
    grupos.push({ palabras: actual, inicio: actual[0].inicio, fin: actual[actual.length - 1].fin });
    actual = [];
  };
  palabras.forEach((p, i) => {
    const largo = actual.map((a) => a.texto).join(' ').length + p.texto.length;
    // No partir una frase enfatizada ("casi nunca") en dos grupos, salvo que quede enorme.
    const sigueEnfasis = p.enfasis && actual.length > 0 && actual[actual.length - 1].enfasis;
    const limitePalabras = sigueEnfasis ? maxPalabras + 1 : maxPalabras; // +1, no +2: con 5 palabras se iba a dos renglones
    const limiteCaracteres = sigueEnfasis ? maxCaracteres + 14 : maxCaracteres;
    if (actual.length >= limitePalabras || (actual.length && largo > limiteCaracteres)) cerrar();
    actual.push(p);
    const siguiente = palabras[i + 1];
    const pausa = siguiente ? siguiente.inicio - p.fin : 1;
    if (/[.;:!?…]$/.test(p.texto) || pausa > 0.35) cerrar();
  });
  cerrar();
  grupos.forEach((g, i) => {
    const sig = grupos[i + 1];
    g.fin = sig ? Math.min(sig.inicio, g.fin + 0.6) : g.fin + 0.4;
  });
  return grupos;
};

interface SubtitulosProps {
  palabras: Palabra[];
  estilo?: EstiloSubtitulos;
  colorResaltado?: string;
  posicionY?: number;
}



export const Subtitulos = ({ palabras, estilo = 'karaoke', colorResaltado = '#facc15', posicionY = 1430 }: SubtitulosProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (estilo === 'ninguno') return null;
  const t = frame / fps;
  const reglas = REGLAS[estilo] ?? REGLAS.karaoke;
  const grupos = agruparPalabras(palabras ?? [], reglas.maxPalabras, reglas.maxCaracteres);
  const grupo = grupos.find((g) => t >= g.inicio && t < g.fin);
  if (!grupo) return null;

  const frameGrupo = Math.round(grupo.inicio * fps);
  const entrada = spring({ frame: frame - frameGrupo, fps, config: { damping: 14, stiffness: 220, mass: 0.6 } });
  const largo = grupo.palabras.map((p) => p.texto).join(' ').length;

  const dicha = (i: number) => t >= grupo.palabras[i].inicio;
  const activa = (i: number) => dicha(i) && t < (grupo.palabras[i + 1]?.inicio ?? grupo.fin);

  const contenedor = (hijos: ReactNode, extra: CSSProperties = {}) => (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div style={{
        position: 'absolute', top: posicionY, left: 70, right: 70,
        display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'baseline',
        transform: 'translateY(-50%)',
        ...extra,
      }}>
        {hijos}
      </div>
    </AbsoluteFill>
  );

  // ── BLOQUE (base 10, 6 dic): 1-4 palabras en una línea, MAYÚSCULAS gruesas, cambio seco por bloque (sin karaoke).
  //    *clave* en amarillo, ~peligro~ en rojo. Letra chica y firme, sombra difusa, sin caja.
  if (estilo === 'bloque') {
    const pop = interpolate(frame - frameGrupo, [0, 3], [0.92, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    return contenedor(
      grupo.palabras.map((p, i) => (
        <span key={i} style={{
          fontFamily: FUENTE_SANS, fontWeight: 900, fontSize: Math.min(76, Math.floor(900 / (largo * 0.7 + 1))), letterSpacing: -1, textTransform: 'uppercase', // siempre en una línea
          margin: '0 10px', display: 'inline-block', transform: `scale(${pop})`,
          color: p.peligro ? '#ef4444' : p.enfasis ? colorResaltado : '#ffffff',
          textShadow: '0 5px 16px rgba(0,0,0,0.75)', WebkitTextStroke: '12px #000', paintOrder: 'stroke fill', // contorno negro grueso: se lee sobre fondos claros
        }}>{p.texto}</span>
      )),
      { flexWrap: 'nowrap', whiteSpace: 'nowrap' },
    );
  }

  // ── KARAOKE ──
  if (estilo === 'karaoke') {
    const tamano = largo > 14 ? 74 : largo > 10 ? 84 : 92;
    return contenedor(
      grupo.palabras.map((p, i) => {
        const on = activa(i);
        const pop = on ? spring({ frame: frame - Math.round(p.inicio * fps), fps, config: { damping: 10, stiffness: 300, mass: 0.5 } }) : 0;
        return (
          <span key={i} style={{
            fontFamily: FUENTE_SANS, fontWeight: 900, fontSize: tamano, lineHeight: 1.1,
            textTransform: 'uppercase', letterSpacing: -1, display: 'inline-block',
            color: on || p.enfasis ? colorResaltado : '#ffffff',
            transform: `translateY(${-pop * 10}px)`,
            WebkitTextStroke: '10px #000', paintOrder: 'stroke fill',
            textShadow: '0 8px 24px rgba(0,0,0,0.65)',
          }}>{p.texto}</span>
        );
      }),
      // entra con un "pop" de tamaño, sin desvanecer: se lee desde el primer cuadro (antes tardaba ~0.3 s en verse)
      { gap: '0 30px', rowGap: 4, transform: `translateY(-50%) scale(${interpolate(entrada, [0, 1], [0.85, 1])})` },
    );
  }

  // ── EDITORIAL ──
  if (estilo === 'editorial') {
    // Junta palabras enfatizadas seguidas en un solo recuadro.
    const segmentos: { texto: string; enfasis: boolean; inicio: number }[] = [];
    grupo.palabras.forEach((p) => {
      const ult = segmentos[segmentos.length - 1];
      if (p.enfasis && ult?.enfasis) ult.texto += ` ${p.texto}`;
      else segmentos.push({ texto: p.texto, enfasis: !!p.enfasis, inicio: p.inicio });
    });
    return contenedor(
      segmentos.map((sg, i) => {
        const ya = t >= sg.inicio;
        const aparece = spring({ frame: frame - Math.round(sg.inicio * fps), fps, config: { damping: 16, stiffness: 200 } });
        if (sg.enfasis) {
          const esquina = ya ? colorResaltado : 'transparent';
          return (
            <span key={i} style={{
              position: 'relative', display: 'inline-block', padding: '0 14px', margin: '4px 6px',
              fontFamily: FUENTE_SERIF, fontStyle: 'italic', fontWeight: 500, fontSize: 64, whiteSpace: 'nowrap',
              color: ya ? colorResaltado : 'rgba(255,255,255,0.55)',
              border: `2px solid ${ya ? colorResaltado : 'rgba(255,255,255,0.15)'}`,
              borderRadius: 4,
              transform: `scale(${ya ? interpolate(aparece, [0, 1], [0.9, 1]) : 1})`,
              background: ya ? 'rgba(10,10,30,0.55)' : 'transparent',
            }}>
              <span style={{ position: 'absolute', left: -6, top: -6, width: 9, height: 9, borderRadius: 2, background: esquina }} />
              <span style={{ position: 'absolute', right: -6, top: -6, width: 9, height: 9, borderRadius: 2, background: esquina }} />
              <span style={{ position: 'absolute', left: -6, bottom: -6, width: 9, height: 9, borderRadius: 2, background: esquina }} />
              <span style={{ position: 'absolute', right: -6, bottom: -6, width: 9, height: 9, borderRadius: 2, background: esquina }} />
              {sg.texto}
            </span>
          );
        }
        return (
          <span key={i} style={{
            fontFamily: FUENTE_SANS, fontWeight: 700, fontSize: 58, letterSpacing: -0.5,
            color: ya ? '#ffffff' : 'rgba(255,255,255,0.55)', margin: '0 9px',
            // lo que aún no se dice va más tenue, pero con sombra para que se lea en cualquier fondo
            textShadow: '0 4px 18px rgba(0,0,0,0.75), 0 0 3px rgba(0,0,0,0.9)',
          }}>{sg.texto}</span>
        );
      }),
      { rowGap: 14, opacity: entrada },
    );
  }

  // ── MAYÚSCULAS ──
  if (estilo === 'mayusculas') {
    const tamano = largo > 14 ? 80 : 96;
    return contenedor(
      grupo.palabras.map((p, i) => {
        const ya = dicha(i);
        return (
          <span key={i} style={{
            fontFamily: FUENTE_SANS, fontWeight: 900, fontSize: tamano, textTransform: 'uppercase',
            letterSpacing: -1, margin: '0 14px', lineHeight: 1.05,
            color: ya ? (p.enfasis ? colorResaltado : '#ffffff') : 'rgba(255,255,255,0.55)',
            textShadow: ya ? `0 0 28px ${p.enfasis ? colorResaltado : 'rgba(255,255,255,0.45)'}, 0 6px 20px rgba(0,0,0,0.8)` : '0 6px 20px rgba(0,0,0,0.8), 0 0 3px rgba(0,0,0,0.9)',
          }}>{p.texto}</span>
        );
      }),
      { opacity: entrada },
    );
  }

  // ── MINIMAL ──
  return contenedor(
    <div style={{
      background: 'rgba(0,0,0,0.7)', borderRadius: 22, padding: '16px 30px', maxWidth: 960, textAlign: 'center', lineHeight: 1.15,
      opacity: entrada,
    }}>
      {grupo.palabras.map((p, i) => (
        <span key={i} style={{
          fontFamily: FUENTE_SANS, fontWeight: p.enfasis ? 900 : 700, fontSize: 64, margin: '0 9px', display: 'inline-block',
          color: dicha(i) ? (p.enfasis ? colorResaltado : '#fff') : 'rgba(255,255,255,0.62)',
        }}>{p.texto}</span>
      ))}
    </div>,
  );
};
