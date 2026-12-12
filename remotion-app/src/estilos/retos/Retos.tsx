/* RETOS: videos de juego que obligan a interactuar (sin personajes complicados).
 * - PreguntaRapida: "responde MAL" / trivia con tiempo. Tablero fijo arriba (nivel, 03/12, categoría), la pregunta en una tarjeta,
 *   bomba con segundos que bajan y "¡BOOM!" si se acaba. Mascota propia: un foco con cinta en la boca.
 * - CartelNivel: entre rondas, "NIVEL 2 · 2 SEGUNDOS" con fondo de rayos.
 * - SigueElVaso: vasos que se revuelven (con semilla, siempre igual), contador de cambios y la bolita al final.
 * - MedidorRanking: comparación con un medidor de aguja y una barra que se llena para cada participante; al final el ranking.
 * Todo sale de useCurrentFrame/spring/interpolate.
 */
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig, Easing } from 'remotion';
import { REDONDA, SANS } from '../../fuentes';
import { Icono } from '../../recursos/Icono';
import { useT } from '../../idioma';

const COLORES: Record<string, [string, string]> = {
  turquesa: ['#1fc8b8', '#0f8f84'], naranja: ['#ffa62b', '#e8590c'], rosa: ['#ff4f7b', '#c2185b'], morado: ['#7c5cff', '#4527a0'], verde: ['#3ddc84', '#1b8a4c'],
};
const azar = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const Rayos = ({ c, f }: { c: [string, string]; f: number }) => (
  <AbsoluteFill style={{ background: c[0] }}>
    <svg width="1080" height="1920" style={{ position: 'absolute', inset: 0 }}>
      <g transform={`rotate(${f * 0.3} 540 900)`}>
        {Array.from({ length: 18 }, (_, i) => (
          <path key={i} d={`M 540 900 L ${540 + Math.cos((i / 18) * Math.PI * 2) * 2200} ${900 + Math.sin((i / 18) * Math.PI * 2) * 2200} L ${540 + Math.cos(((i + 0.5) / 18) * Math.PI * 2) * 2200} ${900 + Math.sin(((i + 0.5) / 18) * Math.PI * 2) * 2200} Z`} fill={c[1]} opacity={0.22} />
        ))}
      </g>
    </svg>
  </AbsoluteFill>
);

/** Mascota: un foco con cara y cinta en la boca (no puede "decir" la respuesta). */
export const Foco = ({ f, x = 540, y = 1250, escala = 1, susto = 0 }: { f: number; x?: number; y?: number; escala?: number; susto?: number }) => {
  const bote = Math.sin(f / 8) * 8;
  const parp = f % 90 > 85 ? 0.15 : 1;
  return (
    <svg width="400" height="520" viewBox="-200 -260 400 520" style={{ position: 'absolute', left: x - 200 * escala, top: y - 260 * escala + bote, width: 400 * escala, height: 520 * escala, overflow: 'visible' }}>
      <circle r={190} fill="#fff7c2" opacity={0.35 + 0.15 * Math.sin(f / 10)} />
      <path d="M -150 -20 A 150 150 0 1 1 150 -20 C 150 60 90 100 80 150 L -80 150 C -90 100 -150 60 -150 -20 Z" fill="#fff066" stroke="#1d1d1d" strokeWidth={10} />
      <rect x={-80} y={150} width={160} height={30} rx={8} fill="#b8b8b8" stroke="#1d1d1d" strokeWidth={8} />
      <rect x={-70} y={180} width={140} height={28} rx={8} fill="#9a9a9a" stroke="#1d1d1d" strokeWidth={8} />
      <path d="M -40 208 L 40 208 L 20 240 L -20 240 Z" fill="#555" stroke="#1d1d1d" strokeWidth={8} />
      {[-55, 55].map((ox) => (
        <g key={ox} transform={`translate(${ox} -30)`}>
          <ellipse rx={36} ry={44 * parp} fill="#fff" stroke="#1d1d1d" strokeWidth={8} />
          {parp > 0.5 ? <circle cx={susto ? 0 : Math.sin(f / 20) * 8} cy={4} r={susto ? 10 : 16} fill="#1d1d1d" /> : null}
        </g>
      ))}
      {/* cinta en la boca */}
      <g transform="translate(0 60) rotate(-6)">
        <rect x={-75} y={-22} width={150} height={44} fill="#d9c7a3" stroke="#1d1d1d" strokeWidth={7} />
        <line x1={-55} y1={-22} x2={-55} y2={22} stroke="#bfae8a" strokeWidth={4} />
        <line x1={55} y1={-22} x2={55} y2={22} stroke="#bfae8a" strokeWidth={4} />
      </g>
    </svg>
  );
};

