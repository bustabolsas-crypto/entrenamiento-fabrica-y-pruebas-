/* CitaCuaderno: hoja de cuaderno de rayas, la cita se escribe a mano letra por letra, las palabras clave se
 * marcan con resaltador y abajo aparece la fuente con un sello. Para dar crédito a estudios y libros.
 */
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Papel, TINTA, ROJO } from './base';
import { MANO, SERIF } from '../../fuentes';
import { useT } from '../../idioma';

interface Props { cita: string; fuente: string; anio?: string | number; resaltar?: string[] | string; duracionFrames: number }

const limpiar = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]/g, '');

export const CitaCuaderno = ({ cita, fuente, anio, resaltar = [], duracionFrames }: Props) => {
  const T = useT();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entra = spring({ frame, fps, config: { damping: 15 } });
  const palabras = cita.split(/\s+/);
  const totalLetras = cita.length;
  // Se escribe en la primera mitad de la escena
  const letras = interpolate(frame, [8, Math.max(20, duracionFrames * 0.55)], [0, totalLetras], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const claves = new Set((Array.isArray(resaltar) ? resaltar : [resaltar]).filter(Boolean).flatMap((r) => String(r).split(/\s+/)).map(limpiar)); // el revisor a veces lo deja como texto
  const finEscrito = Math.max(20, duracionFrames * 0.55);
  let cuenta = 0;

  return (
    <Papel color="#e6d9bd">
      <div style={{ position: 'absolute', left: 90, top: 260, width: 900, height: 1120, background: '#fbf8ef', transform: `rotate(${-2 + (1 - entra) * -6}deg) translateY(${(1 - entra) * 120}px)`, boxShadow: '0 20px 40px rgba(60,40,20,0.3)',
        backgroundImage: 'repeating-linear-gradient(180deg, transparent 0 77px, #9bb8d6 77px 79px)', backgroundPosition: '0 178px' }}>
        {/* margen rojo y perforaciones */}
        <div style={{ position: 'absolute', left: 120, top: 0, bottom: 0, width: 3, background: '#e08a8a' }} />
        {[200, 560, 920].map((y) => <div key={y} style={{ position: 'absolute', left: 38, top: y, width: 38, height: 38, borderRadius: '50%', background: '#e6d9bd', boxShadow: 'inset 0 3px 6px rgba(0,0,0,0.25)' }} />)}
        {/* clip */}
        <div style={{ position: 'absolute', right: 120, top: -40, width: 60, height: 150, border: '8px solid #8d8f94', borderRadius: 30, borderBottomColor: 'transparent' }} />
        <div style={{ position: 'absolute', left: 160, right: 70, top: 158, fontFamily: MANO, fontWeight: 700, fontSize: 70, lineHeight: '78px', color: '#23314f' }}>
          <span style={{ fontSize: 120, lineHeight: 0, color: ROJO, verticalAlign: '-30px', marginRight: 8 }}>“</span>
          {palabras.map((w, i) => {
            const desde = cuenta;
            cuenta += w.length + 1;
            const visibles = Math.max(0, Math.min(w.length, Math.floor(letras - desde)));
            if (visibles <= 0) return null;
            const marca = claves.has(limpiar(w));
            const pinta = marca ? interpolate(frame, [finEscrito + i * 0.5, finEscrito + 10 + i * 0.5], [0, 100], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 0;
            return (
              <span key={i}><span style={{ position: 'relative', whiteSpace: 'nowrap' }}>
                {marca ? <span style={{ position: 'absolute', left: -6, right: -6, top: 22, height: 50, background: '#ffe066', opacity: 0.75, clipPath: `inset(0 ${100 - pinta}% 0 0)`, transform: 'rotate(-1.5deg)', zIndex: 0 }} /> : null}
                <span style={{ position: 'relative' }}>{w.slice(0, visibles)}</span>
              </span>{' '}</span>
            );
          })}
        </div>
        {/* fuente */}
        <div style={{ position: 'absolute', left: 160, right: 70, bottom: 120, opacity: interpolate(frame, [finEscrito, finEscrito + 12], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) }}>
          <div style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 40, color: TINTA }}>— {fuente}{anio ? `, ${anio}` : ''}</div>
        </div>
        <div style={{ position: 'absolute', right: 70, bottom: 260, transform: `rotate(-14deg) scale(${spring({ frame: frame - finEscrito - 10, fps, config: { damping: 8, stiffness: 220 } })})`,
          border: `6px solid ${ROJO}`, color: ROJO, fontFamily: SERIF, fontWeight: 800, fontSize: 40, padding: '6px 20px', letterSpacing: 4, opacity: 0.85 }}>{T.fuente}</div>
      </div>
    </Papel>
  );
};
