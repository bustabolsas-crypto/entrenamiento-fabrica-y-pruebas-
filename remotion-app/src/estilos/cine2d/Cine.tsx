/* CINE 2D: historias tensas tipo "¿qué harías?" (A/B). Oscuro, luz cálida naranja, grano de película y viñeta.
 * Piezas:
 * - CelularCine: el celular como protagonista (chat, llamada con contador, ubicación compartida, marcar 911, notificación).
 * - MapaNoche: calles vistas desde arriba de noche, casas con ventanas encendidas, un carro con faros que sigue una ruta y un pin.
 * - PersonaCine: medio cuerpo de una persona dibujada con sombras suaves (parpadea, respira, mira), en un cuarto oscuro.
 * - EleccionAB: el cierre: la persona al centro y dos círculos A y B con su opción; cartel "Parte 2".
 * Todo sale de useCurrentFrame/spring/interpolate. Textos fijos con useT().
 */
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SANS } from '../../fuentes';
import { Icono } from '../../recursos/Icono';
import { useT } from '../../idioma';

const NAR = '#ff8a3d';
const NAR2 = '#ffb067';
const TINTA = '#16110f';
const azar = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/* ---------- capa de cine: grano, viñeta, luz que respira ---------- */
export const CapaCine = ({ f, luz = 0.5 }: { f: number; luz?: number }) => (
  <>
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, transparent 45%, rgba(0,0,0,.72) 100%)', pointerEvents: 'none' }} />
    {/* (el grano de película se quitó: hacía rayas sobre las caras) */}
    <AbsoluteFill style={{ pointerEvents: 'none', background: `radial-gradient(circle at 50% 30%, rgba(255,138,61,${0.08 + 0.04 * Math.sin(f / 25) * luz}), transparent 60%)` }} />
  </>
);

const Fondo = ({ f }: { f: number }) => (
  <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 35%, #3a2a22 0%, #1d1512 55%, #0d0908 100%)' }}>
    {Array.from({ length: 14 }, (_, i) => (
      <div key={i} style={{ position: 'absolute', left: azar(i) * 1080 - 80, top: azar(i + 9) * 1700 - 80, width: 160 + azar(i + 4) * 160, height: 160 + azar(i + 4) * 160, borderRadius: '50%',
        background: `radial-gradient(circle, rgba(255,160,90,${0.06 + azar(i + 2) * 0.08}), transparent 70%)`, transform: `translateY(${Math.sin(f / 40 + i) * 14}px)` }} />
    ))}
  </AbsoluteFill>
);

/** Cartel de abajo con borde naranja (como el de las referencias). */
const Rotulo = ({ texto, f, desde = 10 }: { texto?: string; f: number; desde?: number }) => {
  const { fps } = useVideoConfig();
  if (!texto) return null;
  const s = spring({ frame: f - desde, fps, config: { damping: 13 } });
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 120, display: 'flex', justifyContent: 'center', transform: `scale(${0.7 + s * 0.3})`, opacity: s }}>
      <div style={{ padding: '16px 34px', borderRadius: 18, border: `5px solid ${NAR}`, background: 'rgba(30,18,12,.88)', fontFamily: SANS, fontWeight: 900, fontSize: 50, color: NAR2,
        textTransform: 'uppercase', letterSpacing: 1, boxShadow: `0 0 40px rgba(255,138,61,.35)` }}>{texto}</div>
    </div>
  );
};


/** Marcador fijo de la historia (saldo, contador, reloj): sale arriba en todas las escenas que lo pidan. */
export interface MarcadorCine { etiqueta: string; valor: string; color?: string }
const Marcador = ({ m }: { m?: MarcadorCine }) => {
  if (!m) return null;
  return (
    <div style={{ position: 'absolute', top: 40, left: 40, padding: '12px 22px', borderRadius: 16, background: 'rgba(15,10,8,.9)', border: `4px solid ${m.color ?? NAR}`, zIndex: 5 }}>
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 24, color: '#bba', textTransform: 'uppercase' }}>{m.etiqueta}</div>
      <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 52, color: m.color ?? NAR2, lineHeight: 1 }}>{m.valor}</div>
    </div>
  );
};

