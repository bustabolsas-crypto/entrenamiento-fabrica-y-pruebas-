/* Sistema visual del curso. Dos temas para escoger (TEMA abajo):
 *  - 'suizo':   estilo tipográfico suizo (Müller-Brockmann): blanco, negro y UN azul cobalto; letra grotesca
 *               grande, retícula, etiquetas en monoespaciada. Las grabaciones de pantalla van sobre azul.
 *  - 'estudio': estudio oscuro de creador: negro carbón, blanco hueso y amarillo; Space Grotesk.
 * Nada de degradados, brillos, sombras de colores ni serif en cursiva (eso es lo que se ve "hecho con IA").
 */
import React from 'react';
import { interpolate, spring } from 'remotion';
import { useT } from '../../idioma';

export const TEMA: 'suizo' | 'estudio' = 'suizo' as 'suizo' | 'estudio';

const TEMAS = {
  suizo: {
    papel: '#FFFFFF', papel2: '#F4F4F2', tinta: '#0D0D0D', gris: '#6B6B6B', linea: '#E4E4E1', tarjeta: '#F4F4F2',
    acento: '#2741FF', marca: '#2741FF', marcaTexto: '#FFFFFF', fondoPantalla: '#2741FF', sobrePantalla: '#FFFFFF', acentoPill: '#A9B6FF',
    verde: '#16A05A', titulo: 'Archivo', acentoFuente: '"Geist Mono", monospace', reticula: true,
  },
  estudio: {
    papel: '#111111', papel2: '#1A1A1A', tinta: '#F4F2EC', gris: '#8F8C85', linea: '#2B2B2B', tarjeta: '#1C1C1C',
    acento: '#FFE14D', marca: '#FFE14D', marcaTexto: '#111111', fondoPantalla: '#FFE14D', sobrePantalla: '#111111', acentoPill: '#FFE14D',
    verde: '#3FCB7E', titulo: 'Space Grotesk', acentoFuente: '"Space Grotesk", sans-serif', reticula: false,
  },
} as const;

const T = TEMAS[TEMA];

export const C = {
  ...T,
  term: '#16161A',
  termBarra: '#232328',
  termTexto: '#ECEBE6',
  termGris: '#85848C',
  termVerde: '#7FD49B',
  termAmarillo: '#F2C14E',
  termAzul: '#8DB4FF',
};

export const TITULO = `"${T.titulo}", Inter, sans-serif`;
export const SERIF = T.acentoFuente; // (se llama así por compatibilidad: es la letra de los números y acentos)
export const MONO = '"Geist Mono", "JetBrains Mono", monospace';

/** "**texto**" = bloque de color detrás (resaltado de revista); "__texto__" = color de acento. */
export const Texto = ({ t, marcaProgreso = 1, oscuro = false, suave = false }: { t: string; marcaProgreso?: number; oscuro?: boolean; suave?: boolean }) => (
  <>
    {t.split(/(\*\*[^*]+\*\*|__[^_]+__)/).map((p, i) => {
      if (p.startsWith('**') && suave) return <span key={i} style={{ fontWeight: 800, color: C.acento }}>{p.slice(2, -2)}</span>;
      if (p.startsWith('**') && oscuro) return <span key={i} style={{ color: C.acentoPill }}>{p.slice(2, -2)}</span>;
      if (p.startsWith('**'))
        return (
          <span key={i} style={{ position: 'relative', whiteSpace: 'nowrap', padding: '0 0.12em' }}>
            <span style={{ position: 'absolute', inset: '0.04em 0 0.02em 0', background: C.marca, transformOrigin: 'left', transform: `scaleX(${marcaProgreso})` }} />
            <span style={{ position: 'relative', color: marcaProgreso > 0.5 ? C.marcaTexto : 'inherit' }}>{p.slice(2, -2)}</span>
          </span>
        );
      if (p.startsWith('__')) return <span key={i} style={{ color: C.acento }}>{p.slice(2, -2)}</span>;
      return <span key={i}>{p}</span>;
    })}
  </>
);

/** Fondo liso. En 'suizo', la retícula de 12 columnas casi invisible que ordena todo. */
export const Papel = ({ pantalla = false }: { frame?: number; pantalla?: boolean }) => (
  <div style={{ position: 'absolute', inset: 0, background: pantalla ? C.fondoPantalla : C.papel }}>
    {T.reticula && !pantalla ? (
      <div style={{ position: 'absolute', left: 80, right: 80, top: 0, bottom: 0, display: 'flex', justifyContent: 'space-between' }}>
        {Array.from({ length: 13 }).map((_, i) => <div key={i} style={{ width: 1, height: '100%', background: '#0000000B' }} />)}
      </div>
    ) : null}
  </div>
);

/** Encabezado (marca + lección, en monoespaciada), regla y barra de avance abajo. */
export const Marco = ({ leccion, curso, seccion, avance = [0, 0], frame, duracion, pantalla = false }: { leccion?: string; curso?: string; seccion?: string; avance?: [number, number]; frame: number; duracion: number; pantalla?: boolean }) => {
  const T = useT();
  const color = pantalla ? C.sobrePantalla : C.tinta;
  const prog = interpolate(frame, [0, duracion], avance, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const etiqueta: React.CSSProperties = { fontFamily: MONO, fontWeight: 500, fontSize: 22, letterSpacing: 1, textTransform: 'uppercase', color };
  return (
    <>
      <div style={{ position: 'absolute', left: 80, right: 80, top: 44, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ ...etiqueta, display: 'flex', gap: 22, alignItems: 'center' }}>
          <span style={{ fontWeight: 600 }}>{curso}</span>
          {leccion ? <span style={{ opacity: 0.55 }}>{leccion === 'presentacion' ? T.presentacion : `${T.leccion} ${leccion}`}</span> : null}
        </div>
        {seccion ? <div style={{ ...etiqueta, opacity: 0.55 }}>{seccion}</div> : null}
      </div>
      <div style={{ position: 'absolute', left: 80, right: 80, top: 86, height: 2, background: color, opacity: pantalla ? 0.3 : 0.9 }} />
      <div style={{ position: 'absolute', left: 80, right: 80, bottom: 40, height: 6, background: pantalla ? '#ffffff33' : C.linea }}>
        <div style={{ width: `${Math.min(1, prog) * 100}%`, height: '100%', background: pantalla ? C.sobrePantalla : C.acento }} />
      </div>
    </>
  );
};

export const entrada = (frame: number, fps: number, retraso = 0) => spring({ frame: frame - retraso, fps, config: { damping: 200, stiffness: 140, mass: 0.9 } });

export const facil = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export type Nodo = React.ReactNode;
