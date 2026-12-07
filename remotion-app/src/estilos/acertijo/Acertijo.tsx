/* Acertijo interactivo (tipo "si lo resuelves, eres genio"): tres piezas que se usan juntas.
 * - AcertijoReglas: la tarjeta con las reglas del reto (etiqueta de color → resultado + ícono), fila por fila.
 * - CuentaRegresiva: cronómetro grande que baja segundo a segundo (calculado del cuadro), pista abajo y signos "?" flotando.
 * - RespondeComentario: barra "escribe tu respuesta" que se escribe sola, corazón +1 y el cartel "la respuesta, en el próximo video".
 * Todo sale de useCurrentFrame/spring/interpolate. Colores oscuros con neón para que contraste en el celular.
 */
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SANS } from '../../fuentes';
import { Icono } from '../../recursos/Icono';
import { useT } from '../../idioma';

const FONDO = 'radial-gradient(circle at 50% 35%, #2a2f6b 0%, #12153a 55%, #070818 100%)';
const NEON = '#ffd23f';

const Estrellas = ({ f }: { f: number }) => (
  <svg width="1080" height="1920" style={{ position: 'absolute', inset: 0 }}>
    {Array.from({ length: 40 }, (_, i) => {
      const x = (i * 263) % 1080, y = (i * 517) % 1300;
      return <circle key={i} cx={x} cy={y} r={2 + (i % 3)} fill="#fff" opacity={0.25 + 0.5 * Math.abs(Math.sin(f / 20 + i))} />;
    })}
  </svg>
);

const Signos = ({ f, color = '#ff3df2' }: { f: number; color?: string }) => (
  <>
    {[[90, 420], [940, 360], [140, 1180], [930, 1120], [520, 250]].map(([x, y], i) => (
      <div key={i} style={{ position: 'absolute', left: x, top: y + Math.sin(f / 14 + i) * 18, fontFamily: SANS, fontWeight: 900, fontSize: 70 + (i % 2) * 30,
        color: i % 2 ? '#7cf3ff' : color, transform: `rotate(${Math.sin(f / 20 + i) * 15}deg)`, textShadow: `0 0 24px ${i % 2 ? '#7cf3ff' : color}`, opacity: 0.85 }}>?</div>
    ))}
  </>
);