/* ================= CELULAR ================= */
interface Mensaje { de?: 'yo' | 'otro'; texto: string; hora?: string }
interface PropsCel {
  modo?: 'chat' | 'llamada' | 'ubicacion' | 'marcar' | 'notificacion';
  contacto?: string; mensajes?: Mensaje[]; llamadas?: number; numero?: string; compartida?: boolean; nota?: string;
  hora?: string; rotulo?: string; inclinar?: number; marcador?: MarcadorCine; duracionFrames: number;
}
export const CelularCine = ({ modo = 'chat', contacto = 'Mamá', mensajes = [], llamadas = 9, numero = '911', compartida = true, nota, hora = '23:47', rotulo, inclinar = -8, marcador, duracionFrames }: PropsCel) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const T = useT();
  const entra = spring({ frame: f, fps, config: { damping: 16, mass: 1.1 } });
  const empuje = interpolate(f, [0, duracionFrames], [1, 1.07]);
  const W = 700, H = 1180;
  const inicial = contacto.trim()[0]?.toUpperCase() ?? '?';
  const prog = (a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  let pantalla: JSX.Element;
  if (modo === 'llamada') {
    const n = Math.max(1, Math.round(interpolate(f, [0, duracionFrames * 0.8], [Math.max(1, llamadas - 5), llamadas], { extrapolateRight: 'clamp' })));
    const anillo = (f % 30) / 30;
    pantalla = (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 170, height: '100%' }}>
        <div style={{ position: 'relative', width: 230, height: 230 }}>
          <div style={{ position: 'absolute', inset: -anillo * 80, borderRadius: '50%', border: `4px solid rgba(255,138,61,${1 - anillo})` }} />
          <div style={{ width: 230, height: 230, borderRadius: '50%', background: `linear-gradient(135deg, #e85d2a, #8a2c12)`, display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: SANS, fontWeight: 900, fontSize: 110, color: '#fff' }}>{inicial}</div>
        </div>
        <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 64, color: '#fff', marginTop: 40 }}>{contacto}</div>
        <div style={{ fontFamily: SANS, fontSize: 36, color: '#bba' }}>{T.llamando ?? 'Llamando…'}</div>
        <div style={{ marginTop: 70, padding: '22px 50px', borderRadius: 26, border: `4px solid ${NAR}`, textAlign: 'center', background: 'rgba(255,138,61,.08)' }}>
          <div style={{ fontFamily: SANS, fontSize: 30, color: NAR2 }}>{T.llamadas ?? 'llamadas'}</div>
          <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 110, color: '#fff', lineHeight: 1 }}>{n}</div>
        </div>
        <div style={{ marginTop: 'auto', marginBottom: 90, width: 130, height: 130, borderRadius: '50%', background: '#e5383b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 64, transform: 'rotate(135deg)', color: '#fff' }}>✆</div>
      </div>
    );
  } else if (modo === 'ubicacion') {
    const t = spring({ frame: f - 14, fps, config: { damping: 12 } });
    const on = compartida ? t : 1 - t;
    pantalla = (
      <div style={{ padding: '200px 40px 0' }}>
        <div style={{ fontFamily: SANS, fontSize: 42, color: '#998', marginBottom: 24 }}>{T.ubicacion ?? 'Ubicación'}</div>
        <div style={{ borderRadius: 30, border: `4px solid ${NAR}`, padding: 34, background: 'rgba(255,138,61,.07)', display: 'flex', alignItems: 'center', gap: 26 }}>
          <div style={{ width: 96, height: 96, borderRadius: '50%', background: '#c0392b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: SANS, fontWeight: 900, fontSize: 50, color: '#fff' }}>{inicial}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 54, color: '#fff' }}>{contacto}</div>
            <div style={{ fontFamily: SANS, fontSize: 32, color: '#bba' }}>{on > 0.5 ? (T.compartidaDesde ?? 'Compartida desde hoy') : (T.noCompartida ?? 'No compartida')}</div>
          </div>
          <div style={{ width: 130, height: 74, borderRadius: 99, background: on > 0.5 ? NAR : '#555', position: 'relative', transition: 'none' }}>
            <div style={{ position: 'absolute', top: 7, left: 7 + on * 56, width: 60, height: 60, borderRadius: '50%', background: '#fff' }} />
          </div>
        </div>
        {nota ? <div style={{ fontFamily: SANS, fontSize: 44, color: '#cba', marginTop: 34, opacity: prog(20, 35) }}>{nota}</div> : null}
      </div>
    );
  } else if (modo === 'marcar') {
    const n = numero.slice(0, Math.floor(interpolate(f, [8, 8 + numero.length * 9], [0, numero.length], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })));
    const tecla = numero[Math.max(0, n.length - 1)];
    pantalla = (
      <div style={{ paddingTop: 170, textAlign: 'center' }}>
        <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 130, color: '#fff', height: 160, letterSpacing: 6 }}>{n}</div>
        <div style={{ fontFamily: SANS, fontSize: 30, color: '#bba', marginBottom: 40 }}>{n.length === numero.length ? (T.llamandoEmergencias ?? 'Llamando a emergencias…') : ' '}</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 130px)', gap: 26, justifyContent: 'center' }}>
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((k) => {
            const activa = k === tecla && (f - 8) % 9 < 5 && n.length > 0;
            return <div key={k} style={{ width: 130, height: 130, borderRadius: '50%', background: activa ? NAR : 'rgba(255,255,255,.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: SANS, fontWeight: 700, fontSize: 56, color: '#fff' }}>{k}</div>;
          })}
        </div>
        <div style={{ margin: '40px auto 0', width: 130, height: 130, borderRadius: '50%', background: '#2ecc71', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 64, color: '#fff' }}>✆</div>
      </div>
    );
  } else if (modo === 'notificacion') {
    const s = spring({ frame: f - 10, fps, config: { damping: 11 } });
    pantalla = (
      <div style={{ paddingTop: 120, textAlign: 'center' }}>
        <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 150, color: '#fff' }}>{hora}</div>
        <div style={{ margin: '60px 30px 0', borderRadius: 30, background: 'rgba(255,255,255,.14)', padding: 30, textAlign: 'left', transform: `translateY(${(1 - s) * -200}px)`, opacity: s, backdropFilter: 'blur(10px)' }}>
          <div style={{ display: 'flex', gap: 18, alignItems: 'center' }}>
            <div style={{ width: 70, height: 70, borderRadius: 18, background: NAR, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: SANS, fontWeight: 900, fontSize: 40, color: '#fff' }}>{inicial}</div>
            <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 38, color: '#fff' }}>{contacto}</div>
          </div>
          <div style={{ fontFamily: SANS, fontSize: 46, color: '#eee', marginTop: 16 }}>{mensajes[0]?.texto ?? ''}</div>
        </div>
      </div>
    );
  } else {
    // chat: los mensajes entran uno por uno, el último con "escribiendo…"
    const paso = (duracionFrames * 0.75) / Math.max(1, mensajes.length);
    pantalla = (
      <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '110px 30px 22px', display: 'flex', alignItems: 'center', gap: 20, borderBottom: '2px solid rgba(255,255,255,.08)' }}>
          <div style={{ width: 80, height: 80, borderRadius: '50%', background: NAR, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: SANS, fontWeight: 900, fontSize: 42, color: '#fff' }}>{inicial}</div>
          <div><div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 50, color: '#fff' }}>{contacto}</div><div style={{ fontFamily: SANS, fontSize: 30, color: '#8c8' }}>{T.enLinea ?? 'en línea'}</div></div>
        </div>
        <div style={{ flex: 1, padding: 28, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: 18 }}>
          {mensajes.map((m, i) => {
            const s = spring({ frame: f - 6 - i * paso, fps, config: { damping: 13 } });
            if (s < 0.02) return null;
            const yo = m.de === 'yo';
            return (
              <div key={i} style={{ alignSelf: yo ? 'flex-end' : 'flex-start', maxWidth: '82%', padding: '18px 24px', borderRadius: 26, background: yo ? '#b4531f' : 'rgba(255,255,255,.12)',
                fontFamily: SANS, fontSize: 46, color: '#fff', opacity: s, transform: `translateY(${(1 - s) * 40}px) scale(${0.9 + s * 0.1})` }}>
                {m.texto}<div style={{ fontSize: 26, color: 'rgba(255,255,255,.55)', textAlign: 'right', marginTop: 6 }}>{m.hora ?? hora}</div>
              </div>
            );
          })}
        </div>
        <div style={{ margin: '0 24px 40px', borderRadius: 99, background: 'rgba(255,255,255,.08)', padding: '22px 30px', fontFamily: SANS, fontSize: 30, color: '#887' }}>{T.mensaje ?? 'Mensaje'}</div>
      </div>
    );
  }

  return (
    <AbsoluteFill>
      <Fondo f={f} />
      <div style={{ position: 'absolute', left: 540 - W / 2, top: 250, width: W, height: H, transform: `perspective(1800px) rotateY(${inclinar * (1 - entra * 0.4)}deg) rotateX(4deg) translateY(${(1 - entra) * 500}px) scale(${empuje})`,
        borderRadius: 80, padding: 16, background: 'linear-gradient(145deg,#3b2e29,#120d0b)', boxShadow: `0 60px 120px rgba(0,0,0,.7), 0 0 0 3px ${NAR}55, 0 0 80px rgba(255,138,61,.18)` }}>
        <div style={{ width: '100%', height: '100%', borderRadius: 66, overflow: 'hidden', background: 'linear-gradient(180deg,#1c1412,#0b0807)', position: 'relative' }}>
          <div style={{ position: 'absolute', top: 26, left: '50%', width: 170, height: 46, marginLeft: -85, borderRadius: 99, background: '#000', zIndex: 3 }} />
          <div style={{ position: 'absolute', top: 30, left: 50, fontFamily: SANS, fontWeight: 700, fontSize: 28, color: '#fff' }}>{hora}</div>
          {pantalla}
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(115deg, rgba(255,255,255,.08) 0%, transparent 35%)', pointerEvents: 'none' }} />
        </div>
      </div>
      <Rotulo texto={rotulo} f={f} desde={duracionFrames * 0.35} />
      <CapaCine f={f} />
      <Marcador m={marcador} />
    </AbsoluteFill>
  );
};