const Bomba = ({ segs, f, total, x = 540, y = 820 }: { segs: number; f: number; total: number; x?: number; y?: number }) => {
  const r = 150;
  const frac = Math.max(0, Math.min(1, segs / total));
  const late = segs < 1 ? 1 + 0.08 * Math.sin(f * 1.2) : 1;
  const chispa = (f % 6) / 6;
  return (
    <div style={{ position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, transform: `scale(${late})` }}>
      <svg width={r * 2} height={r * 2 + 60} viewBox={`0 -60 ${r * 2} ${r * 2 + 60}`} style={{ overflow: 'visible', position: 'absolute', top: -60 }}>
        <path d={`M ${r + 60} 10 Q ${r + 110} -40 ${r + 70} -70`} stroke="#8a6a3a" strokeWidth={12} fill="none" />
        <circle cx={r + 70} cy={-70} r={14 + chispa * 10} fill="#ffcf33" opacity={1 - chispa * 0.5} />
        <circle cx={r} cy={r} r={r} fill="#1d1d1d" />
        <circle cx={r} cy={r} r={r - 16} fill="none" stroke="#ff4f4f" strokeWidth={16} strokeDasharray={2 * Math.PI * (r - 16)} strokeDashoffset={2 * Math.PI * (r - 16) * (1 - frac)} transform={`rotate(-90 ${r} ${r})`} />
        <circle cx={r - 50} cy={r - 55} r={22} fill="#fff" opacity={0.25} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: REDONDA, fontWeight: 700, fontSize: 110, color: '#fff' }}>{segs.toFixed(1).replace('.', ',')}</div>
    </div>
  );
};

interface PropsPregunta {
  pregunta: string; categoria?: string; instruccion?: string; nivel?: number; numero?: number; total?: number; segundos?: number;
  color?: keyof typeof COLORES; boom?: boolean; respuesta?: string; tachada?: string; cola?: number; duracionFrames: number;
}
export const PreguntaRapida = ({ pregunta, categoria, instruccion, nivel = 1, numero = 1, total = 12, segundos = 3, color = 'turquesa', boom = false, respuesta, tachada, cola = 1.1, duracionFrames }: PropsPregunta) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const T = useT();
  const c = COLORES[color] ?? COLORES.turquesa;
  const entra = spring({ frame: f, fps, config: { damping: 12 } });
  // La bomba corre AL FINAL de la escena: primero se lee la pregunta con calma, luego el tiempo, luego se revela.
  const fin = Math.max(6 + segundos * fps, duracionFrames - Math.round(cola * fps));
  const inicio = fin - segundos * fps;
  const segs = Math.max(0, segundos - Math.max(0, f - inicio) / fps);
  const exploto = boom && f >= fin;
  const sBoom = spring({ frame: f - fin, fps, config: { damping: 8 } });
  const sResp = spring({ frame: f - fin, fps, config: { damping: 12 } });
  return (
    <AbsoluteFill>
      <Rayos c={c} f={f} />
      {/* tablero fijo */}
      <div style={{ position: 'absolute', top: 120, left: 60, right: 60, display: 'flex', justifyContent: 'space-between' }}>
        <div style={{ background: '#1d1d1d', color: c[0], fontFamily: REDONDA, fontWeight: 700, fontSize: 40, padding: '10px 26px', borderRadius: 20 }}>{T.nivel ?? 'NIVEL'} {nivel}</div>
        <div style={{ background: '#fff', color: '#1d1d1d', fontFamily: REDONDA, fontWeight: 700, fontSize: 40, padding: '10px 26px', borderRadius: 20, border: '5px solid #1d1d1d' }}>{String(numero).padStart(2, '0')} / {String(total).padStart(2, '0')}</div>
      </div>
      {/* puntitos de avance */}
      <div style={{ position: 'absolute', top: 210, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 12 }}>
        {Array.from({ length: total }, (_, i) => <div key={i} style={{ width: 22, height: 22, borderRadius: '50%', background: i < numero - 1 ? '#1d1d1d' : i === numero - 1 ? '#fff' : 'rgba(255,255,255,.35)', border: '4px solid #1d1d1d' }} />)}
      </div>
      {/* tarjeta */}
      <div style={{ position: 'absolute', top: 300, left: 70, right: 70, transform: `scale(${0.6 + entra * 0.4}) rotate(${(1 - entra) * -8}deg)`, opacity: entra }}>
        {categoria ? <div style={{ position: 'absolute', top: -34, left: '50%', transform: 'translateX(-50%)', background: '#ff4f7b', color: '#fff', fontFamily: REDONDA, fontWeight: 700, fontSize: 36, padding: '8px 28px', borderRadius: 999, border: '5px solid #1d1d1d', zIndex: 2, textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{categoria}</div> : null}
        <div style={{ background: '#fff', borderRadius: 40, border: '8px solid #1d1d1d', boxShadow: '0 16px 0 #1d1d1d', padding: '64px 40px 52px', textAlign: 'center', fontFamily: REDONDA, fontWeight: 700, fontSize: 74, lineHeight: 1.08, color: '#1d1d1d' }}>{pregunta}</div>
      </div>
      {exploto ? (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 640, textAlign: 'center', transform: `scale(${sBoom}) rotate(-6deg)`, fontFamily: REDONDA, fontWeight: 700, fontSize: 200, color: '#ff3b3b', WebkitTextStroke: '10px #1d1d1d' }}>{T.boom ?? '¡BOOM!'}</div>
      ) : (
        <Bomba segs={segs} f={f} total={segundos} />
      )}
      {tachada && f >= fin ? (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 900, textAlign: 'center', transform: `scale(${sResp})` }}>
          <span style={{ display: 'inline-block', background: '#fff', border: '7px solid #1d1d1d', borderRadius: 30, fontFamily: REDONDA, fontWeight: 700, fontSize: 64, color: '#ff3b3b', padding: '10px 40px', textDecoration: 'line-through', textDecorationThickness: 8 }}>✗ {tachada}</span>
        </div>
      ) : null}
      {respuesta && !exploto && f >= fin ? (
        <div style={{ position: 'absolute', left: 120, right: 120, top: 1020, textAlign: 'center', transform: `scale(${sResp})`, background: '#3ddc84', border: '7px solid #1d1d1d', borderRadius: 30, fontFamily: REDONDA, fontWeight: 700, fontSize: 64, color: '#1d1d1d', padding: '14px 10px' }}>{respuesta}</div>
      ) : null}
      {instruccion ? <div style={{ position: 'absolute', left: 0, right: 0, top: 1060 + (respuesta ? 120 : 0), textAlign: 'center', fontFamily: REDONDA, fontWeight: 700, fontSize: 50, color: '#fff', WebkitTextStroke: '3px #1d1d1d', textTransform: 'uppercase' }}>{instruccion}</div> : null}
      <Foco f={f} x={540} y={1420} escala={0.8} susto={exploto ? 1 : 0} />
    </AbsoluteFill>
  );
};