interface Fila { etiqueta: string; color?: string; resultado?: string; icono?: string; iconoSvg?: string }
export const AcertijoReglas = ({ titulo, filas = [], duracionFrames }: { titulo: string; filas: Fila[]; duracionFrames: number }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entra = spring({ frame: f, fps, config: { damping: 14 } });
  const paso = (duracionFrames * 0.7) / Math.max(1, filas.length);
  return (
    <AbsoluteFill style={{ background: FONDO }}>
      <Estrellas f={f} />
      <div style={{ position: 'absolute', left: 70, right: 70, top: 280, height: 1020, display: 'flex', flexDirection: 'column', padding: '64px 50px 60px', borderRadius: 40, background: 'linear-gradient(180deg,#f4f1e8,#d9d4c4)',
        border: '10px solid #3a3a52', boxShadow: '0 40px 80px rgba(0,0,0,.55), inset 0 4px 0 #fff', transform: `translateY(${(1 - entra) * 900}px) rotate(${(1 - entra) * -6}deg)` }}>
        <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 84, color: '#22223a', textAlign: 'center', textTransform: 'uppercase', marginBottom: 50, lineHeight: 1 }}>{titulo}</div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-evenly' }}>
        {filas.map((r, i) => {
          const s = spring({ frame: f - 10 - i * paso, fps, config: { damping: 12, stiffness: 150 } });
          const s2 = spring({ frame: f - 10 - i * paso - 12, fps, config: { damping: 13 } });
          const col = r.color ?? (i % 2 ? '#e8262e' : '#1faa59');
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 26, marginTop: 40 + Math.max(0, 4 - filas.length) * 70, opacity: s, transform: `translateX(${(1 - s) * -200}px)` }}>
              <div style={{ background: col, color: '#fff', fontFamily: SANS, fontWeight: 900, fontSize: 62, padding: '18px 34px', borderRadius: 999, border: '7px solid #22223a', textTransform: 'uppercase' }}>{r.etiqueta}</div>
              <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 76, color: '#22223a' }}>→</div>
              <div style={{ opacity: s2, transform: `scale(${0.6 + s2 * 0.4})`, display: 'flex', alignItems: 'center', gap: 16 }}>
                {r.resultado ? <span style={{ fontFamily: SANS, fontWeight: 900, fontSize: 62, color: col, textTransform: 'uppercase' }}>{r.resultado}</span> : null}
                {r.iconoSvg ? <Icono svg={r.iconoSvg} tamano={140} /> : null}
              </div>
            </div>
          );
        })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const CuentaRegresiva = ({ pregunta, segundos = 5, pista, duracionFrames }: { pregunta: string; segundos?: number; pista?: string; duracionFrames: number }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const T = useT();
  const total = Math.min(segundos * fps, duracionFrames - 6);
  const quedan = Math.max(0, Math.ceil((total - f) / fps * (segundos * fps / total)));
  const frac = interpolate(f, [0, total], [1, 0], { extrapolateRight: 'clamp' });
  const late = 1 + 0.06 * Math.max(0, Math.cos(((f % fps) / fps) * Math.PI * 2)) * (f < total ? 1 : 0);
  const entra = spring({ frame: f, fps, config: { damping: 12 } });
  const pistaS = spring({ frame: f - fps * 0.8, fps, config: { damping: 14 } });
  const R = 300, C = 2 * Math.PI * R;
  const col = quedan <= 2 ? '#ff4d4d' : '#22e07a';
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 45%, #1c6b5a 0%, #0c2f2a 60%, #061512 100%)' }}>
      <Signos f={f} color={NEON} />
      <div style={{ position: 'absolute', top: 150, left: 40, right: 40, textAlign: 'center', fontFamily: SANS, fontWeight: 900, fontSize: 82, color: NEON, textShadow: `0 0 30px ${NEON}`, textTransform: 'uppercase' }}>{pregunta}</div>
      <div style={{ position: 'absolute', left: 540 - 360, top: 380, width: 720, height: 760, transform: `scale(${entra * late})` }}>
        <div style={{ position: 'absolute', left: 300, top: 0, width: 120, height: 70, borderRadius: 16, background: '#cfd6dc', border: '8px solid #1d2326' }} />
        <svg width="720" height="720" style={{ position: 'absolute', top: 40 }}>
          <circle cx="360" cy="360" r="345" fill="#1d2326" />
          <circle cx="360" cy="360" r={R} fill="#0f1416" stroke="#2a3236" strokeWidth="44" />
          <circle cx="360" cy="360" r={R} fill="none" stroke={col} strokeWidth="44" strokeDasharray={C} strokeDashoffset={C * (1 - frac)} transform="rotate(-90 360 360)" strokeLinecap="round" />
          <line x1="360" y1="360" x2={360 + Math.sin(frac * Math.PI * 2) * 230} y2={360 - Math.cos(frac * Math.PI * 2) * 230} stroke="#ff4d4d" strokeWidth="10" strokeLinecap="round" />
        </svg>
        <div style={{ position: 'absolute', top: 40, left: 0, width: 720, height: 720, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: SANS, fontWeight: 900, fontSize: 300, color: '#fff' }}>{quedan}</div>
      </div>
      {pista ? (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 1200, background: NEON, padding: '24px 40px', transform: `translateX(${(1 - pistaS) * -1100}px)`, borderTop: '6px solid #1d2326', borderBottom: '6px solid #1d2326' }}>
          <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 34, color: '#5b4a00', textAlign: 'center' }}>{T.pista ?? 'PISTA'}</div>
          <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 54, color: '#1d2326', textAlign: 'center', textTransform: 'uppercase' }}>{pista}</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