/* ================= MAPA DE NOCHE ================= */
interface PropsMapa { ruta?: number[][]; pin?: 'pregunta' | 'casa' | 'alerta'; rotulo?: string; carro?: boolean; marcador?: MarcadorCine; duracionFrames: number }
export const MapaNoche = ({ ruta = [[180, 1500], [180, 1000], [540, 1000], [540, 560], [900, 560]], pin = 'pregunta', rotulo, carro = true, marcador, duracionFrames }: PropsMapa) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = interpolate(f, [8, duracionFrames * 0.8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const largos = ruta.slice(1).map((p, i) => Math.hypot(p[0] - ruta[i][0], p[1] - ruta[i][1]));
  const total = largos.reduce((a, b) => a + b, 0);
  let d = t * total, k = 0;
  while (k < largos.length - 1 && d > largos[k]) { d -= largos[k]; k++; }
  const a = ruta[k], b = ruta[k + 1] ?? ruta[k];
  const u = largos[k] ? d / largos[k] : 0;
  const x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u;
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
  const cam = interpolate(f, [0, duracionFrames], [1.05, 1.18]);
  const pinS = spring({ frame: f - duracionFrames * 0.55, fps, config: { damping: 9 } });
  const fin = ruta[ruta.length - 1];
  const calles = [180, 540, 900];
  return (
    <AbsoluteFill style={{ background: '#140f0d' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${cam})`, transformOrigin: `${x}px ${y}px` }}>
        <svg width="1080" height="1920">
          <rect width="1080" height="1920" fill="#1b1512" />
          {/* manzanas con casas */}
          {[0, 1, 2, 3].map((r) => [0, 1].map((c) => {
            const bx = 220 + c * 360, by = 90 + r * 440;
            return (
              <g key={`${r}-${c}`}>
                <rect x={bx} y={by} width={280} height={360} rx={16} fill="#2a201b" />
                {[0, 1, 2, 3].map((h) => {
                  const hx = bx + 20 + (h % 2) * 130, hy = by + 20 + Math.floor(h / 2) * 170;
                  const luz = azar(r * 10 + c * 4 + h) > 0.35;
                  return (
                    <g key={h}>
                      <rect x={hx} y={hy} width={110} height={140} rx={8} fill="#3a2c25" stroke="#4a3830" strokeWidth={3} />
                      {luz ? <rect x={hx + 30} y={hy + 40} width={50} height={40} rx={4} fill="#ffb067" opacity={0.6 + 0.4 * Math.abs(Math.sin(f / 30 + h + r))} /> : null}
                      {luz ? <circle cx={hx + 55} cy={hy + 60} r={70} fill="rgba(255,176,103,.08)" /> : null}
                    </g>
                  );
                })}
                <circle cx={bx + 250} cy={by + 330} r={34} fill="#203a25" />
              </g>
            );
          }))}
          {/* calles */}
          {calles.map((cx) => <rect key={cx} x={cx - 40} y={0} width={80} height={1920} fill="#3a3330" />)}
          {[100 + 0, 560, 1000, 1440].map((cy) => <rect key={cy} x={0} y={cy - 40} width={1080} height={80} fill="#3a3330" />)}
          {calles.map((cx) => Array.from({ length: 20 }, (_, i) => <rect key={`${cx}-${i}`} x={cx - 3} y={i * 100} width={6} height={50} fill="#6b5f57" />))}
          {/* farolas */}
          {Array.from({ length: 10 }, (_, i) => <circle key={i} cx={calles[i % 3] + 50} cy={150 + i * 180} r={90} fill="rgba(255,190,120,.10)" />)}
          {/* ruta recorrida */}
          <polyline points={ruta.map((p) => p.join(',')).join(' ')} fill="none" stroke={NAR} strokeWidth={12} strokeDasharray={`${total * t} ${total * 2}`} strokeLinecap="round" strokeLinejoin="round" opacity={0.9} />
          {/* pin */}
          <g transform={`translate(${fin[0]} ${fin[1] - 20}) scale(${pinS})`}>
            <circle r={110 + Math.sin(f / 6) * 10} fill="rgba(255,138,61,.15)" />
            <path d="M 0 0 C -60 -70 -70 -150 0 -170 C 70 -150 60 -70 0 0 Z" fill={NAR} stroke="#fff" strokeWidth={8} />
            <text x={0} y={-95} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={80} fill="#fff">{pin === 'casa' ? '⌂' : pin === 'alerta' ? '!' : '?'}</text>
          </g>
          {/* carro con faros */}
          {carro ? (
            <g transform={`translate(${x} ${y}) rotate(${ang})`}>
              <path d="M 40 -26 L 330 -150 L 330 150 L 40 26 Z" fill="rgba(255,240,200,.16)" />
              <rect x={-55} y={-32} width={110} height={64} rx={18} fill="#2f3a4a" stroke="#0b0d10" strokeWidth={5} />
              <rect x={-20} y={-24} width={44} height={48} rx={8} fill="#1a2230" />
              <circle cx={48} cy={-20} r={7} fill="#fff6d8" /><circle cx={48} cy={20} r={7} fill="#fff6d8" />
              <rect x={-58} y={-26} width={8} height={14} fill="#ff3b3b" /><rect x={-58} y={12} width={8} height={14} fill="#ff3b3b" />
            </g>
          ) : null}
        </svg>
      </div>
      <Rotulo texto={rotulo} f={f} desde={duracionFrames * 0.4} />
      <CapaCine f={f} />
      <Marcador m={marcador} />
    </AbsoluteFill>
  );
};

/* ================= PERSONA DIBUJADA CON LUZ ================= */
type Expr = 'preocupada' | 'seria' | 'asustada' | 'decidida' | 'neutral' | 'feliz';
interface PersonaDef { piel?: string; pelo?: string; peinado?: 'largo' | 'corto' | 'chongo'; ropa?: string; edad?: 'adulta' | 'joven' }
interface PropsPersona { persona?: PersonaDef; expresion?: Expr; sostiene?: 'celular' | 'llaves' | 'oreja' | null; rotulo?: string; mirar?: number; lado?: number; marcador?: MarcadorCine; duracionFrames: number }
export const Persona2D = ({ p, expresion = 'neutral', sostiene, mirar = 0, f, uid = '' }: { uid?: string; p: PersonaDef; expresion?: Expr; sostiene?: 'celular' | 'llaves' | 'oreja' | null; mirar?: number; f: number }) => {
  const piel = p.piel ?? '#d9a07a', pelo = p.pelo ?? '#2a1a14', ropa = p.ropa ?? '#4a5a7a';
  const resp = Math.sin(f / 22) * 4;
  const parp = (f % 110) > 104 ? 0.12 : 1;
  const ojoX = mirar * 6 + Math.sin(f / 50) * 2;
  if (!['preocupada', 'seria', 'asustada', 'decidida', 'neutral', 'feliz'].includes(expresion)) expresion = 'neutral'; // una expresión desconocida no tumba el video
  const cejas = { preocupada: [-12, 10], seria: [6, -6], asustada: [-16, 16], decidida: [10, -10], neutral: [0, 0], feliz: [-4, 4] }[expresion];
  const boca = { preocupada: 'M -38 0 Q 0 -14 38 0', seria: 'M -36 0 L 36 0', asustada: 'M -26 -6 Q 0 -26 26 -6 Q 0 26 -26 -6 Z', decidida: 'M -38 -4 Q 0 6 38 -4', neutral: 'M -34 0 Q 0 8 34 0', feliz: 'M -40 -6 Q 0 34 40 -6 Z' }[expresion];
  const sombra = 'rgba(70,30,15,.35)';
  const largo = (p.peinado ?? 'largo') === 'largo';
  const meneo = Math.sin(f / 30) * 6;
  return (
    <svg width="1080" height="1500" viewBox="0 0 1080 1500" style={{ overflow: 'visible' }}>
      <defs>
        <radialGradient id={`cp-piel${uid}`} cx="40%" cy="35%" r="70%"><stop offset="0" stopColor={piel} /><stop offset="1" stopColor={piel} stopOpacity="1" /></radialGradient>
        <linearGradient id={`cp-luz${uid}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="rgba(255,170,100,.45)" /><stop offset=".5" stopColor="rgba(255,170,100,0)" /><stop offset="1" stopColor="rgba(0,0,0,.35)" /></linearGradient>
        <linearGradient id={`cp-ropa${uid}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={ropa} /><stop offset="1" stopColor="#111" /></linearGradient>
        <linearGradient id={`cp-pelo${uid}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={pelo} /><stop offset="1" stopColor="#000" /></linearGradient>
      </defs>
      <g transform={`translate(540 ${760 + resp * 0.5})`}>
        {/* pelo de atrás */}
        {largo ? <path d={`M -200 -330 Q -260 0 ${-230 + meneo} 360 L ${230 + meneo} 360 Q 260 0 200 -330 Z`} fill={`url(#cp-pelo${uid})`} /> : null}
        {/* torso */}
        <path d={`M -330 740 Q -330 330 -160 270 L 160 270 Q 330 330 330 740 Z`} fill={`url(#cp-ropa${uid})`} transform={`translate(0 ${resp})`} />
        <path d="M -70 270 Q 0 340 70 270" fill="none" stroke="rgba(0,0,0,.35)" strokeWidth={10} transform={`translate(0 ${resp})`} />
        {/* cuello */}
        <path d="M -62 120 L -66 280 Q 0 320 66 280 L 62 120 Z" fill={piel} />
        <path d="M -62 170 Q 0 230 62 170 L 62 120 L -62 120 Z" fill={sombra} />
        {/* cabeza (se mueve tantito: respira, voltea) */}
        <g transform={`rotate(${Math.sin(f / 37) * 2.2 + mirar * 3} 0 100) translate(${Math.sin(f / 53) * 5} 0)`}>
        <ellipse cx="0" cy="-60" rx="185" ry="230" fill={`url(#cp-piel${uid})`} />
        <ellipse cx="0" cy="-60" rx="185" ry="230" fill={`url(#cp-luz${uid})`} />
        <ellipse cx="-188" cy="-40" rx="26" ry="50" fill={piel} /><ellipse cx="188" cy="-40" rx="26" ry="50" fill={piel} />
        {/* ojos */}
        {[-72, 72].map((ox, i) => (
          <g key={i} transform={`translate(${ox} -70)`}>
            <ellipse rx="44" ry={26 * parp} fill="#fbf6f0" />
            {parp > 0.5 ? <><circle cx={ojoX} cy="2" r="21" fill="#4a2c1d" /><circle cx={ojoX} cy="2" r="10" fill="#0d0705" /><circle cx={ojoX + 7} cy="-6" r="6" fill="#fff" /></> : null}
            <path d={`M -48 ${-6 * parp} Q 0 ${-34 * parp} 48 ${-6 * parp}`} fill="none" stroke="#1a0f0a" strokeWidth={9} strokeLinecap="round" />
            <path d={`M -50 -62 Q 0 ${-82 + (i ? cejas[1] : cejas[0]) * 0.6} 50 ${-62 + (i ? cejas[1] : cejas[0])}`} transform={i ? 'scale(-1 1)' : undefined} fill="none" stroke={pelo} strokeWidth={15} strokeLinecap="round" />
          </g>
        ))}
        {/* nariz y boca */}
        <path d="M 6 -30 Q 22 30 -4 44" fill="none" stroke={sombra} strokeWidth={9} strokeLinecap="round" />
        <g transform="translate(0 92)"><path d={boca} fill={expresion === 'asustada' ? '#5a1f18' : 'none'} stroke="#7a3a2e" strokeWidth={10} strokeLinecap="round" /></g>
        <ellipse cx="-110" cy="30" rx="34" ry="18" fill="rgba(230,110,90,.18)" /><ellipse cx="110" cy="30" rx="34" ry="18" fill="rgba(230,110,90,.18)" />
        {/* pelo de enfrente */}
        <path d={largo ? `M -195 -110 Q -200 -320 0 -305 Q 200 -320 195 -110 Q 150 -250 20 -232 Q -90 -250 -150 -150 Q -170 -20 ${-200 + meneo * 0.5} 120 Z` : 'M -190 -90 Q -200 -320 0 -300 Q 200 -320 190 -90 Q 150 -240 0 -220 Q -150 -240 -190 -90 Z'} fill={`url(#cp-pelo${uid})`} />
        <path d="M -60 -290 Q 20 -300 110 -260" fill="none" stroke="rgba(255,200,150,.25)" strokeWidth={10} strokeLinecap="round" />
        </g>
        {/* mano con objeto */}
        {sostiene === 'oreja' ? (
          <g transform={`translate(200 ${-20 + resp * 0.3}) rotate(-12)`}>
            <rect x={-40} y={-120} width={80} height={170} rx={18} fill="#141010" stroke="#3a2c25" strokeWidth={6} />
            <ellipse cx={10} cy={70} rx={62} ry={74} fill={piel} />
            <ellipse cx={-6} cy={84} rx={50} ry={50} fill={sombra} />
            <path d="M 30 140 Q 80 320 120 520" stroke={ropa} strokeWidth={110} strokeLinecap="round" fill="none" />
          </g>
        ) : sostiene ? (
          <g transform={`translate(150 ${470 + resp})`}>
            {sostiene === 'celular' ? <><rect x={-60} y={-150} width={120} height={230} rx={22} fill="#141010" stroke="#3a2c25" strokeWidth={6} /><rect x={-48} y={-136} width={96} height={190} rx={14} fill={`rgba(255,138,61,${0.5 + 0.3 * Math.sin(f / 8)})`} /></>
              : <g><circle cx={0} cy={-120} r={30} fill="none" stroke="#c9b27a" strokeWidth={10} /><rect x={-10} y={-100} width={20} height={90} rx={6} fill="#c9b27a" transform={`rotate(${Math.sin(f / 10) * 8} 0 -120)`} /></g>}
            <ellipse cx={0} cy={20} rx={72} ry={62} fill={piel} />
            <ellipse cx={-14} cy={30} rx={60} ry={42} fill={sombra} />
          </g>
        ) : null}
      </g>
    </svg>
  );
};

const Cuarto = ({ f }: { f: number }) => (
  <AbsoluteFill style={{ background: 'linear-gradient(180deg,#2a1d18 0%,#1a120f 70%,#0f0a08 100%)' }}>
    {/* ventana con luz azul de la calle */}
    <div style={{ position: 'absolute', left: 90, top: 260, width: 300, height: 420, background: 'linear-gradient(180deg,#22304f,#101a30)', border: '14px solid #3a2a22', boxShadow: '0 0 120px rgba(80,120,200,.25)' }}>
      <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 12, marginLeft: -6, background: '#3a2a22' }} />
      <div style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: 12, marginTop: -6, background: '#3a2a22' }} />
    </div>
    {/* lámpara cálida */}
    <div style={{ position: 'absolute', right: 60, top: 300, width: 500, height: 500, borderRadius: '50%', background: `radial-gradient(circle, rgba(255,150,80,${0.28 + 0.04 * Math.sin(f / 20)}), transparent 70%)` }} />
    <div style={{ position: 'absolute', right: 230, top: 470, width: 140, height: 110, background: '#e8a060', clipPath: 'polygon(20% 0,80% 0,100% 100%,0 100%)', boxShadow: '0 0 60px #ffb067' }} />
  </AbsoluteFill>
);