export const CartelNivel = ({ nivel = 1, segundos, titulo, reglas = [], color = 'naranja', duracionFrames }: { nivel?: number; segundos?: number; titulo?: string; reglas?: { texto: string; bien?: boolean }[]; color?: keyof typeof COLORES; duracionFrames: number }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const T = useT();
  const c = COLORES[color] ?? COLORES.naranja;
  const s = spring({ frame: f, fps, config: { damping: 9 } });
  return (
    <AbsoluteFill>
      <Rayos c={c} f={f} />
      <div style={{ position: 'absolute', top: 330, left: 0, right: 0, textAlign: 'center', transform: `scale(${s})` }}>
        <div style={{ fontFamily: REDONDA, fontWeight: 700, fontSize: titulo ? 150 : 210, color: '#fff', WebkitTextStroke: '12px #1d1d1d', lineHeight: 1, textTransform: 'uppercase' }}>{titulo ?? `${T.nivel ?? 'NIVEL'} ${nivel}`}</div>
        {segundos ? <div style={{ display: 'inline-block', marginTop: 30, background: '#1d1d1d', color: c[0], fontFamily: REDONDA, fontWeight: 700, fontSize: 60, padding: '12px 36px', borderRadius: 20 }}>{String(segundos).replace('.', ',')} {T.segundos ?? 'SEGUNDOS'}</div> : null}
      </div>
      <div style={{ position: 'absolute', top: 760, left: 90, right: 90, display: 'flex', flexDirection: 'column', gap: 26 }}>
        {reglas.map((r, i) => {
          const sr = spring({ frame: f - 10 - i * 12, fps, config: { damping: 12 } });
          return (
            <div key={i} style={{ background: '#fff', border: '6px solid #1d1d1d', borderRadius: 24, padding: '20px 28px', display: 'flex', gap: 20, alignItems: 'center', fontFamily: REDONDA, fontWeight: 700, fontSize: 44, color: '#1d1d1d', transform: `translateX(${(1 - sr) * -1100}px)` }}>
              <div style={{ width: 60, height: 60, borderRadius: '50%', background: r.bien ? '#3ddc84' : '#ff4f4f', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40, flex: 'none' }}>{r.bien ? '+' : '!'}</div>{r.texto}
            </div>
          );
        })}
      </div>
      <Foco f={f} x={540} y={1440} escala={0.75} />
    </AbsoluteFill>
  );
};

