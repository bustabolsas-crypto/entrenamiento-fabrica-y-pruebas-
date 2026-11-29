/* MundoCorte — Un mundo ilustrado en corte (superficie + subsuelo) que la cámara recorre con zoom y paneo.
 * Arriba: cielo, casas o edificios, volcán opcional. Abajo: tierra con cuartos tipo cueva por pisos, iluminados,
 * con escaleras y personitas. Sirve para ciudades subterráneas, minas, hormigueros, edificios por dentro, "¿qué hay debajo?".
 *
 * camara: puntos clave [{ en: 0..1 (momento de la escena), x, y (centro, en píxeles del mundo 1080×3400), zoom }]
 */
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig, Easing } from 'remotion';
import { SANS, MONO } from '../../fuentes';
import { useT } from '../../idioma';

interface Punto { en: number; x: number; y: number; zoom: number }
interface Props {
  cielo?: 'atardecer' | 'dia' | 'noche';
  superficie?: 'pueblo' | 'ciudad' | 'desierto';
  casas?: number;
  niveles?: number;
  cuartosPorNivel?: number;
  personas?: boolean;
  volcan?: boolean;
  camara?: Punto[];
  rotulo?: { texto: string; detalle?: string; en?: number };
  contadorPisos?: boolean;
  // Construcción progresiva: cuántos pisos se ven al inicio y al final de la escena (los cuartos aparecen uno a uno).
  nivelesDesde?: number;
  nivelesHasta?: number;
  // Tiros de ventilación: chimeneas de la superficie al fondo con aire bajando
  ventilacion?: boolean;
  // Puerta de piedra que rueda para tapar el túnel de un piso
  puerta?: { nivel: number; en?: number };
  duracionFrames: number;
}

const W = 1080;
const SUELO = 900;     // altura de la superficie en el mundo
const ALTO_NIVEL = 150;
const azar = (i: number) => Math.abs(Math.sin(i * 127.1 + 311.7) * 43758.5453) % 1;

const CIELOS = {
  atardecer: 'linear-gradient(180deg, #2b1b4a 0%, #7b3f6e 40%, #e9806e 75%, #f6c27a 100%)',
  dia: 'linear-gradient(180deg, #4aa3df 0%, #9fd3f2 70%, #e8f4fb 100%)',
  noche: 'linear-gradient(180deg, #050a1f 0%, #0d1b3d 70%, #1b2b55 100%)',
};