export const PersonaCine = ({ persona = {}, expresion = 'preocupada', sostiene = null, rotulo, mirar = 0, lado = 0, marcador, duracionFrames }: PropsPersona) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entra = spring({ frame: f, fps, config: { damping: 18 } });
  const cam = interpolate(f, [0, duracionFrames], [1, 1.08]);
  return (
    <AbsoluteFill>
      <Cuarto f={f} />
      <div style={{ position: 'absolute', left: lado * 200, top: 120, width: 1080, height: 1500, transform: `scale(${cam * 1.12}) translateY(${(1 - entra) * 60}px)`, transformOrigin: '50% 30%', opacity: entra }}>
        <Persona2D p={persona} expresion={expresion} sostiene={sostiene} mirar={mirar} f={f} />
      </div>
      <Rotulo texto={rotulo} f={f} desde={duracionFrames * 0.35} />
      <CapaCine f={f} />
      <Marcador m={marcador} />
    </AbsoluteFill>
  );
};

/* ================= ELECCIÓN A / B ================= */
interface Opcion { texto: string; icono?: string; iconoSvg?: string }
export const EleccionAB = ({ persona = {}, a, b, parte, marcador, duracionFrames }: { persona?: PersonaDef; a: Opcion; b: Opcion; parte?: string; marcador?: MarcadorCine; duracionFrames: number }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const T = useT();
  const sa = spring({ frame: f - 8, fps, config: { damping: 10 } });
  const sb = spring({ frame: f - 20, fps, config: { damping: 10 } });
  const sp = spring({ frame: f - duracionFrames * 0.45, fps, config: { damping: 12 } });
  const Circulo = ({ o, letra, x, s }: { o: Opcion; letra: string; x: number; s: number }) => (
    <div style={{ position: 'absolute', left: x - 170, top: 930, width: 340, textAlign: 'center', transform: `scale(${s}) translateY(${Math.sin(f / 15 + x) * 8}px)` }}>
      <div style={{ width: 230, height: 230, margin: '0 auto', borderRadius: '50%', border: `10px solid ${NAR}`, background: 'rgba(20,12,9,.85)', display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: SANS, fontWeight: 900, fontSize: 140, color: NAR2, boxShadow: `0 0 60px rgba(255,138,61,.5)` }}>{letra}</div>
      <div style={{ marginTop: 18, display: 'inline-flex', alignItems: 'center', gap: 10, padding: '12px 20px', borderRadius: 16, background: 'rgba(20,12,9,.9)', border: `4px solid ${NAR}`,
        fontFamily: SANS, fontWeight: 900, fontSize: 38, color: '#fff', textTransform: 'uppercase', lineHeight: 1.05 }}>
        {o.iconoSvg ? <Icono svg={o.iconoSvg} tamano={60} /> : null}{o.texto}
      </div>
    </div>
  );
  return (
    <AbsoluteFill>
      <Cuarto f={f} />
      <div style={{ position: 'absolute', left: 0, top: 160, width: 1080, height: 1500, transform: `scale(${interpolate(f, [0, duracionFrames], [1.1, 1.15])})`, transformOrigin: '50% 30%' }}>
        <Persona2D p={persona} expresion="decidida" sostiene="llaves" f={f} />
      </div>
      <Circulo o={a} letra="A" x={210} s={sa} />
      <Circulo o={b} letra="B" x={870} s={sb} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 130, display: 'flex', justifyContent: 'center', transform: `scale(${sp})` }}>
        <div style={{ padding: '18px 36px', borderRadius: 18, border: `5px solid ${NAR}`, background: 'rgba(30,18,12,.92)', fontFamily: SANS, fontWeight: 900, fontSize: 52, color: NAR2, textTransform: 'uppercase' }}>{parte ?? T.parte2 ?? 'Parte 2'}</div>
      </div>
      <CapaCine f={f} />
      <Marcador m={marcador} />
    </AbsoluteFill>
  );
};

