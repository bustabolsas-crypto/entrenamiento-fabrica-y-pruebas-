/* MundoIso — Mundo en vista isométrica: una isla flotante (o un piso) con edificios, casas, torres, fábricas, árboles
 * y cubos que se levantan uno por uno, con etiquetas y conexiones animadas entre ellos.
 * Sirve para explicar sistemas, ciudades, negocios, logística, "cómo funciona X".
 *
 * Coordenadas de la cuadrícula: x y y de 0 a (tamano - 1). alto en "pisos" (1 a 8).
 */
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SANS } from '../../fuentes';

interface Elemento { tipo?: 'edificio' | 'casa' | 'torre' | 'fabrica' | 'arbol' | 'cubo'; x: number; y: number; alto?: number; color?: string; etiqueta?: string; cara?: 'feliz' | 'triste' | 'asustado' | 'orgulloso' | boolean }
interface Props {
  tamano?: number;
  elementos?: Elemento[];
  conexiones?: [number, number][];
  isla?: boolean;
  cielo?: string;
  titulo?: string;
  zoom?: number; // agranda la isla (1.3-1.5 con pocos elementos para que llene la pantalla)
  yaVisibles?: number; // los primeros N elementos ya estaban (de la escena anterior): aparecen sin animarse
  duracionFrames: number;
}

const TW = 170;  // ancho de un cuadro en pantalla
const TH = 85;   // alto de un cuadro en pantalla
const PISO = 46; // altura de un "piso"
const PALETA = ['#5b8def', '#f2a541', '#e8635a', '#5cc28f', '#a77bdb', '#f5d76e'];

const sombra = (hex: string, f: number) => {
  const n = parseInt(hex.replace('#', ''), 16);
  const c = (v: number) => Math.round(Math.max(0, Math.min(255, v * f)));
  return `rgb(${c((n >> 16) & 255)},${c((n >> 8) & 255)},${c(n & 255)})`;
};

