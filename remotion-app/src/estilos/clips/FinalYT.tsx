/* FinalYT — Pantalla final de un video largo de YouTube (horizontal): "SUSCRÍBETE" + pregunta para comentarios,
 * con huecos libres donde YouTube pone sus elementos (2 videos a la derecha y el botón redondo de suscribirse).
 * Necesita 5 a 20 s (YouTube solo deja poner la pantalla final en los últimos 20 s).
 */
import { AbsoluteFill, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { useT } from '../../idioma';

const SANS = 'Montserrat, Arial Black, sans-serif';

interface Props {
  texto?: string; // grande (por defecto "¡SUSCRÍBETE!")
  pregunta?: string; // chica, para comentarios
  src?: string; // clip de fondo (borroso)
  desde?: number;
  color?: string;
  duracionFrames: number;
}

export const FinalYT = ({ texto: textoDado, pregunta: preguntaDada, src, desde = 0, color = '#ffd400', duracionFrames }: Props) => {
  const T = useT();
  const texto = textoDado ?? T.suscribete;
  const pregunta = preguntaDada ?? T.preguntaComentarios;
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entra = spring({ frame, fps, config: { damping: 12, stiffness: 150 } });
  const late = 1 + Math.sin(frame / 9) * 0.03; // late suave para que nunca esté quieto
  const huecos = interpolate(frame, [8, 22], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const sale = interpolate(frame, [duracionFrames - 10, duracionFrames], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ background: '#0d0d12', overflow: 'hidden', opacity: sale }}>
      {src ? (
        <AbsoluteFill style={{ transform: `scale(${1.15 + frame * 0.0008})`, filter: 'blur(22px) brightness(0.32) saturate(1.2)' }}>
          <OffthreadVideo src={staticFile(src)} trimBefore={Math.round(desde * fps)} muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </AbsoluteFill>
      ) : null}
      {/* izquierda: el llamado */}
      <div style={{ position: 'absolute', left: 110, top: 190, width: 980, transform: `translateX(${(1 - entra) * -120}px)`, opacity: entra }}>
        <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 132, lineHeight: 1, color, WebkitTextStroke: '12px #000', paintOrder: 'stroke fill', textShadow: '0 10px 0 #000', transform: `scale(${late})`, transformOrigin: 'left center' }}>{texto}</div>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 52, lineHeight: 1.15, color: '#fff', marginTop: 40, maxWidth: 900, textShadow: '0 4px 0 #000' }}>{pregunta}</div>
      </div>
      {/* hueco redondo para el botón de suscribirse de YouTube */}
      <div style={{ position: 'absolute', left: 110, top: 640, width: 240, height: 240, borderRadius: '50%', border: `6px dashed ${color}`, opacity: huecos * 0.8 }} />
      {/* huecos de 560×315 para los videos sugeridos */}
      {[170, 590].map((y, i) => (
        <div key={i} style={{ position: 'absolute', left: 1250, top: y, width: 560, height: 315, borderRadius: 16, border: '6px solid #ffffffcc', background: '#00000055', transform: `translateX(${(1 - huecos) * 200}px)`, opacity: huecos }} />
      ))}
    </AbsoluteFill>
  );
};