/* ================= PANTALLA DIVIDIDA (dos caminos al mismo tiempo) ================= */
interface Lado { titulo: string; persona?: PersonaDef; expresion?: Expr; sostiene?: 'celular' | 'llaves' | 'oreja' | null; dato?: string; color?: string }
export const PantallaDividida = ({ arriba, abajo, marcador, duracionFrames }: { arriba: Lado; abajo: Lado; marcador?: MarcadorCine; duracionFrames: number }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const Mitad = ({ l, y, retraso }: { l: Lado; y: number; retraso: number }) => {
    const s = spring({ frame: f - retraso, fps, config: { damping: 16 } });
    const sd = spring({ frame: f - retraso - duracionFrames * 0.3, fps, config: { damping: 11 } });
    const c = l.color ?? NAR;
    return (
      <div style={{ position: 'absolute', left: 0, top: y, width: 1080, height: 950, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, transform: `scale(1) translateY(${-180}px)` }}><Cuarto f={f + retraso * 7} /></div>
        <div style={{ position: 'absolute', left: 0, top: -330, width: 1080, height: 1500, transform: `scale(${0.9 + 0.03 * interpolate(f, [0, duracionFrames], [0, 1])}) translateX(${(1 - s) * (y ? 300 : -300)}px)`, transformOrigin: '50% 15%', opacity: s }}>
          <Persona2D uid={y ? 'b' : 'a'} p={l.persona ?? {}} expresion={l.expresion ?? 'neutral'} sostiene={l.sostiene ?? null} f={f + retraso} />
        </div>
        <div style={{ position: 'absolute', left: 40, top: 40, padding: '14px 26px', borderRadius: 16, background: 'rgba(20,12,9,.92)', border: `5px solid ${c}`,
          fontFamily: SANS, fontWeight: 900, fontSize: 46, color: '#fff', textTransform: 'uppercase', transform: `scale(${s})`, transformOrigin: 'left center' }}>{l.titulo}</div>
        {l.dato ? (
          <div style={{ position: 'absolute', right: 40, top: 40, maxWidth: 520, padding: '16px 24px', borderRadius: 18, background: c, color: TINTA,
            fontFamily: SANS, fontWeight: 900, fontSize: 44, lineHeight: 1.05, textAlign: 'right', transform: `scale(${sd}) rotate(-2deg)`, transformOrigin: 'right center' }}>{l.dato}</div>
        ) : null}
      </div>
    );
  };
  return (
    <AbsoluteFill style={{ background: '#0f0a08' }}>
      <Mitad l={arriba} y={0} retraso={0} />
      <Mitad l={abajo} y={970} retraso={10} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 950, height: 20, background: NAR, boxShadow: `0 0 40px ${NAR}` }} />
      <div style={{ position: 'absolute', left: 540 - 70, top: 890, width: 140, height: 140, borderRadius: '50%', background: TINTA, border: `8px solid ${NAR}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: SANS, fontWeight: 900, fontSize: 56, color: NAR2 }}>VS</div>
      <CapaCine f={f} />
      <Marcador m={marcador} />
    </AbsoluteFill>
  );
};
