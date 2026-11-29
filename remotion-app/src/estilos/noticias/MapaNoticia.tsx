/* MapaNoticia — Mapa real del mundo (sin personajes) que se acerca a los países de la noticia: los ilumina,
 * clava un pin que late y dibuja flechas entre países (comercio, viajes, ataques, migración, dinero).
 */
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { FondoNoticias, Etiqueta, TituloNeon, tono, SANS } from './base';
import { PAISES, RETICULA, centroPais, codigoPais, encuadre, geoDePais, nombrePais, proyeccion } from './mapa';

interface Flecha { de: string; a: string; texto?: string }
interface Props {
  paises: string[];
  foco?: string[];
  flechas?: Flecha[];
  pin?: string;
  titulo?: string;
  etiqueta?: string;
  nombres?: boolean;
  tono?: string;
  duracionFrames: number;
}

const W = 1080;
const H = 1180; // de y=170 a y=1350: arriba de los subtítulos
const TOP = 190;

export const MapaNoticia = ({ paises = [], foco, flechas = [], pin, titulo, etiqueta, nombres = true, tono: t, duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const c = tono(t);
  const codigos = paises.map(codigoPais).filter(Boolean) as string[];
  const enFoco = (foco?.length ? foco : [...paises, ...flechas.flatMap((f) => [f.de, f.a])]).map(codigoPais).filter(Boolean) as string[];
  const fin = encuadre(enFoco, W, H, enFoco.length > 1 ? 0.16 : 0.3);
  // empieza lejos (región amplia) y se acerca: así se entiende DÓNDE queda
  const lejos = { centro: fin.centro, escala: Math.max(170, fin.escala / 3.2) };
  const acerca = interpolate(frame, [0, Math.min(30, duracionFrames * 0.4)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });
  const deriva = interpolate(frame, [0, duracionFrames], [1, 1.06]); // la cámara nunca se queda quieta
  const escala = Math.exp(interpolate(acerca, [0, 1], [Math.log(lejos.escala), Math.log(fin.escala)])) * deriva;
  const { ruta, punto } = proyeccion(fin.centro, escala, W, H);
  // los países se iluminan desde el arranque (un mapa vacío mientras la voz ya habla se ve muerto)
  const seIluminan = interpolate(frame, [2, 14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const late = 0.6 + 0.4 * Math.sin(frame / 5);
  const inicioFlechas = Math.min(22, duracionFrames * 0.35);
  const codigoPin = codigoPais(pin) || (flechas.length ? null : codigos[0]);
  const centroPin = codigoPin ? centroPais(codigoPin) : null;

  return (
    <AbsoluteFill style={{ fontFamily: SANS }}>
      <FondoNoticias t={t} />
      <svg width={W} height={H} style={{ position: 'absolute', top: TOP, left: 0, overflow: 'hidden' }}>
        <defs>
          <filter id="brillo-mapa" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          <marker id="punta-flecha" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill={c.neon} /></marker>
        </defs>
        <path d={ruta(RETICULA) || ''} fill="none" stroke={`${c.neon}14`} strokeWidth={1} />
        {PAISES.map((g, i) => <path key={i} d={ruta(g) || ''} fill="#0d1512" stroke={`${c.neon}55`} strokeWidth={1.2} />)}
        {codigos.map((cod, i) => {
          const g = geoDePais(cod);
          if (!g) return null;
          const aparece = interpolate(seIluminan, [i * 0.15, Math.min(1, i * 0.15 + 0.6)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
          return <path key={cod} d={ruta(g) || ''} fill={c.fuerte} fillOpacity={0.55 * aparece * (0.8 + 0.2 * late)} stroke={c.neon} strokeWidth={3} strokeOpacity={aparece} filter="url(#brillo-mapa)" />;
        })}
        {flechas.map((f, i) => {
          const a = centroPais(f.de);
          const b = centroPais(f.a);
          if (!a || !b) return null;
          const [x1, y1] = punto(a);
          const [x2, y2] = punto(b);
          const dx = x2 - x1; const dy = y2 - y1;
          const largo = Math.hypot(dx, dy) || 1;
          const cx = (x1 + x2) / 2 - (dy / largo) * largo * 0.28;
          const cy = (y1 + y2) / 2 + (dx / largo) * largo * 0.28 - largo * 0.08;
          const p = interpolate(frame, [inicioFlechas + i * 10, inicioFlechas + i * 10 + 22], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
          const total = largo * 1.25;
          return (
            <g key={i} opacity={p > 0 ? 1 : 0}>
              <path d={`M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`} fill="none" stroke={c.neon} strokeWidth={10} strokeLinecap="round"
                strokeDasharray={total} strokeDashoffset={total * (1 - p)} markerEnd={p > 0.92 ? 'url(#punta-flecha)' : undefined} filter="url(#brillo-mapa)" />
              <circle cx={x1} cy={y1} r={12} fill={c.neon} />
              {f.texto && p > 0.6 ? (
                <foreignObject x={cx - 200} y={cy - 40} width={400} height={80}>
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 34, color: '#04140b', background: c.neon, padding: '6px 16px', borderRadius: 10, textTransform: 'uppercase', opacity: interpolate(p, [0.6, 1], [0, 1]), boxShadow: `0 0 24px ${c.neon}` }}>{f.texto}</div>
                  </div>
                </foreignObject>
              ) : null}
            </g>
          );
        })}
        {centroPin ? (() => {
          const [x, y] = punto(centroPin);
          const cae = interpolate(frame, [inicioFlechas - 6, inicioFlechas + 6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(2)) });
          return (
            <g transform={`translate(${x} ${y - (1 - cae) * 120})`} opacity={cae}>
              {[0, 1, 2].map((k) => { const r = ((frame + k * 12) % 36) / 36; return <circle key={k} r={20 + r * 90} fill="none" stroke={c.neon} strokeWidth={4} opacity={(1 - r) * 0.8} />; })}
              <path d="M0 0 C -26 -34 -34 -48 -34 -64 A 34 34 0 1 1 34 -64 C 34 -48 26 -34 0 0 Z" fill={c.neon} stroke="#04140b" strokeWidth={5} />
              <circle cy={-64} r={13} fill="#04140b" />
            </g>
          );
        })() : null}
        {nombres ? codigos.map((cod, i) => {
          const centro = centroPais(cod);
          if (!centro) return null;
          const [x, y] = punto(centro);
          const op = interpolate(seIluminan, [0.4 + i * 0.1, 1], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
          const yy = cod === codigoPin ? y + 50 : y;
          if (x < 40 || x > W - 40 || yy < 30 || yy > H - 30) return null;
          return (
            <foreignObject key={cod} x={x - 230} y={yy - 30} width={460} height={70} opacity={op}>
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 36, letterSpacing: 2, color: '#fff', textTransform: 'uppercase', background: 'rgba(4,10,8,0.82)', border: `3px solid ${c.neon}`, borderRadius: 10, padding: '4px 14px', whiteSpace: 'nowrap' }}>{nombrePais(cod)}</div>
              </div>
            </foreignObject>
          );
        }) : null}
      </svg>
      {/* bordes del mapa difuminados para que no se vea un rectángulo */}
      <AbsoluteFill style={{ pointerEvents: 'none', background: `linear-gradient(180deg, ${c.fondo} 0px, transparent 300px, transparent 1150px, ${c.fondo} 1420px)` }} />
      <div style={{ position: 'absolute', top: 200, left: 50, right: 50, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
        {etiqueta ? <Etiqueta texto={etiqueta} t={t} /> : null}
        {titulo ? <TituloNeon texto={titulo} t={t} tamano={titulo.length > 14 ? 84 : 110} /> : null}
      </div>
    </AbsoluteFill>
  );
};