export const MundoIso = ({ tamano = 6, elementos = [], conexiones = [], isla = true, cielo = '#cfe8ff', titulo, yaVisibles = 0, duracionFrames, zoom = 1 }: Props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const salida = 1 /* sin oscurecer al final: el corte a la siguiente escena lo hace Escena */;
  const flota = Math.sin(frame / 25) * 10;
  const p = (gx: number, gy: number, z = 0) => [(gx - gy) * (TW / 2), (gx + gy) * (TH / 2) - z * PISO];
  const N = tamano;
  const lista = elementos.slice(0, 16);
  const orden = [...lista.keys()].sort((a, b) => (lista[a].x + lista[a].y) - (lista[b].x + lista[b].y));
  const nuevos = Math.max(1, lista.length - yaVisibles);
  const tramo = Math.max(4, (duracionFrames * 0.55) / nuevos);
  // i = índice original del elemento; los que ya estaban aparecen completos desde el inicio
  const crece = (i: number) => (i < yaVisibles ? 1 : spring({ frame: frame - 6 - (i - yaVisibles) * tramo, fps, config: { damping: 12, stiffness: 120 } }));

  const caja = (gx: number, gy: number, w: number, d: number, h: number, color: string, k: string, ventanas = false) => {
    const [ax, ay] = p(gx, gy, h); const [bx, by] = p(gx + w, gy, h); const [cx, cy] = p(gx + w, gy + d, h); const [dx, dy] = p(gx, gy + d, h);
    const [bx0, by0] = p(gx + w, gy, 0); const [cx0, cy0] = p(gx + w, gy + d, 0); const [dx0, dy0] = p(gx, gy + d, 0);
    return (
      <g key={k}>
        <polygon points={`${dx},${dy} ${cx},${cy} ${cx0},${cy0} ${dx0},${dy0}`} fill={sombra(color, 0.78)} stroke="#2a2a3a" strokeWidth={2} />
        <polygon points={`${cx},${cy} ${bx},${by} ${bx0},${by0} ${cx0},${cy0}`} fill={sombra(color, 0.62)} stroke="#2a2a3a" strokeWidth={2} />
        <polygon points={`${ax},${ay} ${bx},${by} ${cx},${cy} ${dx},${dy}`} fill={sombra(color, 1.08)} stroke="#2a2a3a" strokeWidth={2} />
        {ventanas && h > 0.8 ? Array.from({ length: Math.floor(h) }).map((_, j) => {
          const [x1, y1] = p(gx + 0.25, gy + d, j + 0.35); const [x2, y2] = p(gx + w - 0.25, gy + d, j + 0.35);
          return <line key={j} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#fff3b0" strokeWidth={6} opacity={0.45 + 0.5 * Math.abs(Math.sin(frame / (9 + j * 3) + gx * 2 + gy))} />;
        }) : null}
      </g>
    );
  };

  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 35%, #ffffff 0%, ${cielo} 60%, ${sombra(cielo, 0.85)} 100%)`, opacity: salida, overflow: 'hidden' }}>
      {[0, 1, 2].map((i) => <div key={i} style={{ position: 'absolute', left: ((i * 420 + frame * (0.4 + i * 0.2)) % 1500) - 300, top: 200 + i * 140, width: 240, height: 70, borderRadius: 50, background: '#ffffffcc' }} />)}
      {titulo ? <div style={{ position: 'absolute', top: 170, left: 60, right: 60, textAlign: 'center', fontFamily: SANS, fontWeight: 900, fontSize: 78, color: '#1f2a44', lineHeight: 1 }}>{titulo}</div> : null}
      <svg width={1080} height={1920} viewBox="-540 -760 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        <g transform={`translate(0 ${flota - (N * TH) / 2 - 40}) scale(${0.9 * Math.min(1, 6 / N) * zoom})`}>
          {/* isla: suelo con pasto y tierra debajo */}
          {isla ? (() => {
            const [ax, ay] = p(0, 0); const [bx, by] = p(N, 0); const [cx, cy] = p(N, N); const [dx, dy] = p(0, N);
            return (
              <g>
                <polygon points={`${dx},${dy} ${cx},${cy} ${cx},${cy + 70} ${(dx + cx) / 2},${cy + 230} ${dx},${dy + 70}`} fill="#8b5a3c" stroke="#2a2a3a" strokeWidth={3} />
                <polygon points={`${cx},${cy} ${bx},${by} ${bx},${by + 70} ${(cx + bx) / 2 + 30},${cy + 160} ${cx},${cy + 70}`} fill="#6e4630" stroke="#2a2a3a" strokeWidth={3} />
                <polygon points={`${ax},${ay} ${bx},${by} ${cx},${cy} ${dx},${dy}`} fill="#7cc66a" stroke="#2a2a3a" strokeWidth={3} />
                {Array.from({ length: N - 1 }).map((_, i) => {
                  const [x1, y1] = p(i + 1, 0); const [x2, y2] = p(i + 1, N); const [x3, y3] = p(0, i + 1); const [x4, y4] = p(N, i + 1);
                  return <g key={i} stroke="#00000014" strokeWidth={2}><line x1={x1} y1={y1} x2={x2} y2={y2} /><line x1={x3} y1={y3} x2={x4} y2={y4} /></g>;
                })}
              </g>
            );
          })() : null}
          {/* conexiones */}
          {conexiones.map(([a, b], i) => {
            const A = lista[a]; const B = lista[b];
            if (!A || !B) return null;
            const [x1, y1] = p(A.x + 0.5, A.y + 0.5, 0.05); const [x2, y2] = p(B.x + 0.5, B.y + 0.5, 0.05);
            const yaEstaba = a < yaVisibles && b < yaVisibles;
            const v = yaEstaba ? 1 : interpolate(frame, [duracionFrames * 0.45 + i * 6, duracionFrames * 0.45 + i * 6 + 14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            const viaje = ((frame - duracionFrames * 0.45 - i * 6) / 30) % 1;
            const px = x1 + (x2 - x1) * viaje;
            const py = y1 + (y2 - y1) * viaje;
            return (
              <g key={i}>
                <line x1={x1} y1={y1} x2={x1 + (x2 - x1) * v} y2={y1 + (y2 - y1) * v} stroke="#ffd23f" strokeWidth={8} strokeDasharray="16 12" strokeDashoffset={-frame * 2} strokeLinecap="round" />
                {v >= 1 && viaje >= 0 ? (
                  <g transform={`translate(${px} ${py - 18})`}>
                    <rect x={-16} y={-12} width={32} height={24} rx={5} fill="#fff" stroke="#1f2a44" strokeWidth={3} />
                    <path d="M -16 -10 L 0 3 L 16 -10" fill="none" stroke="#1f2a44" strokeWidth={3} />
                  </g>
                ) : null}
              </g>
            );
          })}
          {/* elementos, de atrás hacia adelante */}
          {orden.map((i) => {
            const e = lista[i];
            const g = crece(i);
            if (g <= 0.001) return null;
            const color = e.color ?? PALETA[i % PALETA.length];
            const t = e.tipo ?? 'edificio';
            const h = (e.alto ?? (t === 'torre' ? 6 : t === 'casa' ? 1.2 : t === 'fabrica' ? 1.6 : t === 'cubo' ? 1 : 3)) * g;
            let figura;
            if (t === 'arbol') {
              const [tx, ty] = p(e.x + 0.5, e.y + 0.5, 0);
              figura = <g><rect x={tx - 6} y={ty - 40 * g} width={12} height={40 * g} fill="#6e4630" /><circle cx={tx} cy={ty - 60 * g} r={34 * g} fill="#3f9a52" stroke="#2a2a3a" strokeWidth={3} /></g>;
            } else if (t === 'casa') {
              const [rx, ry] = p(e.x + 0.5, e.y + 0.5, h + 1.1 * g);
              const [l1x, l1y] = p(e.x + 0.1, e.y + 0.9, h); const [l2x, l2y] = p(e.x + 0.9, e.y + 0.9, h); const [l3x, l3y] = p(e.x + 0.9, e.y + 0.1, h);
              figura = <g>{caja(e.x + 0.1, e.y + 0.1, 0.8, 0.8, h, color, 'c', false)}<polygon points={`${l1x},${l1y} ${l2x},${l2y} ${rx},${ry}`} fill="#c0473f" stroke="#2a2a3a" strokeWidth={2} /><polygon points={`${l2x},${l2y} ${l3x},${l3y} ${rx},${ry}`} fill="#963630" stroke="#2a2a3a" strokeWidth={2} /></g>;
            } else if (t === 'fabrica') {
              const [cx, cy] = p(e.x + 0.8, e.y + 0.3, h);
              figura = <g>{caja(e.x + 0.05, e.y + 0.05, 0.9, 0.9, h, color, 'f', false)}<rect x={cx - 10} y={cy - 70 * g} width={20} height={70 * g} fill="#555" stroke="#2a2a3a" strokeWidth={2} />{[0, 1, 2].map((k) => <circle key={k} cx={cx + Math.sin(frame / 10 + k) * 8} cy={cy - 80 - ((frame * 1.2 + k * 25) % 75)} r={10 + k * 4} fill="#bbb" opacity={0.5} />)}</g>;
            } else {
              figura = caja(e.x + 0.15, e.y + 0.15, 0.7, 0.7, h, color, 'b', t !== 'cubo');
            }
            const [lx, ly] = p(e.x + 0.5, e.y + 0.5, h + (t === 'casa' ? 1.6 : t === 'arbol' ? 3 : 0.6));
            const [ox, oy] = p(e.x + 0.5, e.y + 0.5, 0);
            const onda = i < yaVisibles ? 1 : Math.min(1, Math.max(0, (frame - 6 - (i - yaVisibles) * tramo) / 20));
            return (
              <g key={i}>
                {onda > 0 && onda < 1 ? <ellipse cx={ox} cy={oy} rx={TW * 0.3 + onda * TW * 0.9} ry={TH * 0.3 + onda * TH * 0.9} fill="none" stroke="#ffffff" strokeWidth={6} opacity={1 - onda} /> : null}
                {figura}
                {e.cara && g > 0.9 ? (() => {
                  // cara en el frente: el objeto es PROTAGONISTA (ojos que parpadean y miran, boca según la emoción)
                  const exp = e.cara === true ? 'feliz' : e.cara;
                  const [fx, fy] = p(e.x + 0.5, e.y + 0.85, h * 0.55);
                  const u = TW / 100, parp = ((frame + 9) % 93) < 4 ? 0.15 : 1, susto = exp === 'asustado';
                  return (
                    <g>
                      {[-1, 1].map((sg) => (
                        <g key={sg}>
                          <ellipse cx={fx + sg * 14 * u} cy={fy - 6 * u} rx={9 * u} ry={9 * u * parp * (susto ? 1.2 : 1)} fill="#fff" stroke="#1f2a44" strokeWidth={2.5} />
                          {parp > 0.5 ? <circle cx={fx + sg * 14 * u + Math.sin(frame / 30) * 2 * u} cy={fy - 5 * u} r={(susto ? 3 : 4.5) * u} fill="#1f2a44" /> : null}
                          <line x1={fx + sg * 14 * u - 8 * u} y1={fy - 19 * u + (exp === 'triste' ? sg * 3 * u : 0)} x2={fx + sg * 14 * u + 8 * u} y2={fy - 19 * u - (exp === 'triste' ? sg * 3 * u : exp === 'orgulloso' ? -sg * 3 * u : 0)} stroke="#1f2a44" strokeWidth={3} strokeLinecap="round" />
                        </g>
                      ))}
                      {susto ? <ellipse cx={fx} cy={fy + 12 * u} rx={5 * u} ry={7 * u} fill="#5a1f1f" stroke="#1f2a44" strokeWidth={2} />
                        : <path d={`M${fx - 11 * u} ${fy + 8 * u} Q${fx} ${fy + (exp === 'triste' ? 2 : 18) * u} ${fx + 11 * u} ${fy + 8 * u}`} stroke="#1f2a44" strokeWidth={3} fill="none" strokeLinecap="round" />}
                    </g>
                  );
                })() : null}
                {e.etiqueta && g > 0.9 ? (
                  <foreignObject x={lx - 150} y={ly - 70} width={300} height={60}>
                    <div style={{ display: 'flex', justifyContent: 'center' }}>
                      <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 26, color: '#1f2a44', background: '#fff', border: '3px solid #1f2a44', borderRadius: 12, padding: '4px 14px', boxShadow: '4px 4px 0 #1f2a44', whiteSpace: 'nowrap' }}>{e.etiqueta}</span>
                    </div>
                  </foreignObject>
                ) : null}
              </g>
            );
          })}
        </g>
      </svg>
    </AbsoluteFill>
  );
};
