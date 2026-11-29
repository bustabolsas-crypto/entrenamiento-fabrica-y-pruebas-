/* CapituloYT — Cortinilla de capítulo para videos largos de YouTube (compilaciones, mini documentales):
 * número grande + título, entra con golpe y se va deslizando. Sirve en horizontal (16:9) y en vertical.
 */
import { AbsoluteFill, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';

const SANS = 'Montserrat, Arial Black, sans-serif';

interface Props {
  numero?: number | string; // "#5" o "Capítulo 2" (si es número se pone con #)
  titulo?: string;
  subtitulo?: string;
  src?: string; // opcional: el clip que viene, borroso de fondo (adelanto)
  desde?: number;
  color?: string;
  duracionFrames: number;
}

export const CapituloYT = ({ numero, titulo, subtitulo, src, desde = 0, color = '#ffd400', duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const horiz = width > height;
  const entra = spring({ frame, fps, config: { damping: 13, stiffness: 170 } });
  const sale = interpolate(frame, [duracionFrames - 8, duracionFrames], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const barrido = interpolate(frame, [0, 12], [0, 1], { extrapolateRight: 'clamp' });
  const etiqueta = typeof numero === 'number' ? `#${numero}` : numero;
  return (
    <AbsoluteFill style={{ background: '#0d0d12', overflow: 'hidden' }}>
      {src ? (
        <AbsoluteFill style={{ transform: `scale(${1.15 + frame * 0.002})`, filter: 'blur(18px) brightness(0.35) saturate(1.2)' }}>
          <OffthreadVideo src={staticFile(src)} trimBefore={Math.round(desde * fps)} muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </AbsoluteFill>
      ) : null}
      {/* franjas diagonales que se mueven (para que nunca esté quieto) */}
      {Array.from({ length: 14 }).map((_, i) => (
        <div key={i} style={{ position: 'absolute', left: -400 + i * 260 + ((frame * 6) % 260), top: -200, width: 110, height: height + 400, background: i % 2 ? '#ffffff08' : '#ffffff04', transform: 'rotate(18deg)' }} />
      ))}
      {/* barra de color que barre */}
      <div style={{ position: 'absolute', left: 0, top: horiz ? height * 0.5 - 150 : height * 0.5 - 230, height: horiz ? 300 : 460, width: `${barrido * 100}%`, background: color, transform: `translateX(${sale * width}px)` }} />
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', flexDirection: horiz ? 'row' : 'column', gap: horiz ? 50 : 10, transform: `translateX(${sale * -width}px) scale(${0.7 + entra * 0.3})`, opacity: entra }}>
        {etiqueta !== undefined ? (
          <span style={{ fontFamily: SANS, fontWeight: 900, fontSize: horiz ? 230 : 260, color: '#0d0d12', lineHeight: 1 }}>{etiqueta}</span>
        ) : null}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: horiz ? 'flex-start' : 'center', maxWidth: horiz ? 1100 : 940, textAlign: horiz ? 'left' : 'center' }}>
          {titulo ? <span style={{ fontFamily: SANS, fontWeight: 900, fontSize: titulo.length > 26 ? 70 : 92, lineHeight: 1.02, color: '#0d0d12', textTransform: 'uppercase' }}>{titulo}</span> : null}
          {subtitulo ? <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 40, color: '#0d0d12cc', marginTop: 10 }}>{subtitulo}</span> : null}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