export const RespondeComentario = ({ texto, cartel, duracionFrames }: { texto?: string; cartel?: string; duracionFrames: number }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const T = useT();
  const escribir = texto ?? T.escribeRespuesta ?? 'Escribe tu respuesta…';
  const letras = Math.floor(interpolate(f, [8, Math.min(duracionFrames * 0.45, 8 + escribir.length * 2.2)], [0, escribir.length], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
  const barra = spring({ frame: f, fps, config: { damping: 13 } });
  const corazon = spring({ frame: f - duracionFrames * 0.45, fps, config: { damping: 8 } });
  const cart = spring({ frame: f - duracionFrames * 0.55, fps, config: { damping: 12 } });
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 40%, #3b2a8a 0%, #1a1450 60%, #0a0826 100%)' }}>
      <Estrellas f={f} />
      <Signos f={f} />
      <div style={{ position: 'absolute', left: 60, right: 60, top: 420, height: 150, borderRadius: 999, background: '#fff', display: 'flex', alignItems: 'center', gap: 24, padding: '0 30px',
        transform: `translateY(${(1 - barra) * -400}px)`, boxShadow: '0 20px 50px rgba(0,0,0,.4)' }}>
        <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'linear-gradient(135deg,#a78bfa,#7c3aed)' }} />
        <div style={{ flex: 1, fontFamily: SANS, fontWeight: 700, fontSize: 48, color: letras ? '#222' : '#999' }}>{escribir.slice(0, letras)}<span style={{ opacity: Math.floor(f / 8) % 2 ? 1 : 0 }}>|</span></div>
        <div style={{ width: 84, height: 84, borderRadius: '50%', background: '#5b5bf0', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 44 }}>➤</div>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 680, textAlign: 'center', transform: `scale(${corazon})` }}>
        <span style={{ fontSize: 300 }}>❤️</span>
        <span style={{ fontFamily: SANS, fontWeight: 900, fontSize: 90, color: '#fff', marginLeft: 10, verticalAlign: 'top', opacity: interpolate(f - duracionFrames * 0.45, [0, 20], [1, 0.2], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }), position: 'relative', top: -interpolate(f - duracionFrames * 0.45, [0, 30], [0, 60], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) }}>+1</span>
      </div>
      {!cartel ? (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 1020, height: 300 }}>
          {[0, 1, 2, 3, 4].map((i) => {
            const t = ((f + i * 22) % 110) / 110;
            return <div key={i} style={{ position: 'absolute', left: 140 + i * 170, top: 260 - t * 300, opacity: Math.sin(t * Math.PI), fontSize: 90, transform: `scale(${0.8 + 0.4 * Math.sin(t * Math.PI)})` }}>💬</div>;
          })}
          <div style={{ position: 'absolute', left: 0, right: 0, top: 180, textAlign: 'center', fontFamily: SANS, fontWeight: 900, fontSize: 70, color: '#ffd23f', textShadow: '0 0 24px #ffd23f' }}>
            {Math.round(interpolate(f, [0, duracionFrames], [3, 47], { extrapolateRight: 'clamp' }))} 💬
          </div>
        </div>
      ) : null}
      {cartel ? (
        <div style={{ position: 'absolute', left: 120, right: 120, top: 1050, borderRadius: 30, overflow: 'hidden', border: '8px solid #fff', transform: `scale(${cart}) rotate(${(1 - cart) * 8}deg)`, boxShadow: '0 30px 60px rgba(0,0,0,.5)' }}>
          <div style={{ background: '#e8262e', color: '#fff', fontFamily: SANS, fontWeight: 900, fontSize: 52, textAlign: 'center', padding: '18px 10px', textTransform: 'uppercase' }}>{T.respuesta ?? 'Respuesta'}</div>
          <div style={{ background: '#fff', color: '#111', fontFamily: SANS, fontWeight: 900, fontSize: 84, textAlign: 'center', padding: '34px 20px', textTransform: 'uppercase', lineHeight: 1 }}>{cartel}</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
