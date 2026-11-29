/* MascotaHabla — Chispa grande al centro con un globo de diálogo que se escribe solo. Para saludos, preguntas y remates. */
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { FondoMorado, useSalida } from './base';
import { Chispa, type ExpresionChispa, type PoseChispa } from '../../personajes/Chispa';
import { MANO } from '../../fuentes';

interface Props { texto: string; pose?: PoseChispa; expresion?: ExpresionChispa; duracionFrames: number }

export const MascotaHabla = ({ texto, pose = 'saludar', expresion = 'feliz', duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const salida = useSalida(duracionFrames);
  const entra = spring({ frame, fps, config: { damping: 11, stiffness: 140 } });
  const globo = spring({ frame: frame - 8, fps, config: { damping: 12, stiffness: 180 } });
  const letras = Math.floor(interpolate(frame, [12, 12 + texto.length * 1.3], [0, texto.length], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
  return (
    <AbsoluteFill style={{ opacity: salida }}>
      <FondoMorado />
      <div style={{ position: 'absolute', left: 90, right: 90, top: 230, transform: `scale(${globo})`, transformOrigin: '30% 100%' }}>
        <div style={{ position: 'relative', background: '#fff', border: '7px solid #2b1d00', borderRadius: 40, padding: '34px 44px', fontFamily: MANO, fontWeight: 700, fontSize: texto.length > 60 ? 62 : 76, color: '#2b1d00', lineHeight: 1.1, textAlign: 'center', minHeight: 120 }}>
          {texto.slice(0, letras)}
          <div style={{ position: 'absolute', left: 230, bottom: -46, width: 0, height: 0, borderLeft: '30px solid transparent', borderRight: '30px solid transparent', borderTop: '46px solid #2b1d00' }} />
          <div style={{ position: 'absolute', left: 239, bottom: -33, width: 0, height: 0, borderLeft: '21px solid transparent', borderRight: '21px solid transparent', borderTop: '34px solid #fff' }} />
        </div>
      </div>
      <div style={{ position: 'absolute', left: 170, top: 640, transform: `translateY(${(1 - entra) * 600}px)` }}>
        <Chispa pose={pose} expresion={expresion} hablando={letras < texto.length || frame % 60 < 40} tam={560} />
      </div>
    </AbsoluteFill>
  );
};
