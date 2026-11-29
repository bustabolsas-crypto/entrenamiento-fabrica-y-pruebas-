/* FichaEspecie: lámina de libro de ciencia. El sujeto (cualquier ícono de la biblioteca) se ve grabado en
 * puntitos, con nombre científico, flechas a sus partes que se dibujan cuando la voz las menciona y escala.
 */
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Papel, Semitono, TituloDoc, NotaMano, svgAUri, tiempoDe, TINTA, ROJO } from './base';
import { SERIF } from '../../fuentes';
import { useT } from '../../idioma';

interface Parte { texto: string; x: number; y: number; aparece?: number }
interface Props { iconoSvg?: string; icono?: string; nombre: string; cientifico?: string; items?: Parte[]; medida?: string; lamina?: number; duracionFrames: number }

const TAM = 620;
const CX = 540;
const CY = 880;

export const FichaEspecie = ({ iconoSvg, nombre, cientifico, items = [], medida, lamina, duracionFrames }: Props) => {
  const T = useT();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entra = spring({ frame: frame - 4, fps, config: { damping: 16 } });
  const zoom = 1 + interpolate(frame, [0, duracionFrames], [0, 0.07]);
  const flota = Math.sin(frame / 30) * 6;
  const partes = items.slice(0, 5);
  const x0 = CX - TAM / 2;
  const y0 = CY - TAM / 2;

  return (
    <Papel>
      {/* marco doble de lámina */}
      <div style={{ position: 'absolute', inset: 40, border: `4px solid ${TINTA}`, opacity: 0.7 }} />
      <div style={{ position: 'absolute', inset: 54, border: `1.5px solid ${TINTA}`, opacity: 0.5 }} />
      {lamina ? <div style={{ position: 'absolute', top: 78, right: 90, fontFamily: SERIF, fontStyle: 'italic', fontSize: 34, color: TINTA, opacity: 0.7 }}>{T.lamina} {lamina}</div> : null}
      <TituloDoc texto={nombre} sub={cientifico} y={130} />

      <div style={{ position: 'absolute', left: x0, top: y0 + flota, transform: `scale(${entra * zoom})`, opacity: entra, transformOrigin: '50% 50%' }}>
        <Semitono src={svgAUri(iconoSvg)} tamano={TAM} />
      </div>

      {/* flechas a las partes */}
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        {partes.map((p, i) => {
          const t = frame - tiempoDe(partes, i, fps, duracionFrames, 16);
          if (t < 0) return null;
          const px = x0 + p.x * TAM;
          const py = y0 + p.y * TAM + flota;
          const izq = p.x < 0.5;
          const lx = izq ? 110 : 970;
          const ly = Math.min(1340, Math.max(420, py + (i % 2 ? 40 : -40)));
          const linea = interpolate(t, [0, 10], [0, 1], { extrapolateRight: 'clamp' });
          return (
            <g key={i}>
              <circle cx={px} cy={py} r={10 * Math.min(1, t / 5)} fill="none" stroke={ROJO} strokeWidth={4} />
              <path d={`M ${px} ${py} Q ${(px + lx) / 2} ${ly - 30} ${lx + (izq ? 40 : -40)} ${ly}`} fill="none" stroke={TINTA} strokeWidth={3} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - linea} />
            </g>
          );
        })}
      </svg>
      {partes.map((p, i) => {
        const t = frame - tiempoDe(partes, i, fps, duracionFrames, 16) - 8;
        if (t < 0) return null;
        const py = y0 + p.y * TAM + flota;
        const ly = Math.min(1340, Math.max(420, py + (i % 2 ? 40 : -40)));
        const izq = p.x < 0.5;
        const revela = interpolate(t, [0, 12], [0, 100], { extrapolateRight: 'clamp' });
        return (
          <div key={i} style={{ position: 'absolute', top: ly - 34, ...(izq ? { left: 80 } : { right: 80 }), clipPath: izq ? `inset(0 ${100 - revela}% 0 0)` : `inset(0 0 0 ${100 - revela}%)`, maxWidth: 380 }}>
            <NotaMano texto={p.texto} tamano={54} style={{ whiteSpace: 'normal', textAlign: izq ? 'left' : 'right' }} />
          </div>
        );
      })}

      {/* barra de escala */}
      {medida ? (
        <div style={{ position: 'absolute', left: 110, top: 1250, opacity: interpolate(frame, [20, 35], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) }}>
          <div style={{ display: 'flex' }}>
            {[0, 1, 2, 3].map((k) => <div key={k} style={{ width: 50, height: 14, background: k % 2 ? 'transparent' : TINTA, border: `2px solid ${TINTA}` }} />)}
          </div>
          <div style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 34, color: TINTA, marginTop: 6 }}>{medida}</div>
        </div>
      ) : null}
    </Papel>
  );
};
