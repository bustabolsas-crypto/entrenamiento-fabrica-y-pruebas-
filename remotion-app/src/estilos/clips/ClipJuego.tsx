/* ClipJuego — Un pedazo de un video de juego (gameplay) puesto en vertical, como en los canales de clips:
 * el video horizontal al centro con su copia borrosa de fondo (o recortado a lo alto), número de lugar
 * ("#3"), título arriba, un "golpe" de zoom en el momento fuerte y barra de avance.
 * El video tiene que estar en public/ (la fábrica lo enlaza en public/clips/).
 */
import { AbsoluteFill, interpolate, OffthreadVideo, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { SANS } from '../../fuentes';

interface Props {
  src: string; // ruta dentro de public/ (ej. "clips/gta/partida1.mp4")
  desde?: number; // segundo del video donde empieza
  pico?: number; // segundo (dentro del clip) del momento fuerte: ahí da el golpe de zoom
  numero?: number; // lugar en el top (ej. 3 → "#3")
  titulo?: string; // texto de arriba (ej. "TOP 6 MOMENTOS MÁS LOCOS")
  encuadre?: 'relleno' | 'recorte' | 'cara'; // relleno: horizontal al centro con fondo borroso; recorte: llena la pantalla; cara: llena la pantalla siguiendo la cara de quien habla
  camino?: [number, number][]; // (con encuadre 'cara') [segundo dentro del clip, centro de la toma 0-1 del ancho]: lo saca fabrica/clips/encuadre.py
  aspecto?: number; // ancho / alto del video original (16:9 = 1.78)
  volumen?: number; // volumen del juego (0 a 1)
  color?: string; // color de acento
  aviso?: string; // aviso de clip pagado que piden las campañas (ej. "#ad"): se ve todo el clip
  duracionFrames: number;
}

export const ClipJuego = ({ src, desde = 0, pico, numero, titulo, encuadre = 'relleno', camino, aspecto = 16 / 9, volumen = 0.7, color = '#ffd400', aviso, duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const archivo = staticFile(src);
  const inicio = Math.round(desde * fps);

  // golpe de zoom en el momento fuerte (sube rápido y regresa)
  const fp = pico !== undefined ? Math.round(pico * fps) : -999;
  const golpe = interpolate(frame, [fp - 2, fp + 3, fp + 18], [0, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const tiembla = golpe > 0.05 ? Math.sin(frame * 2.3) * 10 * golpe : 0;
  const lento = interpolate(frame, [0, duracionFrames], [1, 1.025]); // acercamiento lento para que nunca se vea quieto

  const entraNumero = spring({ frame: frame - 2, fps, config: { damping: 10, stiffness: 180 } });
  const entraTitulo = spring({ frame, fps, config: { damping: 16, stiffness: 140 } });

  // HORIZONTAL (YouTube 16:9): el clip llena la pantalla y los textos van como en una compilación de YouTube
  if (width > height) {
    const rotulo = interpolate(frame, [0, 10, 3.2 * fps, 3.2 * fps + 10], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    return (
      <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
        <AbsoluteFill style={{ transform: `translateX(${tiembla}px) scale(${lento * (1 + golpe * 0.08)})` }}>
          <OffthreadVideo src={archivo} trimBefore={inicio} volume={volumen} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </AbsoluteFill>
        <AbsoluteFill style={{ background: '#fff', opacity: golpe * 0.2, pointerEvents: 'none' }} />
        {numero !== undefined ? (
          <div style={{ position: 'absolute', left: 50, top: 40, transform: `rotate(-6deg) scale(${entraNumero})`, transformOrigin: 'left center' }}>
            <span style={{ fontFamily: SANS, fontWeight: 900, fontSize: 150, color, WebkitTextStroke: '12px #000', paintOrder: 'stroke fill', textShadow: '0 8px 0 #000' }}>#{numero}</span>
          </div>
        ) : null}
        {titulo ? (
          // rótulo arriba a la izquierda los primeros 3 s (abajo van los subtítulos; debajo del número si hay)
          <div style={{ position: 'absolute', left: 60, top: numero !== undefined ? 250 : 120, maxWidth: 1600, opacity: rotulo, transform: `translateX(${(1 - rotulo) * -60}px)` }}>
            <span style={{ fontFamily: SANS, fontWeight: 900, fontSize: titulo.length > 34 ? 66 : 82, lineHeight: 1.1, color: '#fff', background: '#000c', padding: '10px 22px', borderLeft: `12px solid ${color}`, textTransform: 'uppercase', boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone' }}>{titulo}</span>
          </div>
        ) : null}
        {aviso ? (
          <div style={{ position: 'absolute', right: 40, top: 40 }}>
            <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 30, color: '#fff', background: '#000b', padding: '6px 16px', borderRadius: 10 }}>{aviso}</span>
          </div>
        ) : null}
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      {encuadre === 'relleno' ? (
        <>
          {/* copia borrosa que llena el fondo */}
          <AbsoluteFill style={{ transform: `scale(${1.25 * lento})`, filter: 'blur(28px) brightness(0.55) saturate(1.2)' }}>
            <OffthreadVideo src={archivo} trimBefore={inicio} muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </AbsoluteFill>
          {/* el video, un poco más ancho que la pantalla para que se vea grande */}
          <div style={{ position: 'absolute', left: '50%', top: 860, width: 1080, transform: `translate(-50%, -50%) translateX(${tiembla}px) scale(${1 + golpe * 0.06})`, boxShadow: '0 20px 60px #000a' }}>
            <OffthreadVideo src={archivo} trimBefore={inicio} volume={volumen} style={{ width: '100%', display: 'block', border: `6px solid ${color}`, borderLeft: 'none', borderRight: 'none' }} />
          </div>
        </>
      ) : encuadre === 'cara' ? (
        // como OpusClip: el video llena lo alto y la "cámara" sigue la cara (el camino ya viene suavizado y con saltos en los cortes)
        (() => {
          const ancho = 1920 * aspecto;
          const t = frame / fps;
          const c = camino?.length ? camino : [[0, 0.5]] as [number, number][];
          let x = c[c.length - 1][1];
          for (let i = 0; i < c.length - 1; i++) {
            if (t >= c[i][0] && t <= c[i + 1][0]) {
              // si entre dos muestras hay un salto grande es un corte: salta, no barre la pantalla
              x = Math.abs(c[i + 1][1] - c[i][1]) > 0.2 ? (t - c[i][0] < (c[i + 1][0] - c[i][0]) / 2 ? c[i][1] : c[i + 1][1]) : interpolate(t, [c[i][0], c[i + 1][0]], [c[i][1], c[i + 1][1]]);
              break;
            }
          }
          if (t < c[0][0]) x = c[0][1];
          const izq = Math.max(1080 - ancho, Math.min(0, 540 - x * ancho));
          return (
            <AbsoluteFill style={{ transform: `translateX(${tiembla}px) scale(${1 + golpe * 0.08})` }}>
              <OffthreadVideo src={archivo} trimBefore={inicio} volume={volumen} style={{ position: 'absolute', left: izq, top: 0, width: ancho, height: 1920 }} />
            </AbsoluteFill>
          );
        })()
      ) : (
        <AbsoluteFill style={{ transform: `translateX(${tiembla}px) scale(${lento * (1 + golpe * 0.12)})` }}>
          <OffthreadVideo src={archivo} trimBefore={inicio} volume={volumen} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </AbsoluteFill>
      )}
      {/* destello en el golpe */}
      <AbsoluteFill style={{ background: '#fff', opacity: golpe * 0.25, pointerEvents: 'none' }} />
      {titulo ? (
        <div style={{ position: 'absolute', top: 210, left: 50, right: 50, textAlign: 'center', transform: `scale(${0.85 + entraTitulo * 0.15})` }}>
          <span style={{ fontFamily: SANS, fontWeight: 900, fontSize: titulo.length > 28 ? 66 : 80, lineHeight: 1.05, color: '#fff', textTransform: 'uppercase', WebkitTextStroke: '10px #000', paintOrder: 'stroke fill', textShadow: '0 8px 0 #000' }}>{titulo}</span>
        </div>
      ) : null}
      {numero !== undefined ? (
        <div style={{ position: 'absolute', left: 60, top: titulo ? 400 : 200, transform: `rotate(-8deg) scale(${entraNumero})`, transformOrigin: 'left center' }}>
          <span style={{ fontFamily: SANS, fontWeight: 900, fontSize: 190, color, WebkitTextStroke: '14px #000', paintOrder: 'stroke fill', textShadow: '0 10px 0 #000' }}>#{numero}</span>
        </div>
      ) : null}
      {aviso ? (
        <div style={{ position: 'absolute', top: encuadre === 'relleno' ? 1210 : 1250, left: 0, right: 0, textAlign: 'center' }}>
          <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 40, color: '#fff', background: '#000b', padding: '8px 22px', borderRadius: 14 }}>{aviso}</span>
        </div>
      ) : null}
      {/* barra de avance del clip */}
      <div style={{ position: 'absolute', left: 0, top: encuadre === 'relleno' ? 1172 : 120, height: 12, width: `${(frame / duracionFrames) * 100}%`, background: color }} />
    </AbsoluteFill>
  );
};