/* ================= SIGUE EL VASO ================= */
export const SigueElVaso = ({ vasos = 3, cambios = 8, semilla = 7, titulo, revelar = true, pausa = 0, duracionFrames }: { vasos?: number; cambios?: number; semilla?: number; titulo?: string; revelar?: boolean; pausa?: number; duracionFrames: number }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const T = useT();
  const n = Math.max(2, Math.min(6, vasos));
  // posiciones: orden[i] = en qué lugar está el vaso i
  const pasos: [number, number][] = [];
  for (let k = 0; k < cambios; k++) { const a = Math.floor(azar(semilla * 31 + k) * n); let b = Math.floor(azar(semilla * 17 + k + 99) * (n - 1)); if (b >= a) b++; pasos.push([a, b]); }
  const inicioMezcla = Math.round(fps * 1.6), finMezcla = Math.max(inicioMezcla + cambios * 6, duracionFrames - Math.round(fps * (2.2 + pausa)));
  const finPausa = finMezcla + Math.round(fps * pausa); // pausa: los vasos quietos con número para que la gente elija
  const durPaso = (finMezcla - inicioMezcla) / cambios;
  const k = Math.max(0, Math.min(cambios, Math.floor((f - inicioMezcla) / durPaso)));
  const t = f < inicioMezcla ? 0 : f >= finMezcla ? 1 : ((f - inicioMezcla) % durPaso) / durPaso;
  const lugar = Array.from({ length: n }, (_, i) => i);
  for (let j = 0; j < k && j < cambios; j++) { const [a, b] = pasos[j]; const va = lugar.indexOf(a), vb = lugar.indexOf(b); lugar[va] = b; lugar[vb] = a; }
  const ancho = 1080 / (n + 0.5);
  const xDe = (p: number) => 540 + (p - (n - 1) / 2) * ancho;
  const pelota = 0; // la bolita va en el vaso 0
  const levantaIni = spring({ frame: f - 4, fps, config: { damping: 14 } }) * (1 - spring({ frame: f - inicioMezcla + 14, fps, config: { damping: 14 } }));
  const levantaFin = revelar ? spring({ frame: f - finPausa - 10, fps, config: { damping: 12 } }) : 0;
  const lento = k < cambios && f >= inicioMezcla && cambios - k <= 2;
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 40%, #1f4d36 0%, #0f2a1d 70%, #08170f 100%)' }}>
      <div style={{ position: 'absolute', top: 140, left: 0, right: 0, textAlign: 'center', fontFamily: SANS, fontWeight: 900, fontSize: 84, color: '#f3d98b', textShadow: '0 4px 0 #6b4f12' }}>{titulo ?? (T.sigueElVaso ?? 'Sigue la bolita')}</div>
      <div style={{ position: 'absolute', top: 250, left: 0, right: 0, textAlign: 'center', fontFamily: SANS, fontWeight: 700, fontSize: 40, color: '#cfe8d6' }}>{n} {T.vasos ?? 'vasos'} · {cambios} {T.cambios ?? 'cambios'}</div>
      {/* mesa */}
      <div style={{ position: 'absolute', left: 40, right: 40, top: 1040, height: 26, borderRadius: 13, background: '#0a1f14' }} />
      {Array.from({ length: n }, (_, i) => {
        // si este vaso se mueve en el cambio actual, interpola su x (arco arriba/abajo)
        let x = xDe(lugar[i]); let y = 900;
        if (k < cambios && f >= inicioMezcla && f < finMezcla) {
          const [a, b] = pasos[k];
          if (lugar[i] === a || lugar[i] === b) {
            const destino = lugar[i] === a ? b : a;
            const e = Easing.inOut(Easing.cubic)(t);
            x = xDe(lugar[i]) + (xDe(destino) - xDe(lugar[i])) * e;
            y = 900 + Math.sin(e * Math.PI) * (lugar[i] === a ? -170 : 120);
          }
        }
        const sube = i === pelota ? (levantaIni + levantaFin) * 220 : levantaFin * 0;
        const w = Math.min(300, ancho * 0.85) * (1 + (y - 900) / 1500);
        const numero = f >= finMezcla ? spring({ frame: f - finMezcla, fps, config: { damping: 12 } }) : 0;
        return (
          <div key={i} style={{ position: 'relative', zIndex: Math.round(y) }}>
            {numero > 0.02 ? <div style={{ position: 'absolute', left: x - 50, top: 1075, width: 100, height: 100, borderRadius: '50%', background: '#f3d98b', border: '7px solid #3a2408', transform: `scale(${numero})`,
              fontFamily: SANS, fontWeight: 900, fontSize: 64, color: '#3a2408', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{lugar[i] + 1}</div> : null}
            {i === pelota && (levantaIni > 0.05 || levantaFin > 0.05) ? <div style={{ position: 'absolute', left: x - 40, top: 1040 - 80 + (y - 900) * 0, width: 80, height: 80, borderRadius: '50%', background: 'radial-gradient(circle at 35% 35%, #fff3b0, #f2b705 60%, #a77800)', boxShadow: '0 0 40px #f2b705' }} /> : null}
            <svg width={w} height={w * 1.15} viewBox="0 0 200 230" style={{ position: 'absolute', left: x - w / 2, top: y + 140 - w * 1.15 - sube }}>
              {/* vaso boca abajo: angosto arriba, ancho abajo, con el borde abajo */}
              <path d="M 55 15 L 145 15 L 172 215 L 28 215 Z" fill="#c8892d" stroke="#3a2408" strokeWidth={8} />
              <path d="M 32 185 L 168 185 L 172 215 L 28 215 Z" fill="#e3a94a" stroke="#3a2408" strokeWidth={6} />
              <path d="M 70 40 L 58 165" stroke="#f3c776" strokeWidth={10} strokeLinecap="round" opacity={0.6} />
            </svg>
          </div>
        );
      })}
      <div style={{ position: 'absolute', top: 1180, left: 0, right: 0, textAlign: 'center', fontFamily: SANS, fontWeight: 900, fontSize: 64, color: '#fff' }}>
        {f < inicioMezcla ? (T.noLePierdas ?? 'No le pierdas la vista') : f < finMezcla ? `${T.cambio ?? 'Cambio'} ${String(Math.min(cambios, k + 1)).padStart(2, '0')} / ${cambios}` : ''}
      </div>
      {f >= finMezcla ? <div style={{ position: 'absolute', top: 1220, left: 0, right: 0, textAlign: 'center', fontFamily: SANS, fontWeight: 900, fontSize: 72, color: '#fff' }}>{T.dondeEsta ?? '¿Dónde quedó?'}</div> : null}
      {lento ? <div style={{ position: 'absolute', top: 1270, left: 0, right: 0, textAlign: 'center', fontFamily: SANS, fontWeight: 700, fontSize: 40, color: '#f3d98b' }}>{T.finalLento ?? 'final lento…'}</div> : null}
    </AbsoluteFill>
  );
};

/* ================= MEDIDOR Y RANKING ================= */
interface Participante { nombre: string; valor: number; icono?: string; iconoSvg?: string; nota?: string }
export const MedidorRanking = ({ titulo, unidad = 'kg', items = [], maximo, ranking = true, mostrar, soloRanking = false, duracionFrames }: { titulo: string; unidad?: string; items: Participante[]; maximo?: number; ranking?: boolean; mostrar?: number; soloRanking?: boolean; duracionFrames: number }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const max = maximo ?? Math.max(...items.map((i) => i.valor)) * 1.1;
  // modos: todo en una escena; o una escena por participante (mostrar = índice) y una escena final (soloRanking)
  const unoPorEscena = typeof mostrar === 'number';
  const finRanking = ranking && !unoPorEscena ? Math.round(fps * 2.6) : 0;
  const porItem = unoPorEscena ? duracionFrames : Math.max(fps, (duracionFrames - finRanking) / Math.max(1, items.length));
  const idx = unoPorEscena ? Math.min(items.length - 1, mostrar as number) : Math.min(items.length - 1, Math.floor(f / porItem));
  const fl = unoPorEscena ? f : f - idx * porItem;
  const enRanking = soloRanking || (ranking && !unoPorEscena && f >= items.length * porItem);
  const it = items[idx];
  const sube = interpolate(fl, [porItem * 0.2, porItem * 0.75], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const tiemblo = sube > 0.98 ? Math.sin(f * 2) * 2 : 0;
  const valor = (it?.valor ?? 0) * sube;
  const ang = -120 + 240 * Math.min(1, valor / max);
  const entra = spring({ frame: fl, fps, config: { damping: 12 } });
  const record = items.slice(0, idx + 1).reduce((m, x) => Math.max(m, x.valor), 0);
  const fmt = (v: number) => Math.round(v).toLocaleString('es-MX');
  if (enRanking) {
    const orden = [...items].sort((a, b) => b.valor - a.valor);
    return (
      <AbsoluteFill style={{ background: 'linear-gradient(180deg,#2b1036,#4a1650)' }}>
        <div style={{ position: 'absolute', top: 160, left: 0, right: 0, textAlign: 'center', fontFamily: SANS, fontWeight: 900, fontSize: 80, color: '#ffd23f', textTransform: 'uppercase' }}>{titulo}</div>
        <div style={{ position: 'absolute', top: 330, left: 70, right: 70, display: 'flex', flexDirection: 'column', gap: Math.max(22, 110 - items.length * 10) }}>
          {orden.map((p, i) => {
            const s = spring({ frame: (soloRanking ? f : f - items.length * porItem) - i * 5, fps, config: { damping: 14 } });
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 18, transform: `translateX(${(1 - s) * 1000}px)` }}>
                <div style={{ width: 70, fontFamily: SANS, fontWeight: 900, fontSize: 50, color: i === 0 ? '#ffd23f' : '#fff' }}>#{i + 1}</div>
                {p.iconoSvg ? <Icono svg={p.iconoSvg} tamano={80} /> : null}
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 36, color: '#fff', textTransform: 'uppercase' }}>{p.nombre}</div>
                  <div style={{ height: 30, borderRadius: 8, background: 'rgba(255,255,255,.12)', marginTop: 6 }}><div style={{ height: '100%', width: `${(p.valor / orden[0].valor) * 100 * s}%`, borderRadius: 8, background: i === 0 ? '#ffd23f' : '#ff8a3d' }} /></div>
                </div>
                <div style={{ width: 230, textAlign: 'right', fontFamily: SANS, fontWeight: 900, fontSize: 40, color: '#fff' }}>{fmt(p.valor)} {unidad}</div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ background: 'linear-gradient(180deg,#2b1036,#4a1650)' }}>
      {/* tablero de arriba: participantes */}
      <div style={{ position: 'absolute', top: 110, left: 30, right: 30, display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
        {items.map((p, i) => <div key={i} style={{ padding: '8px 16px', borderRadius: 12, fontFamily: SANS, fontWeight: 800, fontSize: 26, background: i === idx ? '#ffd23f' : i < idx ? 'rgba(255,255,255,.25)' : 'rgba(255,255,255,.08)', color: i === idx ? '#2b1036' : '#fff', textTransform: 'uppercase' }}>{p.nombre}</div>)}
      </div>
      <div style={{ position: 'absolute', top: 250, left: 60, right: 60, display: 'flex', justifyContent: 'space-between', fontFamily: SANS, fontWeight: 900, color: '#fff' }}>
        <div style={{ fontSize: 34, opacity: 0.8 }}>{titulo}</div>
        <div style={{ fontSize: 34, color: '#ffd23f' }}>RÉCORD {fmt(record)} {unidad}</div>
      </div>
      {/* participante */}
      <div style={{ position: 'absolute', top: 330, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${0.5 + entra * 0.5}) translateX(${tiemblo}px)` }}>
        {it?.iconoSvg ? <Icono svg={it.iconoSvg} tamano={420} /> : null}
        <div style={{ marginTop: 10, fontFamily: SANS, fontWeight: 900, fontSize: 80, color: '#fff', textTransform: 'uppercase', textShadow: '0 6px 0 #1d0a24' }}>{it?.nombre}</div>
        {it?.nota && sube > 0.98 ? <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 70, color: '#ffd23f', transform: 'rotate(-5deg)', textTransform: 'uppercase' }}>{it.nota}</div> : null}
      </div>
      {/* medidor */}
      <svg width="600" height="380" viewBox="-300 -300 600 380" style={{ position: 'absolute', left: 240, top: 1010 }}>
        <path d="M -250 0 A 250 250 0 1 1 250 0" fill="none" stroke="#1d0a24" strokeWidth={60} />
        <path d="M -250 0 A 250 250 0 1 1 250 0" fill="none" stroke="url(#gm)" strokeWidth={44} />
        <defs><linearGradient id="gm"><stop offset="0" stopColor="#3ddc84" /><stop offset=".6" stopColor="#ffd23f" /><stop offset="1" stopColor="#ff3b3b" /></linearGradient></defs>
        <line x1={0} y1={0} x2={Math.sin((ang * Math.PI) / 180) * 210} y2={-Math.cos((ang * Math.PI) / 180) * 210} stroke="#fff" strokeWidth={14} strokeLinecap="round" />
        <circle r={30} fill="#fff" />
      </svg>
      <div style={{ position: 'absolute', top: 1330, left: 0, right: 0, textAlign: 'center', fontFamily: SANS, fontWeight: 900, fontSize: 130, color: '#fff' }}>{fmt(valor)}<span style={{ fontSize: 50, color: '#ffd23f' }}> {unidad}</span></div>
    </AbsoluteFill>
  );
};

/* ================= VASOS DESDE ARRIBA (de 3 a 50 vasos, niveles) =================
 * Vista cenital de una mesa: cada vaso es un círculo. Uno tapa la bolita dorada.
 * En cada paso se cambian de lugar varios pares de vasos VECINOS a la vez (el de la bolita casi siempre).
 * Al final: pausa con número en cada vaso para que la gente elija, y se levanta el bueno. */
export const VasosArriba = ({ vasos = 12, columnas, pasos = 12, pares = 2, alcance = 1, semilla = 3, nivel, pausa = 3.5, revelar = true, titulo, duracionFrames }: {
  vasos?: number; columnas?: number; pasos?: number; pares?: number; alcance?: number; semilla?: number; nivel?: number; pausa?: number; revelar?: boolean; titulo?: string; duracionFrames: number }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const T = useT();
  const n = Math.max(2, Math.min(60, vasos));
  const cols = columnas ?? (n <= 4 ? n : Math.max(3, Math.round(Math.sqrt(n * 960 / 1120))));
  const filas = Math.ceil(n / cols);
  // área de la mesa
  const areaY0 = 360, areaY1 = 1480, areaX0 = 60, areaX1 = 1020;
  const celda = Math.min((areaX1 - areaX0) / cols, (areaY1 - areaY0) / filas);
  const diam = celda * 0.8;
  const ox = 540 - (cols * celda) / 2 + celda / 2, oy = (areaY0 + areaY1) / 2 - (filas * celda) / 2 + celda / 2;
  const resto = n % cols;
  const pos = (s: number) => ({ x: ox + (s % cols) * celda + (resto && Math.floor(s / cols) === filas - 1 ? ((cols - resto) * celda) / 2 : 0), y: oy + Math.floor(s / cols) * celda }); // la última fila incompleta va centrada
  const vecino = (a: number, b: number) => { const dc = Math.abs((a % cols) - (b % cols)), dr = Math.abs(Math.floor(a / cols) - Math.floor(b / cols)); return a !== b && b < n && dc <= alcance && dr <= alcance; };
  const pelota = Math.floor(n / 2);
  // plan de cambios: lista de pares de LUGARES por paso (determinista)
  const plan: [number, number][][] = [];
  {
    const lugar = Array.from({ length: n }, (_, i) => i); // lugar[vaso] = lugar
    let r = semilla * 1000;
    const rnd = () => azar(r++);
    for (let k = 0; k < pasos; k++) {
      const usados = new Set<number>(); const ps: [number, number][] = [];
      const intenta = (a: number) => {
        const cands = Array.from({ length: n }, (_, b) => b).filter((b) => vecino(a, b) && !usados.has(b));
        if (!cands.length || usados.has(a)) return;
        const b = cands[Math.floor(rnd() * cands.length)]; usados.add(a); usados.add(b); ps.push([a, b]);
      };
      if (rnd() < 0.85 || n <= 3) intenta(lugar[pelota]);
      for (let t = 0; t < pares * 3 && ps.length < pares; t++) intenta(Math.floor(rnd() * n));
      for (const [a, b] of ps) { const va = lugar.indexOf(a), vb = lugar.indexOf(b); lugar[va] = b; lugar[vb] = a; }
      plan.push(ps);
    }
  }
  const inicioMezcla = Math.round(fps * 2.2);
  const finMezcla = Math.max(inicioMezcla + pasos * 8, duracionFrames - Math.round(fps * (2.2 + pausa)));
  const finPausa = finMezcla + Math.round(fps * pausa);
  const durPaso = (finMezcla - inicioMezcla) / pasos;
  const k = Math.max(0, Math.min(pasos, Math.floor((f - inicioMezcla) / durPaso)));
  const t = f < inicioMezcla ? 0 : f >= finMezcla ? 1 : ((f - inicioMezcla) % durPaso) / durPaso;
  const lugar = Array.from({ length: n }, (_, i) => i);
  for (let j = 0; j < k && j < pasos; j++) for (const [a, b] of plan[j]) { const va = lugar.indexOf(a), vb = lugar.indexOf(b); lugar[va] = b; lugar[vb] = a; }
  const levantaIni = spring({ frame: f - 6, fps, config: { damping: 14 } }) * (1 - spring({ frame: f - inicioMezcla + 16, fps, config: { damping: 14 } }));
  const levantaFin = revelar ? spring({ frame: f - finPausa, fps, config: { damping: 12 } }) : 0;
  const numeros = f >= finMezcla ? spring({ frame: f - finMezcla, fps, config: { damping: 12 } }) : 0;
  const e = Easing.inOut(Easing.cubic)(t);
  const dibujo = Array.from({ length: n }, (_, i) => {
    let { x, y } = pos(lugar[i]); let alto = 0;
    if (k < pasos && f >= inicioMezcla && f < finMezcla) {
      const par = plan[k].find(([a, b]) => a === lugar[i] || b === lugar[i]);
      if (par) {
        const desde = pos(lugar[i]), hacia = pos(par[0] === lugar[i] ? par[1] : par[0]);
        const dx = hacia.x - desde.x, dy = hacia.y - desde.y, L = Math.hypot(dx, dy) || 1;
        const curva = Math.sin(e * Math.PI) * celda * 0.45; // mismo signo: como cada uno va en sentido contrario, quedan de lados opuestos y se rodean (error real: con signo distinto se encimaban)
        x = desde.x + dx * e + (-dy / L) * curva; y = desde.y + dy * e + (dx / L) * curva;
        alto = Math.sin(e * Math.PI);
      }
    }
    const lev = i === pelota ? Math.max(levantaIni, levantaFin) : 0;
    return { i, x, y: y - lev * celda * 0.75, alto, lev, base: pos(lugar[i]) };
  });
  const bola = dibujo[pelota];
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 50%, #236b45 0%, #134a2f 60%, #0a2a1b 100%)' }}>
      {/* textura de fieltro: rejilla muy suave */}
      <AbsoluteFill style={{ backgroundImage: 'repeating-linear-gradient(45deg, rgba(255,255,255,.025) 0 6px, transparent 6px 12px)' }} />
      <div style={{ position: 'absolute', top: 110, left: 60, right: 60, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ background: '#1d1d1d', color: '#f3d98b', fontFamily: REDONDA, fontWeight: 700, fontSize: 42, padding: '10px 26px', borderRadius: 20, visibility: nivel ? 'visible' : 'hidden' }}>{T.nivel ?? 'NIVEL'} {nivel}</div>
        <div style={{ background: '#f3d98b', color: '#1d1d1d', fontFamily: REDONDA, fontWeight: 700, fontSize: 42, padding: '10px 26px', borderRadius: 20, border: '5px solid #1d1d1d' }}>{n} {T.vasos ?? 'vasos'}</div>
      </div>
      <div style={{ position: 'absolute', top: 210, left: 0, right: 0, textAlign: 'center', fontFamily: SANS, fontWeight: 900, fontSize: 70, color: '#fff', textShadow: '0 4px 0 #0a2a1b' }}>
        {f < inicioMezcla ? (titulo ?? T.noLePierdas ?? 'No le pierdas la vista') : f < finMezcla ? `${T.cambio ?? 'Cambio'} ${String(Math.min(pasos, k + 1)).padStart(2, '0')} / ${pasos}` : (T.dondeEsta ?? '¿Dónde quedó?')}
      </div>
      {/* bolita (debajo de su vaso) */}
      {bola.lev > 0.03 ? <div style={{ position: 'absolute', left: bola.base.x - diam * 0.22, top: bola.base.y - diam * 0.22, width: diam * 0.44, height: diam * 0.44, borderRadius: '50%',
        background: 'radial-gradient(circle at 35% 35%, #fff3b0, #f2b705 60%, #a77800)', boxShadow: `0 0 ${diam * 0.3}px #f2b705` }} /> : null}
      {dibujo.sort((a, b) => a.alto + a.lev - (b.alto + b.lev)).map(({ i, x, y, alto, lev }) => {
        const d = diam * (1 + alto * 0.12 + lev * 0.15);
        return (
          <div key={i}>
            {/* sombra */}
            <div style={{ position: 'absolute', left: x - d / 2 + 6 + alto * 10, top: y - d / 2 + 10 + alto * 14 + lev * celda * 0.6, width: d, height: d, borderRadius: '50%', background: 'rgba(0,0,0,.35)', filter: 'blur(4px)' }} />
            {/* vaso visto desde arriba: fondo del vaso (arriba) + borde */}
            <div style={{ position: 'absolute', left: x - d / 2, top: y - d / 2, width: d, height: d, borderRadius: '50%', background: 'radial-gradient(circle at 40% 38%, #f0b75a 0%, #c8892d 55%, #8a5a1a 100%)', border: `${Math.max(3, d * 0.06)}px solid #3a2408` }}>
              <div style={{ position: 'absolute', left: '27%', top: '27%', width: '46%', height: '46%', borderRadius: '50%', background: 'radial-gradient(circle at 40% 38%, #f6c66e, #c98a30)', border: `${Math.max(2, d * 0.03)}px solid rgba(58,36,8,.6)` }} />
              {numeros > 0.02 ? <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${numeros})`,
                fontFamily: REDONDA, fontWeight: 700, fontSize: d * 0.42, color: '#1d1d1d', textShadow: '0 2px 0 #f7d58a' }}>{lugar[i] + 1}</div> : null}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