export const MundoCorte = ({
  cielo = 'atardecer', superficie = 'pueblo', casas = 7, niveles = 10, cuartosPorNivel = 5, personas = true, volcan = false,
  camara, rotulo, contadorPisos = false, nivelesDesde, nivelesHasta, ventilacion = false, puerta, duracionFrames,
}: Props) => {
  const T = useT();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fondoMundo = SUELO + niveles * ALTO_NIVEL + 200;
  // Sin cámara: encuadra solo los pisos que se ven en esta escena (si la ciudad se va revelando),
  // para que nunca quede chiquita en medio de tierra vacía (error real: video de Derinkuyu)
  const encuadre = (pisos: number) => ({ y: SUELO + (pisos * ALTO_NIVEL) / 2 - 120, zoom: Math.max(0.55, Math.min(1.9, 1500 / (pisos * ALTO_NIVEL + 450))) });
  const desde = nivelesDesde ?? 0;
  const hasta = nivelesHasta ?? niveles;
  const yPuerta = puerta ? SUELO + (Math.max(1, Math.min(niveles, puerta.nivel)) - 1) * ALTO_NIVEL + ALTO_NIVEL * 0.55 : 0;
  const pts: Punto[] = camara?.length ? camara : puerta ? [
    { en: 0, x: 540, y: yPuerta, zoom: 2.4 },
    { en: 1, x: 540, y: yPuerta, zoom: 2.0 },
  ] : [
    desde > 0 ? { en: 0, x: 540, ...encuadre(desde) } : { en: 0, x: 540, y: SUELO - 60, zoom: 2.2 },
    { en: 1, x: 540, ...encuadre(hasta) },
  ];
  const t = frame / Math.max(1, duracionFrames - 1);
  const k = Math.max(0, pts.findIndex((p, i) => i < pts.length - 1 && t >= p.en && t <= pts[i + 1].en));
  const a = pts[k];
  const b = pts[Math.min(k + 1, pts.length - 1)];
  const u = b === a ? 1 : Easing.inOut(Easing.cubic)(Math.max(0, Math.min(1, (t - a.en) / Math.max(0.0001, b.en - a.en))));
  const cx = a.x + (b.x - a.x) * u;
  const cy = a.y + (b.y - a.y) * u;
  const z = a.zoom * Math.pow(b.zoom / a.zoom, u);
  const salida = 1 /* sin oscurecer al final: el corte a la siguiente escena lo hace Escena */;
  const progresivo = nivelesDesde !== undefined || nivelesHasta !== undefined;
  const visibles = progresivo
    ? (nivelesDesde ?? 0) + ((nivelesHasta ?? niveles) - (nivelesDesde ?? 0)) * Easing.inOut(Easing.quad)(Math.max(0, Math.min(1, (t - 0.05) / 0.8)))
    : niveles + 1;
  // La cámara nunca baja más allá del último piso con cuartos: antes, en "el fondo", media pantalla quedaba de tierra lisa.
  // Un punto del mundo y sale en la pantalla en 760 + (y - cy) × z, así que lo más bajo que se ve es cy + 1160 / z.
  const pisoMasHondo = progresivo ? Math.max(1, Math.min(niveles, visibles)) : niveles;
  const limiteAbajo = SUELO + pisoMasHondo * ALTO_NIVEL + 70;
  const cyCam = Math.min(cy, Math.max(SUELO - 200, limiteAbajo - 1160 / z));
  const aparicion = (nivel: number, orden = 0) => Math.max(0, Math.min(1, (visibles - nivel - orden * 0.6) / 0.35));

  // Cuartos: por nivel, posiciones con algo de variación; conectados por escaleras.
  const cuartos: { x: number; y: number; w: number; h: number; luz: number; nivel: number; orden: number }[] = [];
  for (let n = 0; n < niveles; n++) {
    const cant = Math.max(2, Math.round(cuartosPorNivel * (0.7 + 0.6 * azar(n))));
    for (let c = 0; c < cant; c++) {
      const w = 120 + azar(n * 31 + c) * 90;
      const x = 60 + ((c + 0.5) / cant) * (W - 120) - w / 2 + (azar(n * 7 + c) - 0.5) * 40;
      cuartos.push({ x, y: SUELO + 40 + n * ALTO_NIVEL + azar(n + c * 3) * 20, w, h: 92, luz: azar(n * 13 + c), nivel: n, orden: c / cant });
    }
  }

  const rotuloIn = rotulo ? spring({ frame: frame - Math.round((rotulo.en ?? 0.5) * duracionFrames), fps, config: { damping: 12, stiffness: 160 } }) : 0;
  const visiblesVent = progresivo ? Math.max(1, visibles) : niveles;
  const pisosVisibles = progresivo ? Math.min(niveles, Math.floor(visibles)) : Math.round(interpolate(t, [0.15, 0.9], [0, niveles], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));

  return (
    <AbsoluteFill style={{ background: '#1a1208', overflow: 'hidden', opacity: salida }}>
      <div style={{ position: 'absolute', left: 540, top: 760, width: W, height: fondoMundo, transformOrigin: '0 0', transform: `scale(${z}) translate(${-cx}px, ${-cyCam}px)` }}>
        {/* cielo */}
        <div style={{ position: 'absolute', left: -2000, right: -2000, top: -2000, height: SUELO + 2000, background: CIELOS[cielo] }} />
        {cielo === 'noche' ? Array.from({ length: 60 }).map((_, i) => <div key={i} style={{ position: 'absolute', left: azar(i) * W, top: azar(i + 9) * (SUELO - 200), width: 3, height: 3, background: '#fff', borderRadius: 3, opacity: 0.6 }} />) : null}
        {volcan ? (
          <svg style={{ position: 'absolute', left: -200, top: SUELO - 520, overflow: 'visible' }} width={700} height={520}>
            <path d="M 0 520 L 280 80 L 360 80 L 640 520 Z" fill="#5a3a4a" />
            <path d="M 280 80 L 360 80 L 330 120 L 300 110 Z" fill="#ff7a3d" />
            {[0, 1, 2].map((i) => <circle key={i} cx={320 + Math.sin(frame / 20 + i) * 30} cy={40 - ((frame * 1.5 + i * 60) % 180)} r={30 + i * 10} fill="#8a8a8a" opacity={0.35} />)}
          </svg>
        ) : null}
        {/* superficie: casas o edificios */}
        {Array.from({ length: casas }).map((_, i) => {
          const w = superficie === 'ciudad' ? 90 + azar(i) * 60 : 110 + azar(i) * 50;
          const h = superficie === 'ciudad' ? 180 + azar(i + 4) * 260 : 80 + azar(i + 4) * 50;
          const x = 30 + (i / casas) * (W - 60) + azar(i + 2) * 30;
          const color = superficie === 'desierto' ? '#d9b98a' : superficie === 'ciudad' ? '#2f3448' : '#e2c9a0';
          return (
            <div key={i} style={{ position: 'absolute', left: x, top: SUELO - h, width: w, height: h, background: color, border: '3px solid #3a2a1a', borderBottom: 'none', borderRadius: superficie === 'ciudad' ? 2 : '6px 6px 0 0' }}>
              {Array.from({ length: superficie === 'ciudad' ? 8 : 2 }).map((__, j) => (
                <div key={j} style={{ position: 'absolute', left: superficie === 'ciudad' ? 12 + (j % 2) * (w / 2 - 6) : 14 + j * (w - 50), top: superficie === 'ciudad' ? 16 + Math.floor(j / 2) * 40 : 18, width: 22, height: superficie === 'ciudad' ? 24 : 30, borderRadius: superficie === 'ciudad' ? 2 : '12px 12px 2px 2px', background: azar(i * 9 + j) > 0.4 ? '#ffd27a' : '#3a2a1a', boxShadow: azar(i * 9 + j) > 0.4 ? '0 0 12px #ffb347' : 'none' }} />
              ))}
            </div>
          );
        })}
        {/* tierra */}
        <div style={{ position: 'absolute', left: -2000, right: -2000, top: SUELO, height: fondoMundo - SUELO + 2000, background: 'linear-gradient(180deg, #c9a46b 0%, #a7804c 30%, #7d5a33 100%)' }}>
          <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(#00000022 2px, transparent 2px), radial-gradient(#ffffff18 1.5px, transparent 1.5px)', backgroundSize: '18px 18px, 27px 27px', backgroundPosition: '0 0, 9px 13px' }} />
        </div>
        <div style={{ position: 'absolute', left: -2000, right: -2000, top: SUELO - 3, height: 8, background: '#5c3d1e' }} />
        {/* escaleras entre niveles */}
        {Array.from({ length: niveles }).map((_, n) => {
          const x = 120 + azar(n * 5) * (W - 240);
          const crece = aparicion(n - 0.5);
          if (crece <= 0) return null;
          return <div key={n} style={{ position: 'absolute', left: x, top: SUELO - 10 + n * ALTO_NIVEL, width: 18, height: (ALTO_NIVEL + 40) * crece, background: '#5c3d1e', transform: `rotate(${(azar(n) - 0.5) * 50}deg)`, transformOrigin: 'top center', borderRadius: 4 }} />;
        })}
        {/* cuartos */}
        {cuartos.map((c, i) => { const ap = aparicion(c.nivel, c.orden); if (ap <= 0) return null; return (
          <div key={i} style={{ opacity: ap, transform: `scale(${0.5 + 0.5 * ap})`, position: 'absolute', left: c.x, top: c.y, width: c.w, height: c.h, borderRadius: '60px 60px 10px 10px', background: 'radial-gradient(ellipse at 50% 70%, #f6b25a 0%, #c9772e 55%, #7a3f17 100%)', boxShadow: `inset 0 6px 12px #0006, 0 0 ${18 + c.luz * 20}px #ffb34766`, border: '3px solid #5c3d1e' }}>
            <div style={{ position: 'absolute', left: c.w / 2 - 8, top: 16, width: 16, height: 16, borderRadius: 16, background: '#fff3c4', boxShadow: '0 0 18px #ffd27a', opacity: 0.75 + 0.25 * Math.sin(frame / 6 + i) }} />
            {personas && c.luz > 0.35 && ap > 0.95 ? (
              <svg style={{ position: 'absolute', left: c.w * (0.25 + 0.4 * azar(i + 1)) + Math.sin(frame / (18 + azar(i) * 20) + i) * c.w * 0.18, bottom: 4 }} width={26} height={46} viewBox="0 0 26 46">
                <circle cx={13} cy={8} r={7} fill="#3a2414" /><rect x={5} y={15} width={16} height={22} rx={6} fill={['#2f6f9f', '#9f3f3f', '#4f7f3f'][i % 3]} /><rect x={6} y={35} width={5} height={11} fill="#3a2414" /><rect x={15} y={35} width={5} height={11} fill="#3a2414" />
              </svg>
            ) : null}
          </div>
        ); })}
        {/* tiros de ventilación con aire que baja */}
        {ventilacion ? [0.3, 0.7].map((px, k) => {
          const x = W * px;
          const fondoTiro = SUELO + Math.max(1, Math.floor(visiblesVent)) * ALTO_NIVEL;
          return (
            <div key={`v${k}`}>
              <div style={{ position: 'absolute', left: x - 40, top: SUELO - 90, width: 80, height: 96, background: '#d9b98a', border: '5px solid #3a2a1a', borderBottom: 'none', borderRadius: '10px 10px 0 0' }} />
              <div style={{ position: 'absolute', left: x - 36, top: SUELO, width: 72, height: fondoTiro - SUELO, background: 'linear-gradient(90deg, #4a3018, #9fd3ff 50%, #4a3018)', border: '4px solid #2a1a0e', boxShadow: '0 0 40px #9fd3ff88', zIndex: 2 }} />
              {Array.from({ length: 14 }).map((__, j) => {
                const y = SUELO + (((frame * 9 + j * 97 + k * 41) % Math.max(200, fondoTiro - SUELO)));
                return <div key={j} style={{ position: 'absolute', left: x - 18 + (j % 3) * 14, top: y, width: 7, height: 60, borderRadius: 4, background: '#ffffff', opacity: 0.9, zIndex: 3 }} />;
              })}
            </div>
          );
        }) : null}
        {/* puerta de piedra que rueda y tapa el túnel */}
        {puerta ? (() => {
          const n = Math.max(1, Math.min(niveles, puerta.nivel)) - 1;
          const x = 120 + azar(n * 5) * (W - 240);
          const r = spring({ frame: frame - Math.round((puerta.en ?? 0.35) * duracionFrames), fps, config: { damping: 16, stiffness: 60 } });
          const cx = x + 190 - 190 * r;
          return (
            <div style={{ position: 'absolute', zIndex: 4, left: cx - 95, top: yPuerta - 95, width: 190, height: 190, borderRadius: '50%', transform: `rotate(${-r * 220}deg)`,
              background: 'radial-gradient(circle at 50% 50%, #3a3a3a 0 14%, #9b9b9b 15%, #7d7d7d 60%, #5a5a5a 100%)', border: '5px solid #2a2a2a', boxShadow: '0 8px 20px #000a' }}>
              <div style={{ position: 'absolute', left: 25, top: 85, width: 130, height: 8, background: '#555', borderRadius: 3 }} />
            </div>
          );
        })() : null}
      </div>
      {/* contador de pisos: grande, donde mira la cámara (antes eran numeritos de 30 px que no se leían) */}
      {contadorPisos && cyCam > SUELO ? (
        <div style={{ position: 'absolute', left: 60, top: 250, background: '#2a1a0ecc', border: '4px solid #f6b25a', borderRadius: 16, padding: '6px 26px', fontFamily: MONO, fontWeight: 800, fontSize: 68, color: '#fff3c4' }}>
          {T.piso} {Math.max(1, Math.min(pisosVisibles || niveles, Math.round((cyCam - SUELO) / ALTO_NIVEL) + 1))}
        </div>
      ) : null}
      {rotulo && rotuloIn > 0.01 ? (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 1180, display: 'flex', justifyContent: 'center', transform: `scale(${rotuloIn})` }}>
          <div style={{ background: '#2a1a0ecc', border: '4px solid #f6b25a', borderRadius: 18, padding: '12px 34px', fontFamily: SANS, fontWeight: 900, fontSize: 76, color: '#fff3c4', textTransform: 'uppercase', letterSpacing: 2, boxShadow: '0 10px 40px #000a' }}>
            {rotulo.texto}{rotulo.detalle ? <span style={{ fontSize: 40, color: '#f6b25a', marginLeft: 14 }}>{rotulo.detalle}</span> : null}
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
