/* Lugares 2D de caricatura (plano, con contorno) para EscenaPersonajes: campo, pueblo, ciudad, salon, cocina, playa, noche.
 * Los personajes pisan en y≈1450. Hay capas que se mueven distinto (parallax) para que el fondo nunca esté muerto.
 *   lejos:  ícono de la biblioteca en el horizonte (una fábrica, un castillo, una montaña...)
 *   camino: true → un camino que se va al fondo (punto de fuga), para tomas con profundidad
 */
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';

export type Lugar = 'campo' | 'pueblo' | 'ciudad' | 'salon' | 'cocina' | 'playa' | 'noche' | 'recamara' | 'muelle' | 'azotea' | 'cabina' | 'cubierta' | 'faro' | 'puente' | 'bosque' | 'desierto' | 'nieve' | 'laboratorio' | 'oficina' | 'bolsa' | 'banco' | 'noticiero' | 'servidores' | 'cafe';
export const LUGARES: Lugar[] = ['campo', 'pueblo', 'ciudad', 'salon', 'cocina', 'playa', 'noche', 'muelle', 'azotea', 'cabina', 'cubierta', 'faro', 'puente', 'bosque', 'desierto', 'nieve', 'laboratorio', 'oficina', 'bolsa', 'banco', 'noticiero', 'servidores', 'cafe'];

const L = '#1d1712'; // contorno
const azar = (i: number) => Math.abs(Math.sin(i * 91.7 + 3.1) * 4373.13) % 1;
const SUELO = 1450;

const Nubes = ({ f, n = 4, y0 = 170 }: { f: number; n?: number; y0?: number }) => (
  <g>
    {Array.from({ length: n }).map((_, i) => {
      const x = ((i * 330 + f * (0.4 + i * 0.12)) % 1500) - 250;
      const y = y0 + (i % 3) * 120;
      const s = 0.7 + azar(i) * 0.6;
      return (
        <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
          <path d="M0 50 Q -10 10 40 14 Q 60 -18 100 6 Q 140 -10 150 26 Q 190 30 176 56 Z" fill="#fff" stroke={L} strokeWidth={5} strokeLinejoin="round" />
        </g>
      );
    })}
  </g>
);

const Cielo = ({ arriba = '#5ec4f5', abajo = '#c9ecff', sol = true }: { arriba?: string; abajo?: string; sol?: boolean }) => (
  <>
    <defs>
      <linearGradient id="cielo-lugar" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={arriba} />
        <stop offset="1" stopColor={abajo} />
      </linearGradient>
    </defs>
    <rect width="1080" height="2420" fill="url(#cielo-lugar)" />
    {sol ? <circle cx="860" cy="250" r="90" fill="#ffe066" stroke={L} strokeWidth={5} /> : null}
  </>
);

const Pasto = ({ f, desde = 1130, color = '#7cd35a', oscuro = '#5cb543' }: { f: number; desde?: number; color?: string; oscuro?: string }) => (
  <g>
    <path d={`M -20 ${desde + 40} Q 280 ${desde - 60} 560 ${desde + 10} T 1100 ${desde - 20} L 1100 2420 L -20 2420 Z`} fill={oscuro} stroke={L} strokeWidth={5} />
    <path d={`M -20 ${desde + 110} Q 360 ${desde + 20} 720 ${desde + 90} T 1100 ${desde + 60} L 1100 2420 L -20 2420 Z`} fill={color} stroke={L} strokeWidth={5} />
    {Array.from({ length: 46 }).map((_, i) => {
      const x = azar(i) * 1080;
      const y = desde + 170 + azar(i + 50) * (1920 - desde - 200);
      const meneo = Math.sin(f / 14 + i) * 3;
      return <path key={i} d={`M ${x} ${y} l ${-6 + meneo} -18 M ${x} ${y} l ${meneo} -24 M ${x} ${y} l ${6 + meneo} -18`} stroke={oscuro} strokeWidth={4} strokeLinecap="round" />;
    })}
    {Array.from({ length: 10 }).map((_, i) => {
      const x = azar(i + 9) * 1080;
      const y = desde + 220 + azar(i + 30) * 520;
      return (
        <g key={`f${i}`} transform={`translate(${x} ${y})`}>
          {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 7} cy={Math.sin((a * Math.PI) / 180) * 7} r={6} fill={i % 2 ? '#fff' : '#ffd23f'} stroke={L} strokeWidth={2} />)}
          <circle r={4} fill="#f59f00" />
        </g>
      );
    })}
  </g>
);

const Casa = ({ x, y, w, h, color, techo }: { x: number; y: number; w: number; h: number; color: string; techo: string }) => (
  <g>
    <rect x={x} y={y - h} width={w} height={h} fill={color} stroke={L} strokeWidth={5} />
    <path d={`M ${x - 14} ${y - h} L ${x + w / 2} ${y - h - w * 0.55} L ${x + w + 14} ${y - h} Z`} fill={techo} stroke={L} strokeWidth={5} strokeLinejoin="round" />
    <rect x={x + w * 0.38} y={y - h * 0.48} width={w * 0.24} height={h * 0.48} fill="#8a5a35" stroke={L} strokeWidth={4} />
    <rect x={x + w * 0.1} y={y - h * 0.82} width={w * 0.22} height={w * 0.22} fill="#bfe3ff" stroke={L} strokeWidth={4} />
    <rect x={x + w * 0.68} y={y - h * 0.82} width={w * 0.22} height={w * 0.22} fill="#bfe3ff" stroke={L} strokeWidth={4} />
  </g>
);

const Camino = ({ desde = 1130 }: { desde?: number }) => (
  <g>
    <path d={`M 500 ${desde + 30} L 580 ${desde + 30} L 1000 2420 L 80 2420 Z`} fill="#d9c49a" stroke={L} strokeWidth={5} />
    {[0, 1, 2, 3, 4, 5].map((i) => {
      const t0 = Math.pow(i / 6, 1.6);
      const t1 = Math.pow((i + 0.45) / 6, 1.6);
      const y0 = desde + 40 + t0 * (1900 - desde);
      const y1 = desde + 40 + t1 * (1900 - desde);
      return <path key={i} d={`M ${540 - 4 - t0 * 14} ${y0} L ${540 + 4 + t0 * 14} ${y0} L ${540 + 4 + t1 * 14} ${y1} L ${540 - 4 - t1 * 14} ${y1} Z`} fill="#fff" />;
    })}
  </g>
);


// ---- piezas sueltas para los lugares nuevos (todo plano con contorno, mismo estilo del refri y la cocina) ----
const Palmera = ({ x, y, e = 1, f }: { x: number; y: number; e?: number; f: number }) => {
  const m = Math.sin(f / 22 + x) * 4;
  return (
    <g transform={`translate(${x} ${y}) scale(${e})`}>
      <path d="M -14 0 Q -4 -180 28 -340 L 46 -336 Q 18 -180 14 0 Z" fill="#a0703f" stroke={L} strokeWidth={5} strokeLinejoin="round" />
      {[-60, -20, 20, 60, 100, 150].map((a, i) => (
        <path key={i} transform={`translate(36 -338) rotate(${a + m})`} d="M 0 0 Q 70 -40 150 10 Q 80 -8 0 12 Z" fill={i % 2 ? '#3fa34d' : '#4cbb5a'} stroke={L} strokeWidth={4} strokeLinejoin="round" />
      ))}
      <circle cx={30} cy={-330} r={12} fill="#7a4b26" stroke={L} strokeWidth={3} /><circle cx={46} cy={-326} r={12} fill="#7a4b26" stroke={L} strokeWidth={3} />
    </g>
  );
};
const SolRayos = ({ x, y, r = 85, f }: { x: number; y: number; r?: number; f: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <g transform={`rotate(${f * 0.4})`}>{Array.from({ length: 12 }).map((_, i) => <path key={i} transform={`rotate(${i * 30})`} d={`M ${r + 14} -9 L ${r + 46} 0 L ${r + 14} 9 Z`} fill="#ffd23f" stroke={L} strokeWidth={3} />)}</g>
    <circle r={r} fill="#ffe066" stroke={L} strokeWidth={5} />
  </g>
);
const Gaviotas = ({ f, n = 3 }: { f: number; n?: number }) => (
  <g>{Array.from({ length: n }).map((_, i) => { const x = ((f * (1.2 + i * 0.3) + i * 380) % 1300) - 120; const y = 420 + i * 70 + Math.sin(f / 9 + i) * 12; const a = Math.sin(f / 4 + i) * 10; return <path key={i} d={`M ${x - 26} ${y + a * 0.4} Q ${x - 12} ${y - 14 - a} ${x} ${y} Q ${x + 12} ${y - 14 - a} ${x + 26} ${y + a * 0.4}`} fill="none" stroke={L} strokeWidth={5} strokeLinecap="round" />; })}</g>
);
const Estrellas = ({ f, n = 40, alto = 900 }: { f: number; n?: number; alto?: number }) => (
  <g>{Array.from({ length: n }).map((_, i) => <circle key={i} cx={azar(i) * 1080} cy={azar(i + 3) * alto} r={2 + (i % 3)} fill="#fff" opacity={0.4 + 0.6 * ((Math.sin(f / 10 + i) + 1) / 2)} />)}</g>
);
const Mar = ({ f, y, color = '#2f9ee0', oscuro = '#1f7fbf', h = 260 }: { f: number; y: number; color?: string; oscuro?: string; h?: number }) => (
  <g>
    <rect x="-20" y={y} width="1120" height={h} fill={color} stroke={L} strokeWidth={5} />
    <rect x="-20" y={y + h * 0.55} width="1120" height={h * 0.45} fill={oscuro} />
    {[0, 1, 2, 3].map((i) => <path key={i} d={`M ${-120 + ((f * (1.2 + i * 0.3) + i * 330) % 1320)} ${y + 30 + i * (h / 5)} q 30 -14 60 0 q 30 14 60 0`} fill="none" stroke="#ffffffcc" strokeWidth={6} strokeLinecap="round" />)}
  </g>
);

export const FondoLugar = ({ lugar = 'campo', lejosSvg, camino, hora }: { lugar?: Lugar | string; lejosSvg?: string; camino?: boolean; hora?: 'dia' | 'noche' | 'tarde' }) => {
  const f = useCurrentFrame();
  const lejos = lejosSvg ? (
    <image href={`data:image/svg+xml;utf8,${encodeURIComponent(lejosSvg.replaceAll('currentColor', L))}`} x={455 + Math.sin(f / 80) * 6} y={930} width={170} height={170} />
  ) : null;
  let escena: JSX.Element;
  if (lugar === 'pueblo') {
    const colores = [['#ff8fab', '#c9184a'], ['#ffd166', '#e76f51'], ['#8ecae6', '#277da1'], ['#b5e48c', '#52b69a'], ['#cdb4db', '#7b2cbf']];
    escena = (
      <g>
        <Cielo />
        <Nubes f={f} />
        {colores.map(([c, t], i) => <Casa key={i} x={-30 + i * 230} y={1180} w={190} h={260 + (i % 2) * 50} color={c} techo={t} />)}
        <path d="M -20 900 Q 270 980 540 900 T 1100 900" fill="none" stroke={L} strokeWidth={3} />
        {Array.from({ length: 14 }).map((_, i) => {
          const x = i * 80 + 10;
          const y = 900 + Math.sin((i / 13) * Math.PI * 2) * 0 + 40 * Math.sin(((x % 540) / 540) * Math.PI);
          return <path key={i} d={`M ${x} ${y} l 30 0 l -15 34 z`} fill={['#ef476f', '#ffd166', '#06d6a0', '#118ab2'][i % 4]} stroke={L} strokeWidth={2.5} transform={`rotate(${Math.sin(f / 10 + i) * 4} ${x + 15} ${y})`} />;
        })}
        <rect x="-20" y="1180" width="1120" height="760" fill="#e9dcc0" stroke={L} strokeWidth={5} />
        {Array.from({ length: 30 }).map((_, i) => <rect key={i} x={(i % 6) * 190 + ((Math.floor(i / 6) % 2) * 95) - 40} y={1200 + Math.floor(i / 6) * 150} width={170} height={130} rx={10} fill="none" stroke="#cbb994" strokeWidth={4} />)}
      </g>
    );
  } else if (lugar === 'ciudad') {
    escena = (
      <g>
        <Cielo arriba="#6cc3f0" abajo="#dff3ff" />
        <Nubes f={f} n={3} />
        {Array.from({ length: 8 }).map((_, i) => {
          const w = 130 + azar(i) * 80;
          const h = 380 + azar(i + 4) * 420;
          const x = i * 140 - 40;
          const c = ['#a5b4c4', '#8fa3b8', '#b8c6d4', '#97abc0'][i % 4];
          return (
            <g key={i}>
              <rect x={x} y={1200 - h} width={w} height={h} fill={c} stroke={L} strokeWidth={5} />
              {Array.from({ length: Math.floor(h / 70) }).map((_, j) => <rect key={j} x={x + 18} y={1200 - h + 24 + j * 70} width={w - 36} height={30} fill={(i + j + Math.floor(f / 45)) % 5 ? '#e7f5ff' : '#ffe066'} stroke={L} strokeWidth={3} />)}
            </g>
          );
        })}
        <rect x="-20" y="1200" width="1120" height="90" fill="#c9ccd1" stroke={L} strokeWidth={5} />
        <rect x="-20" y="1290" width="1120" height="660" fill="#5c6370" stroke={L} strokeWidth={5} />
        {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={((i * 260 - f * 2) % 1300) - 100} y={1590} width={140} height={18} fill="#fff" />)}
      </g>
    );
  } else if (lugar === 'salon') {
    escena = (
      <g>
        <rect width="1080" height="2420" fill="#f6e7c8" />
        <rect x="90" y="330" width="900" height="520" rx="14" fill="#2f5d50" stroke="#8a5a35" strokeWidth="26" />
        <path d={`M 160 460 q 120 -60 240 0 t 240 0`} fill="none" stroke="#ffffffaa" strokeWidth="8" strokeLinecap="round" />
        <rect x="-20" y="1180" width="1120" height="1250" fill="#c99a66" stroke={L} strokeWidth={5} />
        {Array.from({ length: 8 }).map((_, i) => <path key={i} d={`M -20 ${1180 + i * 100} L 1100 ${1180 + i * 100}`} stroke="#a87b4d" strokeWidth={4} />)}
        <circle cx="900" cy="230" r="70" fill="#fff" stroke={L} strokeWidth={6} />
        <path d={`M 900 230 L ${900 + Math.cos(f / 30) * 45} ${230 + Math.sin(f / 30) * 45} M 900 230 L 900 190`} stroke={L} strokeWidth={6} strokeLinecap="round" />
      </g>
    );
  } else if (lugar === 'cocina') {
    // cocina con ventana, alacenas, estufa con olla que echa vapor, horno prendido y refri (antes eran 2 rectángulos naranjas)
    const puerta = (x: number, y: number, w: number, h: number, color: string, k: string) => (
      <g key={k}>
        <rect x={x} y={y} width={w} height={h} rx="10" fill={color} stroke={L} strokeWidth={6} />
        <rect x={x + 22} y={y + 22} width={w - 44} height={h - 44} rx="8" fill="none" stroke="#00000022" strokeWidth={5} />
        <circle cx={x + w / 2} cy={y + h - 40} r="11" fill="#ffd166" stroke={L} strokeWidth={4} />
      </g>
    );
    escena = (
      <g>
        <rect width="1080" height="2420" fill="#e9f5ec" />
        {Array.from({ length: 30 }).map((_, i) => <rect key={i} x={(i % 10) * 108} y={720 + Math.floor(i / 10) * 64} width={108} height={64} fill={(i + Math.floor(i / 10)) % 2 ? '#d7eedd' : 'none'} stroke="#c7e3cf" strokeWidth={3} />)}
        {/* ventana con cielo y cortinas */}
        <rect x="420" y="250" width="240" height="330" rx="10" fill="#9ad8f7" stroke={L} strokeWidth={6} />
        <circle cx={600 + Math.sin(f / 60) * 4} cy="320" r="34" fill="#ffd84d" stroke={L} strokeWidth={4} />
        <path d="M 540 250 L 540 580 M 420 415 L 660 415" stroke={L} strokeWidth={6} />
        <path d={`M 400 240 Q ${445 + Math.sin(f / 25) * 6} 420 420 600 L 400 600 Z`} fill="#ff8fab" stroke={L} strokeWidth={5} />
        <path d={`M 680 240 Q ${635 - Math.sin(f / 25) * 6} 420 660 600 L 680 600 Z`} fill="#ff8fab" stroke={L} strokeWidth={5} />
        {/* alacenas */}
        {puerta(20, 230, 180, 360, '#f4a261', 'a1')}{puerta(200, 230, 180, 360, '#f4a261', 'a2')}
        {puerta(700, 230, 180, 360, '#f4a261', 'a3')}{puerta(880, 230, 180, 360, '#f4a261', 'a4')}
        {/* reloj */}
        <circle cx="540" cy="160" r="52" fill="#fff" stroke={L} strokeWidth={6} />
        <path d={`M 540 160 L ${540 + Math.cos(f / 30) * 34} ${160 + Math.sin(f / 30) * 34} M 540 160 L 540 128`} stroke={L} strokeWidth={5} strokeLinecap="round" />
        {/* barra, estufa, refri y piso más arriba: los pies quedan sobre el piso, no en la orilla de la barra (antes parecía que flotaban) */}
        <g transform="translate(0 -170)">
        {/* refri */}
        <rect x="830" y="770" width="230" height="680" rx="22" fill="#f8f9fa" stroke={L} strokeWidth={6} />
        <path d="M 830 1000 L 1060 1000" stroke={L} strokeWidth={6} />
        <rect x="850" y="840" width="14" height="110" rx="7" fill="#adb5bd" stroke={L} strokeWidth={3} />
        <rect x="850" y="1040" width="14" height="150" rx="7" fill="#adb5bd" stroke={L} strokeWidth={3} />
        <circle cx="960" cy="1080" r="16" fill="#e63946" stroke={L} strokeWidth={3} />
        <rect x="920" y="880" width="60" height="44" rx="4" fill="#ffd166" stroke={L} strokeWidth={3} transform="rotate(-6 950 902)" />
        {/* barra con cajones */}
        <rect x="-20" y="1080" width="850" height="70" fill="#e5e5e5" stroke={L} strokeWidth={6} />
        <rect x="-20" y="1150" width="850" height="300" fill="#e76f51" stroke={L} strokeWidth={6} />
        {[420, 620].map((x) => <g key={x}><rect x={x} y="1175" width="180" height="250" rx="8" fill="none" stroke="#00000033" strokeWidth={5} /><circle cx={x + 90} cy="1200" r="9" fill="#ffd166" stroke={L} strokeWidth={3} /></g>)}
        {/* estufa con horno prendido */}
        <rect x="60" y="1150" width="320" height="300" rx="10" fill="#495057" stroke={L} strokeWidth={6} />
        <rect x="95" y="1215" width="250" height="150" rx="10" fill={`rgb(255, ${150 + Math.sin(f / 9) * 30}, 60)`} stroke={L} strokeWidth={5} />
        <path d="M 95 1200 L 345 1200" stroke="#adb5bd" strokeWidth={10} strokeLinecap="round" />
        {[120, 220, 320].map((x) => <circle key={x} cx={x} cy="1172" r="9" fill="#e5e5e5" stroke={L} strokeWidth={3} />)}
        <ellipse cx="140" cy="1080" rx="60" ry="10" fill="#343a40" stroke={L} strokeWidth={4} />
        <ellipse cx="300" cy="1080" rx="60" ry="10" fill="#343a40" stroke={L} strokeWidth={4} />
        <path d="M 240 990 L 360 990 L 350 1075 L 250 1075 Z" fill="#8ecae6" stroke={L} strokeWidth={5} />
        <path d="M 225 990 L 375 990" stroke={L} strokeWidth={8} strokeLinecap="round" />
        {[0, 1, 2].map((i) => { const v = (f * 1.2 + i * 22) % 66; return <path key={i} d={`M ${280 + i * 20} ${975 - v * 2.2} q 12 -18 0 -36 q -12 -18 0 -36`} fill="none" stroke="#ffffff" strokeWidth={8} strokeLinecap="round" opacity={1 - v / 66} />; })}
        {/* piso */}
        <rect x="-20" y="1450" width="1120" height="1150" fill="#f1e3c8" stroke={L} strokeWidth={6} />
        {Array.from({ length: 64 }).map((_, i) => <rect key={i} x={(i % 8) * 140} y={1450 + Math.floor(i / 8) * 140} width={140} height={140} fill={(i + Math.floor(i / 8)) % 2 ? '#e8d2ab' : 'none'} />)}
        </g>
      </g>
    );
  } else if (lugar === 'playa') {
    // playa viva (7 dic, Marcelo: "se ve muy vacía, solo figuras"): sol con rayos, nubes, gaviotas, palmeras, espuma que va y viene,
    // arena mojada, sombrilla, toalla, conchas y estrellas de mar
    const ola = Math.sin(f / 24);
    escena = (
      <g>
        <Cielo arriba="#48b8f0" abajo="#bfe9ff" sol={false} />
        <SolRayos x={830} y={260} f={f} />
        <Nubes f={f} n={4} />
        <Gaviotas f={f} />
        <path d="M -20 1000 Q 160 930 330 990 Q 470 940 600 1000 L 600 1010 L -20 1010 Z" fill="#7aa6c9" stroke={L} strokeWidth={4} opacity={0.7} />
        <Mar f={f} y={1000} h={250} />
        <path d="M -20 1230 Q 540 1170 1100 1240 L 1100 2420 L -20 2420 Z" fill="#f6d98b" stroke={L} strokeWidth={5} />
        <path d={`M -20 ${1236 + ola * 18} Q 270 ${1200 + ola * 22} 540 ${1222 + ola * 16} T 1100 ${1238 + ola * 18} L 1100 ${1290 + ola * 18} Q 540 ${1270 + ola * 14} -20 ${1296 + ola * 18} Z`} fill="#e3c372" />
        <path d={`M -20 ${1232 + ola * 18} Q 140 ${1214 + ola * 22} 270 ${1226 + ola * 20} Q 400 ${1204 + ola * 22} 540 ${1220 + ola * 16} Q 700 ${1206 + ola * 20} 830 ${1226 + ola * 18} Q 960 ${1214 + ola * 20} 1100 ${1234 + ola * 18}`} fill="none" stroke="#ffffff" strokeWidth={14} strokeLinecap="round" />
        {Array.from({ length: 9 }).map((_, i) => <circle key={i} cx={60 + i * 120 + Math.sin(f / 10 + i) * 8} cy={1238 + ola * 18 + (i % 2) * 8} r={8} fill="#fff" stroke={L} strokeWidth={2} />)}
        <Palmera x={90} y={1330} e={1.15} f={f} />
        <Palmera x={1010} y={1300} e={0.95} f={f + 40} />
        <g transform="translate(760 1320)">
          <path d="M 0 0 L 8 -250" stroke={L} strokeWidth={8} />
          <path d="M -150 -230 Q 8 -340 166 -230 Z" fill="#ef476f" stroke={L} strokeWidth={5} strokeLinejoin="round" />
          <path d="M -150 -230 Q -70 -300 8 -258 Q 90 -300 166 -230" fill="#fff" stroke={L} strokeWidth={4} opacity={0.9} />
        </g>
        <rect x="560" y="1340" width="240" height="70" rx="12" fill="#06d6a0" stroke={L} strokeWidth={5} transform="rotate(-4 680 1375)" />
        {[[200, 1620, '#ff8fa3'], [880, 1700, '#ffd166'], [460, 1800, '#ff8fa3']].map(([x, y, c], i) => (
          <path key={i} transform={`translate(${x} ${y}) scale(1.2)`} d="M 0 -24 L 7 -8 L 24 -7 L 11 4 L 15 22 L 0 12 L -15 22 L -11 4 L -24 -7 L -7 -8 Z" fill={c as string} stroke={L} strokeWidth={3} strokeLinejoin="round" />
        ))}
        {[[330, 1560], [640, 1680], [960, 1560]].map(([x, y], i) => <path key={`c${i}`} transform={`translate(${x} ${y})`} d="M -16 6 Q 0 -22 16 6 Z" fill="#fff4e0" stroke={L} strokeWidth={3} />)}
      </g>
    );
  } else if (lugar === 'muelle') {
    // muelle de madera sobre el mar; hora "noche" = cielo con estrellas (luna solo si hora es "noche" y no pide sinLuna vía lejos)
    const noche = hora === 'noche';
    escena = (
      <g>
        <Cielo arriba={noche ? '#0f1b3d' : '#48b8f0'} abajo={noche ? '#2b3f7a' : '#bfe9ff'} sol={false} />
        {noche ? <Estrellas f={f} /> : <SolRayos x={830} y={260} f={f} />}
        {noche ? null : <Nubes f={f} n={3} />}
        <Mar f={f} y={900} h={700} color={noche ? '#1d3a78' : '#2f9ee0'} oscuro={noche ? '#152a5a' : '#1f7fbf'} />
        {/* faroles */}
        {[160, 920].map((x, i) => (
          <g key={i}>
            <rect x={x - 10} y={820} width={20} height={480} fill="#7a4b26" stroke={L} strokeWidth={5} />
            <rect x={x - 32} y={760} width={64} height={80} rx={8} fill={noche ? '#ffd166' : '#fff4c2'} stroke={L} strokeWidth={5} />
            {noche ? <circle cx={x} cy={800} r={90 + Math.sin(f / 10 + i) * 6} fill="#ffd16633" /> : null}
          </g>
        ))}
        {/* tablones en perspectiva */}
        <path d="M 330 1000 L 750 1000 L 1180 2420 L -100 2420 Z" fill="#b5835a" stroke={L} strokeWidth={6} />
        {Array.from({ length: 12 }).map((_, i) => { const t = Math.pow(i / 12, 1.7); const y = 1000 + t * 1420; return <path key={i} d={`M ${330 - t * 430} ${y} L ${750 + t * 430} ${y}`} stroke="#8a5a35" strokeWidth={5} />; })}
        {/* barandal */}
        <path d="M 300 1000 L -60 1900 M 780 1000 L 1140 1900" stroke="#6d3f24" strokeWidth={16} strokeLinecap="round" />
        {/* lanchita que se mece */}
        <g transform={`translate(${620 + Math.sin(f / 40) * 30} ${960 + Math.sin(f / 15) * 6})`}>
          <path d="M -90 0 L 90 0 L 60 40 L -60 40 Z" fill="#e76f51" stroke={L} strokeWidth={5} strokeLinejoin="round" />
        </g>
      </g>
    );
  } else if (lugar === 'azotea') {
    // azotea mexicana: tinaco negro en su base, tendedero con ropa, macetas, otras casas y cielo con sol
    escena = (
      <g>
        <Cielo arriba="#5ec4f5" abajo="#d6f1ff" sol={false} />
        <SolRayos x={860} y={250} f={f} />
        <Nubes f={f} n={3} />
        {[[-20, 1050, 300, 260, '#f4a261'], [250, 1000, 260, 320, '#e9c46a'], [800, 1030, 320, 280, '#90be6d']].map(([x, y, w, h, c], i) => (
          <g key={i}><rect x={x as number} y={(y as number) - (h as number) + 300} width={w as number} height={h as number} fill={c as string} stroke={L} strokeWidth={5} />
            {[0, 1].map((k) => <rect key={k} x={(x as number) + 40 + k * 110} y={(y as number) - (h as number) + 340} width={60} height={60} fill="#bfe3ff" stroke={L} strokeWidth={4} />)}</g>
        ))}
        {/* tinaco */}
        <g transform="translate(820 1180)">
          <rect x={-120} y={-30} width={240} height={30} fill="#9aa0a6" stroke={L} strokeWidth={5} />
          <rect x={-100} y={-50} width={20} height={50} fill="#6c757d" /><rect x={80} y={-50} width={20} height={50} fill="#6c757d" />
          <path d="M -110 -60 L -110 -330 Q -110 -380 0 -385 Q 110 -380 110 -330 L 110 -60 Z" fill="#2b2d31" stroke={L} strokeWidth={6} />
          {[-280, -200, -130].map((y) => <path key={y} d={`M -110 ${y} L 110 ${y}`} stroke="#3d4046" strokeWidth={8} />)}
          <ellipse cx={0} cy={-385} rx={50} ry={14} fill="#3d4046" stroke={L} strokeWidth={4} />
          <path d="M 110 -100 L 170 -100 L 170 60" fill="none" stroke="#adb5bd" strokeWidth={14} />
        </g>
        {/* piso de la azotea con impermeabilizante rojo y pretil */}
        <rect x="-20" y="1180" width="1120" height="1300" fill="#c8553d" stroke={L} strokeWidth={6} />
        {Array.from({ length: 10 }).map((_, i) => <path key={i} d={`M -20 ${1260 + i * 90} L 1100 ${1260 + i * 90}`} stroke="#b04a34" strokeWidth={4} />)}
        <rect x="-20" y="1140" width="1120" height="60" fill="#e9e3d6" stroke={L} strokeWidth={5} />
        {/* tendedero */}
        <path d="M 40 760 L 40 1150 M 560 760 L 560 1150" stroke="#6c757d" strokeWidth={10} />
        <path d={`M 40 780 Q 300 ${830 + Math.sin(f / 20) * 6} 560 780`} fill="none" stroke={L} strokeWidth={4} />
        {[[110, '#ef476f'], [230, '#118ab2'], [360, '#ffd166'], [470, '#06d6a0']].map(([x, c], i) => (
          <rect key={i} x={(x as number) - 40} y={800 + Math.sin(i) * 6} width={80} height={110 - i * 10} fill={c as string} stroke={L} strokeWidth={4} transform={`rotate(${Math.sin(f / 18 + i) * 4} ${x} 800)`} />
        ))}
        {/* macetas */}
        {[[120, 1330], [960, 1360]].map(([x, y], i) => (
          <g key={`m${i}`} transform={`translate(${x} ${y})`}>
            <path d="M -50 0 L 50 0 L 38 80 L -38 80 Z" fill="#d77a3c" stroke={L} strokeWidth={5} />
            {[-30, 0, 30].map((a) => <ellipse key={a} cx={a * 0.8} cy={-40} rx={22} ry={50} transform={`rotate(${a + Math.sin(f / 25) * 3})`} fill="#3fa34d" stroke={L} strokeWidth={4} />)}
          </g>
        ))}
      </g>
    );
  } else if (lugar === 'cabina') {
    // cabina de avión: parabrisas con cielo y nubes que pasan, tablero con relojes que se mueven, palancas
    escena = (
      <g>
        <rect width="1080" height="2420" fill="#2b2d42" />
        <path d="M 40 160 L 1040 160 L 980 760 L 100 760 Z" fill="#7cc6f2" stroke={L} strokeWidth={10} strokeLinejoin="round" />
        <clipPath id="parabrisas"><path d="M 40 160 L 1040 160 L 980 760 L 100 760 Z" /></clipPath>
        <g clipPath="url(#parabrisas)">
          <rect x="0" y="560" width="1080" height="220" fill="#ffffff" opacity={0.85} />
          {Array.from({ length: 5 }).map((_, i) => { const x = 1200 - ((f * (3 + i) + i * 300) % 1500); return <ellipse key={i} cx={x} cy={300 + i * 80} rx={120 - i * 10} ry={34} fill="#fff" stroke={L} strokeWidth={4} />; })}
          <SolRayos x={860} y={260} r={50} f={f} />
        </g>
        <path d="M 540 160 L 540 760" stroke="#2b2d42" strokeWidth={30} />
        {/* tablero */}
        <path d="M -20 760 L 1100 760 L 1100 1220 L -20 1220 Z" fill="#40434e" stroke={L} strokeWidth={8} />
        {Array.from({ length: 8 }).map((_, i) => { const x = 120 + (i % 4) * 280; const y = 880 + Math.floor(i / 4) * 210; const a = Math.sin(f / (20 + i * 5) + i) * 60; return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <circle r={78} fill="#111" stroke="#adb5bd" strokeWidth={8} />
            {i % 3 === 1 ? <><rect x={-60} y={-60} width={120} height={60} fill="#4ea8de" /><rect x={-60} y={0} width={120} height={60} fill="#a0703f" /><path transform={`rotate(${a / 6})`} d="M -60 0 L 60 0" stroke="#fff" strokeWidth={6} /></>
              : <path transform={`rotate(${a})`} d="M 0 0 L 0 -60" stroke="#ffd166" strokeWidth={8} strokeLinecap="round" />}
            <circle r={8} fill="#adb5bd" />
          </g>
        ); })}
        {Array.from({ length: 14 }).map((_, i) => <circle key={`l${i}`} cx={90 + i * 66} cy={1180} r={10} fill={(Math.floor(f / 15) + i) % 4 === 0 ? '#06d6a0' : '#555'} />)}
        <rect x="-20" y="1220" width="1120" height="1200" fill="#353845" stroke={L} strokeWidth={6} />
        <rect x="490" y="1240" width="100" height="220" rx="16" fill="#6c757d" stroke={L} strokeWidth={6} />
        {[510, 550].map((x) => <rect key={x} x={x} y={1180 + Math.sin(f / 30) * 8} width={24} height={110} rx={10} fill="#e63946" stroke={L} strokeWidth={4} />)}
      </g>
    );
  } else if (lugar === 'cubierta') {
    // cubierta de un velero: mástil, vela que se infla, cuerdas, timón que gira, barriles y mar al fondo
    const infla = Math.sin(f / 30) * 14;
    escena = (
      <g>
        <Cielo arriba="#48b8f0" abajo="#bfe9ff" sol={false} />
        <SolRayos x={880} y={230} f={f} r={70} />
        <Nubes f={f} n={3} />
        <Gaviotas f={f} n={2} />
        <g transform={`rotate(${Math.sin(f / 35) * 1.5} 540 1300)`}>
          <Mar f={f} y={930} h={330} />
          <rect x="500" y="140" width="40" height="1160" fill="#8a5a35" stroke={L} strokeWidth={6} />
          <path d={`M 540 200 Q ${780 + infla} 520 540 900 Z`} fill="#fffaf0" stroke={L} strokeWidth={6} strokeLinejoin="round" />
          <path d={`M 500 260 Q ${330 - infla} 560 500 880 Z`} fill="#f1e9d8" stroke={L} strokeWidth={6} strokeLinejoin="round" />
          {[[540, 150, 1060, 1180], [500, 150, 20, 1180], [540, 400, 980, 1180]].map(([x1, y1, x2, y2], i) => <path key={i} d={`M ${x1} ${y1} L ${x2} ${y2}`} stroke="#5a3d22" strokeWidth={4} />)}
          {/* barandal y cubierta */}
          <rect x="-20" y="1160" width="1120" height="40" fill="#6d3f24" stroke={L} strokeWidth={5} />
          {Array.from({ length: 12 }).map((_, i) => <rect key={i} x={i * 96} y={1200} width={16} height={100} fill="#6d3f24" stroke={L} strokeWidth={3} />)}
          <rect x="-20" y="1290" width="1120" height="1200" fill="#c48a52" stroke={L} strokeWidth={6} />
          {Array.from({ length: 12 }).map((_, i) => <path key={i} d={`M -20 ${1290 + i * 80} L 1100 ${1290 + i * 80}`} stroke="#a87445" strokeWidth={5} />)}
          {/* timón */}
          <g transform={`translate(880 1240) rotate(${Math.sin(f / 40) * 25})`}>
            <circle r={110} fill="none" stroke="#7a4b26" strokeWidth={22} />
            {Array.from({ length: 8 }).map((_, i) => <path key={i} transform={`rotate(${i * 45})`} d="M 0 0 L 0 -150" stroke="#7a4b26" strokeWidth={16} strokeLinecap="round" />)}
            <circle r={26} fill="#a0703f" stroke={L} strokeWidth={5} />
          </g>
          {/* barriles y rollo de cuerda */}
          {[[110, 1420], [230, 1440]].map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}><rect x={-60} y={-140} width={120} height={140} rx={30} fill="#a0703f" stroke={L} strokeWidth={5} />
              {[-110, -30].map((yy) => <path key={yy} d={`M -60 ${yy} L 60 ${yy}`} stroke="#5a3d22" strokeWidth={8} />)}</g>
          ))}
          <g transform="translate(420 1560)">{[0, 1, 2].map((k) => <ellipse key={k} cx={0} cy={-k * 14} rx={90 - k * 10} ry={26} fill="none" stroke="#d9b47a" strokeWidth={14} />)}</g>
        </g>
      </g>
    );
  } else if (lugar === 'faro') {
    // faro en un acantilado con olas que pegan en las rocas
    escena = (
      <g>
        <Cielo arriba="#48b8f0" abajo="#d6f1ff" sol={false} />
        <SolRayos x={180} y={260} f={f} r={70} />
        <Nubes f={f} n={3} />
        <Gaviotas f={f} />
        <Mar f={f} y={1000} h={900} />
        <path d="M 520 2420 L 520 1180 Q 600 1060 760 1050 L 1100 1040 L 1100 2420 Z" fill="#8d8d8d" stroke={L} strokeWidth={6} />
        <path d="M 560 1150 Q 700 1080 1100 1070 L 1100 1110 Q 760 1120 600 1190 Z" fill="#6fbf4a" stroke={L} strokeWidth={5} />
        <g transform="translate(840 1060)">
          <path d="M -70 0 L -50 -560 L 50 -560 L 70 0 Z" fill="#fff" stroke={L} strokeWidth={6} />
          {[-120, -280, -440].map((y) => <path key={y} d={`M ${-66 + (-y / 560) * 16} ${y} L ${66 - (-y / 560) * 16} ${y} L ${64 - (-(y - 70) / 560) * 16} ${y - 70} L ${-64 + (-(y - 70) / 560) * 16} ${y - 70} Z`} fill="#e63946" />)}
          <rect x={-60} y={-660} width={120} height={100} fill="#ffd166" stroke={L} strokeWidth={6} />
          <path d="M -80 -660 L 0 -740 L 80 -660 Z" fill="#e63946" stroke={L} strokeWidth={6} strokeLinejoin="round" />
          <path transform={`rotate(${Math.sin(f / 20) * 35} 0 -610)`} d="M 0 -610 L -520 -700 L -520 -520 Z" fill="#fff3b0" opacity={0.45} />
        </g>
        {[0, 1, 2].map((i) => { const t = ((f + i * 25) % 75) / 75; return <circle key={i} cx={560 + i * 30} cy={1200 - t * 120} r={20 + t * 40} fill="#fff" opacity={1 - t} />; })}
        {/* mirador de pasto en primer plano: donde se para el personaje (sin esto flotaba sobre el mar) */}
        <path d="M -20 1390 Q 300 1340 640 1380 Q 880 1400 1100 1370 L 1100 2420 L -20 2420 Z" fill="#6fbf4a" stroke={L} strokeWidth={6} />
        <path d="M -20 1470 Q 420 1430 1100 1460 L 1100 2420 L -20 2420 Z" fill="#5cab3c" />
        {[80, 300, 560, 840].map((x, i) => <path key={i} d={`M ${x} ${1700 + (i % 2) * 90} l -8 -22 M ${x} ${1700 + (i % 2) * 90} l 0 -28 M ${x} ${1700 + (i % 2) * 90} l 8 -22`} stroke="#3d8a2a" strokeWidth={5} strokeLinecap="round" />)}
        <path d="M 40 1385 L 40 1300 M 260 1365 L 260 1280 M 40 1310 L 260 1290" stroke="#8a5a35" strokeWidth={10} strokeLinecap="round" />
      </g>
    );
  } else if (lugar === 'recamara') {
    // recámara: de noche (cama al centro para "acostado", ventana con luna) o de día (hora: "dia": pared azul clara y sol)
    const dia = hora === 'dia';
    escena = (
      <g>
        <rect width="1080" height="2420" fill={dia ? '#a8c5e6' : '#4a4e8c'} />
        {Array.from({ length: 12 }).map((_, i) => <path key={i} d={`M ${i * 96} 0 L ${i * 96} 1150`} stroke={dia ? '#b9d2ee' : '#555a9c'} strokeWidth={22} />)}
        <rect x="600" y="230" width="340" height="380" rx="12" fill={dia ? '#9ad8f7' : '#1c2452'} stroke={L} strokeWidth={8} />
        {dia ? null : Array.from({ length: 10 }).map((_, i) => <circle key={i} cx={630 + azar(i) * 280} cy={260 + azar(i + 5) * 320} r={3} fill="#fff" opacity={0.5 + 0.5 * ((Math.sin(f / 9 + i) + 1) / 2)} />)}
        <circle cx="850" cy="330" r="48" fill={dia ? '#ffd84d' : '#fff4c2'} stroke={L} strokeWidth={5} />
        <path d="M 770 230 L 770 610 M 600 420 L 940 420" stroke={L} strokeWidth={8} />
        <path d="M 580 220 Q 620 420 590 640 L 560 640 L 560 220 Z" fill="#e76f51" stroke={L} strokeWidth={5} />
        <path d="M 960 220 Q 920 420 950 640 L 980 640 L 980 220 Z" fill="#e76f51" stroke={L} strokeWidth={5} />
        <rect x="-20" y="1150" width="1120" height="1300" fill="#8d5a3b" stroke={L} strokeWidth={6} />
        {Array.from({ length: 9 }).map((_, i) => <path key={i} d={`M -20 ${1150 + i * 90} L 1100 ${1150 + i * 90}`} stroke="#77482e" strokeWidth={5} />)}
        {/* buró y lámpara */}
        <rect x="40" y="900" width="150" height="250" rx="10" fill="#b5835a" stroke={L} strokeWidth={6} />
        <path d="M 70 900 L 160 900 L 140 800 L 90 800 Z" fill="#ffd166" stroke={L} strokeWidth={5} />
        <circle cx="115" cy="840" r={60 + Math.sin(f / 12) * 3} fill="#ffd16633" />
        {/* cama: cabecera a la izquierda, colchón */}
        <rect x="200" y="860" width="70" height="420" rx="20" fill="#6d3f24" stroke={L} strokeWidth={6} />
        <rect x="240" y="1080" width="780" height="110" rx="30" fill="#f8f9fa" stroke={L} strokeWidth={6} />
        <rect x="250" y="1190" width="770" height="100" fill="#8b5e3c" stroke={L} strokeWidth={6} />
        <rect x="990" y="1000" width="50" height="290" rx="16" fill="#6d3f24" stroke={L} strokeWidth={6} />
      </g>
    );
  } else if (lugar === 'puente') {
    // puente de piedra de noche sobre un río: los personajes caminan sobre la calzada; arcos con agua debajo, faroles
    const piedra = '#8a8fa8', piedraO = '#5f6480';
    escena = (
      <g>
        <Cielo arriba="#0b1233" abajo="#2b3a78" sol={false} />
        {Array.from({ length: 46 }).map((_, i) => <circle key={i} cx={azar(i) * 1080} cy={azar(i + 3) * 820} r={2.5 + (i % 3)} fill="#fff" opacity={0.35 + 0.6 * ((Math.sin(f / 10 + i) + 1) / 2)} />)}
        <circle cx="830" cy="250" r="78" fill="#fff4c2" stroke={L} strokeWidth={5} />
        <circle cx="830" cy="250" r={130 + Math.sin(f / 18) * 6} fill="#fff4c222" />
        <path d="M -20 900 Q 200 760 420 880 T 820 840 T 1100 870 L 1100 1000 L -20 1000 Z" fill="#1a2350" stroke={L} strokeWidth={5} />
        <Mar f={f} y={980} h={1440} color="#1d3a78" oscuro="#132a5c" />
        {[0, 1, 2].map((i) => <path key={i} d={`M ${200 + i * 340 + Math.sin(f / 20 + i) * 20} ${1060 + i * 18} l 60 0`} stroke="#fff4c2" strokeWidth={6} strokeLinecap="round" opacity={0.5} />)}
        {/* barandal de piedra atrás */}
        <rect x="-20" y="1040" width="1120" height="70" fill={piedraO} stroke={L} strokeWidth={5} />
        {Array.from({ length: 12 }).map((_, i) => <rect key={i} x={-10 + i * 96} y={1040} width={88} height={34} fill={piedra} stroke={L} strokeWidth={4} rx={4} />)}
        {/* calzada */}
        <rect x="-20" y="1110" width="1120" height="190" fill="#a9a08a" stroke={L} strokeWidth={5} />
        {Array.from({ length: 30 }).map((_, i) => <rect key={i} x={(i % 10) * 112 - 20 + (Math.floor(i / 10) % 2) * 56} y={1130 + Math.floor(i / 10) * 55} width={100} height={44} rx={8} fill="#bdb49c" stroke="#8a8270" strokeWidth={3} />)}
        {/* frente del puente con arcos y el río debajo */}
        <rect x="-20" y="1300" width="1120" height="420" fill={piedra} stroke={L} strokeWidth={5} />
        {Array.from({ length: 14 }).map((_, i) => <rect key={i} x={(i % 7) * 160 - 20 + (Math.floor(i / 7) % 2) * 80} y={1300 + Math.floor(i / 7) * 46} width={150} height={40} fill={piedraO} opacity={0.35} />)}
        {[60, 540, 1020].map((cx, i) => (
          <g key={i}>
            <path d={`M ${cx - 190} 1720 L ${cx - 190} 1520 A 190 170 0 0 1 ${cx + 190} 1520 L ${cx + 190} 1720 Z`} fill="#132a5c" stroke={L} strokeWidth={6} />
            <path d={`M ${cx - 150} ${1640 + Math.sin(f / 12 + i) * 6} q 40 -16 80 0 q 40 16 80 0 q 40 -16 80 0`} fill="none" stroke="#ffffff88" strokeWidth={5} />
          </g>
        ))}
        <Mar f={f} y={1720} h={700} color="#1d3a78" oscuro="#132a5c" />
        {/* faroles */}
        {[90, 990].map((x, i) => (
          <g key={i}>
            <rect x={x - 10} y={880} width={20} height={240} fill="#2b2b3a" stroke={L} strokeWidth={4} />
            <rect x={x - 32} y={830} width={64} height={70} rx={10} fill="#ffd166" stroke={L} strokeWidth={5} />
            <circle cx={x} cy={865} r={110 + Math.sin(f / 9 + i) * 8} fill="#ffd16630" />
          </g>
        ))}
      </g>
    );
  } else if (lugar === 'bosque') {
    // bosque de pinos con niebla, troncos y hongos; luz que entra entre los árboles
    const pino = (x: number, y: number, e: number, c: string, k: string) => (
      <g key={k} transform={`translate(${x} ${y}) scale(${e}) rotate(${Math.sin(f / 50 + x) * 1.2})`}>
        <rect x={-16} y={-40} width={32} height={120} fill="#7a4a2a" stroke={L} strokeWidth={5} />
        {[0, 1, 2].map((j) => <path key={j} d={`M ${-150 + j * 30} ${-40 - j * 120} L 0 ${-260 - j * 120} L ${150 - j * 30} ${-40 - j * 120} Z`} fill={c} stroke={L} strokeWidth={6} strokeLinejoin="round" />)}
      </g>
    );
    escena = (
      <g>
        <rect width="1080" height="1300" fill="#bfe3d0" />
        <path d="M 300 0 L 520 0 L 760 1200 L 420 1200 Z" fill="#fffbe0" opacity={0.35 + 0.05 * Math.sin(f / 40)} />
        {[0, 1, 2, 3, 4, 5].map((i) => pino(-40 + i * 220, 1000, 0.75, '#6fae8a', `l${i}`))}
        <rect x="-20" y={900} width="1120" height="200" fill="#e9f5ee" opacity={0.55} />
        {[0, 1, 2, 3].map((i) => pino(30 + i * 340 + (i % 2) * 40, 1220, 1.05, i % 2 ? '#2f8f5b' : '#3aa36a', `c${i}`))}
        <rect x="-20" y="1200" width="1120" height="760" fill="#5c8a3a" stroke={L} strokeWidth={5} />
        <path d="M -20 1240 Q 270 1210 540 1240 T 1100 1240" fill="none" stroke="#4a7530" strokeWidth={8} />
        {[[150, 1290], [880, 1310]].map(([x, y], i) => (
          <g key={i}><rect x={x - 8} y={y - 10} width={16} height={34} rx={6} fill="#f6efe0" stroke={L} strokeWidth={4} />
            <path d={`M ${x - 34} ${y - 6} Q ${x} ${y - 52} ${x + 34} ${y - 6} Z`} fill="#e63946" stroke={L} strokeWidth={4} />
            <circle cx={x - 10} cy={y - 22} r={5} fill="#fff" /><circle cx={x + 12} cy={y - 16} r={4} fill="#fff" /></g>
        ))}
        {Array.from({ length: 6 }).map((_, i) => <circle key={i} cx={(i * 190 + f * 0.6) % 1100} cy={500 + 300 * azar(i + 3) + Math.sin(f / 20 + i) * 20} r={4} fill="#fffbe0" opacity={0.7} />)}
      </g>
    );
  } else if (lugar === 'desierto') {
    // dunas, cactus, sol fuerte y aire que tiembla
    const cactus = (x: number, y: number, e: number, k: string) => (
      <g key={k} transform={`translate(${x} ${y}) scale(${e})`}>
        <rect x={-28} y={-260} width={56} height={260} rx={28} fill="#4caf50" stroke={L} strokeWidth={6} />
        <path d="M -28 -130 L -80 -130 Q -96 -130 -96 -150 L -96 -200" fill="none" stroke={L} strokeWidth={46} strokeLinecap="round" />
        <path d="M -28 -130 L -80 -130 Q -96 -130 -96 -150 L -96 -200" fill="none" stroke="#4caf50" strokeWidth={34} strokeLinecap="round" />
        <path d="M 28 -170 L 70 -170 Q 86 -170 86 -190 L 86 -230" fill="none" stroke={L} strokeWidth={46} strokeLinecap="round" />
        <path d="M 28 -170 L 70 -170 Q 86 -170 86 -190 L 86 -230" fill="none" stroke="#4caf50" strokeWidth={34} strokeLinecap="round" />
      </g>
    );
    escena = (
      <g>
        <Cielo arriba="#ffb35c" abajo="#ffe8b8" sol={false} />
        <SolRayos x={820} y={300} r={110} f={f} />
        <path d="M -20 1010 Q 250 880 520 1000 T 1100 960 L 1100 1300 L -20 1300 Z" fill="#f2c27b" stroke={L} strokeWidth={5} />
        <path d="M -20 1160 Q 300 1040 640 1150 T 1100 1110 L 1100 1960 L -20 1960 Z" fill="#e8a95a" stroke={L} strokeWidth={5} />
        {cactus(180, 1200, 0.9, 'a')}{cactus(900, 1250, 1.1, 'b')}{cactus(600, 1010, 0.45, 'c')}
        {[0, 1, 2].map((i) => <path key={i} d={`M ${200 + i * 300} ${1500 + i * 60} q 40 -${12 + Math.sin(f / 8 + i) * 6} 80 0 t 80 0`} fill="none" stroke="#fff6" strokeWidth={5} strokeLinecap="round" />)}
      </g>
    );
  } else if (lugar === 'nieve') {
    // montaña nevada con pinos blancos y copos que caen
    escena = (
      <g>
        <Cielo arriba="#8fc8f0" abajo="#e8f6ff" sol={false} />
        <path d="M -40 1100 L 300 520 L 520 820 L 760 430 L 1120 1100 Z" fill="#9db7cc" stroke={L} strokeWidth={6} strokeLinejoin="round" />
        <path d="M 300 520 L 380 650 L 330 640 L 290 700 L 240 620 Z M 760 430 L 850 590 L 790 570 L 750 640 L 700 540 Z" fill="#fff" stroke={L} strokeWidth={4} strokeLinejoin="round" />
        <rect x="-20" y="1100" width="1120" height="860" fill="#f4fbff" stroke={L} strokeWidth={5} />
        <path d="M -20 1180 Q 300 1120 620 1190 T 1100 1160" fill="none" stroke="#d3e8f5" strokeWidth={10} />
        {[[120, 1160, 0.8], [960, 1180, 1]].map(([x, y, e], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${e})`}>
            <rect x={-14} y={-30} width={28} height={70} fill="#7a4a2a" stroke={L} strokeWidth={5} />
            {[0, 1, 2].map((j) => <path key={j} d={`M ${-120 + j * 25} ${-30 - j * 95} L 0 ${-210 - j * 95} L ${120 - j * 25} ${-30 - j * 95} Z`} fill={j % 2 ? '#e9f6ff' : '#2f8f5b'} stroke={L} strokeWidth={5} strokeLinejoin="round" />)}
          </g>
        ))}
        {Array.from({ length: 40 }).map((_, i) => <circle key={i} cx={(azar(i) * 1100 + Math.sin(f / 25 + i) * 30) % 1100} cy={(azar(i + 50) * 1900 + f * (2 + azar(i + 9) * 2)) % 1900} r={4 + azar(i + 7) * 5} fill="#fff" stroke="#c9dceb" strokeWidth={1.5} />)}
      </g>
    );
  } else if (lugar === 'laboratorio') {
    // laboratorio: pizarra blanca, repisas con matraces que burbujean, mesa de trabajo
    const matraz = (x: number, y: number, c: string, k: string) => (
      <g key={k}>
        <path d={`M ${x - 14} ${y - 90} L ${x - 14} ${y - 50} L ${x - 50} ${y} L ${x + 50} ${y} L ${x + 14} ${y - 50} L ${x + 14} ${y - 90} Z`} fill="#e8f7ff" stroke={L} strokeWidth={5} strokeLinejoin="round" />
        <path d={`M ${x - 36} ${y - 18} L ${x + 36} ${y - 18} L ${x + 50} ${y} L ${x - 50} ${y} Z`} fill={c} />
        {[0, 1, 2].map((j) => <circle key={j} cx={x - 10 + j * 10} cy={y - 30 - ((f * 1.5 + j * 20) % 70)} r={4} fill={c} opacity={0.8} />)}
      </g>
    );
    escena = (
      <g>
        <rect width="1080" height="2420" fill="#e7eef5" />
        {Array.from({ length: 12 }).map((_, i) => <rect key={i} x={(i % 6) * 180} y={150 + Math.floor(i / 6) * 120} width={180} height={120} fill="none" stroke="#d3dde8" strokeWidth={3} />)}
        <rect x="300" y="330" width="480" height="300" rx="10" fill="#fff" stroke="#8d99a6" strokeWidth={14} />
        <path d="M 340 560 L 420 470 L 500 520 L 600 410 L 740 380" fill="none" stroke="#3a86ff" strokeWidth={8} strokeLinecap="round" />
        <rect x="20" y="720" width="260" height="18" fill="#b0bec5" stroke={L} strokeWidth={4} />
        <rect x="800" y="720" width="260" height="18" fill="#b0bec5" stroke={L} strokeWidth={4} />
        {matraz(90, 720, '#06d6a0', 'm1')}{matraz(210, 720, '#ef476f', 'm2')}{matraz(880, 720, '#ffd166', 'm3')}{matraz(1000, 720, '#118ab2', 'm4')}
        <rect x="-20" y="1180" width="1120" height="70" fill="#455a64" stroke={L} strokeWidth={5} />
        <rect x="-20" y="1250" width="1120" height="710" fill="#cfd8dc" stroke={L} strokeWidth={5} />
        {Array.from({ length: 7 }).map((_, i) => <path key={i} d={`M ${i * 180 - 20} 1250 L ${i * 180 - 20} 1960`} stroke="#b0bec5" strokeWidth={4} />)}
      </g>
    );
  } else if (lugar === 'oficina') {
    // oficina: ventanal con edificios, escritorio con monitor que dibuja una gráfica, planta y lámpara (sin palabras: sirve en es y en)
    const barras = Array.from({ length: 9 }).map((_, i) => 40 + 30 * Math.sin(i * 1.3 + 1) + i * 8);
    escena = (
      <g>
        <rect width="1080" height="2420" fill="#eef1f6" />
        <rect x="120" y="170" width="840" height="560" rx="10" fill="#8ecae6" stroke={L} strokeWidth={8} />
        {[[150, 420, 120], [290, 330, 150], [460, 390, 110], [590, 280, 140], [750, 360, 170]].map(([x, y, w], i) => (
          <g key={i}><rect x={x} y={y} width={w} height={730 - y} fill={['#577590', '#4d908e', '#43aa8b', '#277da1', '#5a6f8a'][i]} stroke={L} strokeWidth={4} />
            {Array.from({ length: 8 }).map((_, j) => <rect key={j} x={x + 15 + (j % 3) * (w / 3.2)} y={y + 20 + Math.floor(j / 3) * 55} width={w / 5} height={28} fill={(j + i + Math.floor(f / 40)) % 4 ? '#ffe8a3' : '#cfe3f0'} />)}</g>
        ))}
        <path d="M 540 170 L 540 730 M 120 450 L 960 450" stroke={L} strokeWidth={8} />
        <rect x="-20" y="1060" width="1120" height="40" fill="#c8b6a6" stroke={L} strokeWidth={5} />
        <rect x="300" y="800" width="480" height="270" rx="14" fill="#22303c" stroke={L} strokeWidth={8} />
        <rect x="320" y="820" width="440" height="230" rx="6" fill="#0d1b2a" />
        {barras.map((h, i) => <rect key={i} x={340 + i * 46} y={1030 - h * Math.min(1, (f - i * 4) / 30 + 0.2)} width={30} height={h * Math.min(1, (f - i * 4) / 30 + 0.2)} fill={i % 3 === 2 ? '#ef476f' : '#06d6a0'} />)}
        <rect x="520" y="1070" width="40" height="40" fill="#22303c" />
        <rect x="-20" y="1100" width="1120" height="150" fill="#8d6e63" stroke={L} strokeWidth={6} />
        <rect x="-20" y="1250" width="1120" height="710" fill="#d9d4cc" stroke={L} strokeWidth={5} />
        {Array.from({ length: 6 }).map((_, i) => <path key={i} d={`M ${i * 200} 1250 L ${i * 200 - 120} 1960`} stroke="#c9c2b8" strokeWidth={4} />)}
        <g transform={`translate(70 1060) rotate(${Math.sin(f / 40) * 2})`}><rect x="-40" y="0" width="80" height="90" rx="10" fill="#e76f51" stroke={L} strokeWidth={5} />
          {[-40, 0, 40].map((a, i) => <ellipse key={i} cx={a * 0.8} cy={-60 + Math.abs(a) * 0.4} rx="26" ry="70" fill="#52b788" stroke={L} strokeWidth={4} transform={`rotate(${a} 0 0)`} />)}</g>
        <path d="M 960 1100 L 960 900 L 1010 860" fill="none" stroke={L} strokeWidth={8} /><path d="M 980 840 L 1060 880 L 1030 920 Z" fill="#ffd166" stroke={L} strokeWidth={5} />
      </g>
    );
  } else if (lugar === 'bolsa') {
    // piso de remates: tablero grande con flechas y números que cambian, pantallas, sin nombres de empresas reales
    const filas = Array.from({ length: 6 }).map((_, i) => ({ sube: Math.sin(Math.floor(f / 45) + i * 2.1) > -0.2, v: (0.4 + Math.abs(Math.sin(i * 7.3 + Math.floor(f / 45))) * 8.6).toFixed(1) }));
    escena = (
      <g>
        <rect width="1080" height="2420" fill="#1b263b" />
        <rect x="60" y="140" width="960" height="620" rx="16" fill="#0b132b" stroke={L} strokeWidth={8} />
        {filas.map((r, i) => (
          <g key={i}>
            <rect x="90" y={170 + i * 95} width="900" height="80" rx="8" fill={i % 2 ? '#111d36' : '#0e1830'} />
            {Array.from({ length: 4 }).map((_, j) => <rect key={j} x={120 + j * 40} y={190 + i * 95} width="28" height="40" rx="4" fill="#3a506b" />)}
            <path d={r.sube ? `M 520 ${240 + i * 95} L 550 ${190 + i * 95} L 580 ${240 + i * 95} Z` : `M 520 ${190 + i * 95} L 550 ${240 + i * 95} L 580 ${190 + i * 95} Z`} fill={r.sube ? '#06d6a0' : '#ef476f'} />
            <text x="900" y={228 + i * 95} textAnchor="end" fontFamily="monospace" fontWeight="700" fontSize="52" fill={r.sube ? '#06d6a0' : '#ef476f'}>{r.sube ? '+' : '−'}{r.v}%</text>
          </g>
        ))}
        <rect x="0" y="780" width="1080" height="70" fill="#0b132b" />
        <g transform={`translate(${-((f * 4) % 540)} 0)`}>{Array.from({ length: 8 }).map((_, i) => <path key={i} d={`M ${i * 270 + 40} 830 l 30 -40 l 30 40 Z`} fill={i % 3 ? '#06d6a0' : '#ef476f'} transform={i % 3 ? '' : `rotate(180 ${i * 270 + 70} 810)`} />)}</g>
        {[90, 420, 750].map((x, i) => (
          <g key={x}><rect x={x} y="900" width="240" height="160" rx="10" fill="#22303c" stroke={L} strokeWidth={6} />
            <path d={`M ${x + 20} 1030 ${Array.from({ length: 8 }).map((_, j) => `L ${x + 20 + j * 28} ${1000 - 50 * Math.abs(Math.sin(j * 0.9 + i + f / 50))}`).join(' ')}`} fill="none" stroke={i === 1 ? '#ef476f' : '#06d6a0'} strokeWidth={6} strokeLinejoin="round" />
            <rect x={x + 100} y="1060" width="40" height="40" fill="#22303c" /></g>
        ))}
        <rect x="-20" y="1100" width="1120" height="150" fill="#415a77" stroke={L} strokeWidth={6} />
        <rect x="-20" y="1250" width="1120" height="710" fill="#778da9" stroke={L} strokeWidth={5} />
        {Array.from({ length: 7 }).map((_, i) => <path key={i} d={`M ${i * 180 - 20} 1250 L ${i * 180 - 20} 1960`} stroke="#6b7f99" strokeWidth={4} />)}
      </g>
    );
  } else if (lugar === 'banco') {
    // banco: columnas, ventanillas con vidrio y la puerta redonda de la bóveda (se abre un poco)
    const giro = Math.sin(f / 60) * 12;
    escena = (
      <g>
        <rect width="1080" height="2420" fill="#f1e9da" />
        <path d="M 0 140 L 1080 140 L 1080 190 L 0 190 Z" fill="#d6c7a1" stroke={L} strokeWidth={6} />
        {[60, 960].map((x) => <g key={x}><rect x={x} y="190" width="60" height="910" fill="#e8dcc0" stroke={L} strokeWidth={6} />{[0, 1, 2].map((j) => <path key={j} d={`M ${x + 15 + j * 15} 200 L ${x + 15 + j * 15} 1090`} stroke="#cbbd98" strokeWidth={4} />)}</g>)}
        <g transform="translate(800 470) scale(0.72)">
          <circle r="300" fill="#9aa5b1" stroke={L} strokeWidth={10} />
          <circle r="250" fill="#b8c2cc" stroke={L} strokeWidth={6} />
          <g transform={`rotate(${giro})`}>
            {Array.from({ length: 6 }).map((_, i) => <rect key={i} x="-12" y="-230" width="24" height="70" rx="8" fill="#6c7a89" stroke={L} strokeWidth={4} transform={`rotate(${i * 60})`} />)}
            <circle r="70" fill="#d4af37" stroke={L} strokeWidth={6} />
            {[0, 60, 120].map((a) => <rect key={a} x="-110" y="-10" width="220" height="20" rx="10" fill="#d4af37" stroke={L} strokeWidth={4} transform={`rotate(${a})`} />)}
          </g>
        </g>
        <rect x="-20" y="900" width="1120" height="200" fill="#8c6d46" stroke={L} strokeWidth={6} />
        <rect x="170" y="300" width="380" height="300" rx="10" fill="#fffaf0" stroke={L} strokeWidth={6} />
        <path d={`M 200 560 L 260 ${520 - 20 * Math.sin(f / 40)} L 330 500 L 400 ${450 - 15 * Math.sin(f / 30)} L 470 400 L 520 340`} fill="none" stroke="#2a9d8f" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
        {[150, 430, 710].map((x) => <g key={x}><rect x={x} y="760" width="220" height="150" fill="#cfefff" opacity={0.6} stroke={L} strokeWidth={5} /><circle cx={x + 110} cy="860" r="16" fill="#fff" stroke={L} strokeWidth={3} /></g>)}
        <rect x="-20" y="1100" width="1120" height="150" fill="#a68a64" stroke={L} strokeWidth={6} />
        <rect x="-20" y="1250" width="1120" height="710" fill="#e9e2d0" stroke={L} strokeWidth={5} />
        {Array.from({ length: 6 }).map((_, i) => Array.from({ length: 4 }).map((_, j) => <rect key={`${i}-${j}`} x={i * 190 - 20} y={1250 + j * 180} width={190} height={180} fill={(i + j) % 2 ? '#ddd3bd' : 'none'} />))}
      </g>
    );
  } else if (lugar === 'noticiero') {
    // set de noticias: pantalla grande con mapa y barras, luces de estudio, escritorio curvo (sin letras)
    escena = (
      <g>
        <rect width="1080" height="2420" fill="#0f1c3f" />
        {Array.from({ length: 7 }).map((_, i) => <rect key={i} x={i * 160} y="120" width="10" height="1000" fill="#1d2d5c" />)}
        <rect x="140" y="220" width="800" height="520" rx="18" fill="#13315c" stroke="#5aa9e6" strokeWidth={10} />
        <ellipse cx="540" cy="480" rx={300 + Math.sin(f / 30) * 6} ry="190" fill="#1d4e89" stroke="#5aa9e6" strokeWidth={5} />
        <path d="M 330 430 q 60 -70 130 -20 t 120 10 q 40 60 -30 100 t -140 10 z M 600 360 q 80 -40 140 20 q 20 60 -60 70 z M 640 530 q 50 10 60 60 q -40 30 -80 -10 z" fill="#4ea8de" stroke="#9bd0f5" strokeWidth={3} />
        <circle cx={460 + Math.cos(f / 20) * 4} cy="450" r={14 + (f % 30) / 3} fill="none" stroke="#ef476f" strokeWidth={5} opacity={1 - (f % 30) / 30} />
        <circle cx="460" cy="450" r="10" fill="#ef476f" />
        {[0, 1, 2, 3].map((i) => <rect key={i} x={200 + i * 60} y={680 - 30 - i * 25} width="40" height={30 + i * 25} fill="#ffd166" />)}
        {[[110, 80], [970, 80]].map(([x, y], i) => <g key={i}><path d={`M ${x} ${y} L ${x + (i ? -120 : 120)} ${y + 900}`} stroke="#ffffff10" strokeWidth={180} /><circle cx={x} cy={y} r="30" fill="#ffe8a3" stroke={L} strokeWidth={5} /></g>)}
        <rect x="0" y="780" width="1080" height="60" fill="#ef476f" />
        <g transform={`translate(${-((f * 5) % 360)} 0)`}>{Array.from({ length: 6 }).map((_, i) => <rect key={i} x={i * 360 + 40} y="800" width="220" height="20" rx="10" fill="#ffffffcc" />)}</g>
        <path d="M 60 1100 Q 540 980 1020 1100 L 1020 1250 L 60 1250 Z" fill="#e0e1dd" stroke={L} strokeWidth={6} />
        <path d="M 60 1100 Q 540 980 1020 1100" fill="none" stroke="#5aa9e6" strokeWidth={10} />
        <rect x="-20" y="1250" width="1120" height="710" fill="#1b2a4a" stroke={L} strokeWidth={5} />
        {Array.from({ length: 6 }).map((_, i) => <path key={i} d={`M 540 1250 L ${i * 216 - 20} 1960`} stroke="#23365e" strokeWidth={5} />)}
      </g>
    );
  } else if (lugar === 'servidores') {
    // cuarto de servidores (minería y datos): racks con focos que parpadean, cables y aire frío
    escena = (
      <g>
        <rect width="1080" height="2420" fill="#0d1b2a" />
        {[40, 300, 560, 820].map((x, i) => (
          <g key={x}>
            <rect x={x} y="170" width="220" height="930" rx="10" fill="#1b263b" stroke={L} strokeWidth={6} />
            {Array.from({ length: 12 }).map((_, j) => (
              <g key={j}>
                <rect x={x + 18} y={195 + j * 74} width="184" height="56" rx="6" fill="#273549" stroke="#0b1320" strokeWidth={3} />
                {[0, 1, 2].map((k) => <circle key={k} cx={x + 40 + k * 22} cy={223 + j * 74} r="6" fill={azar(i * 100 + j * 10 + k + Math.floor(f / 6)) > 0.45 ? ['#06d6a0', '#ffd166', '#4cc9f0'][k] : '#203040'} />)}
                <rect x={x + 120} y={213 + j * 74} width="70" height="20" rx="4" fill="#0b1320" />
              </g>
            ))}
          </g>
        ))}
        <path d="M 150 170 Q 150 100 430 100 Q 690 100 690 170 M 410 170 Q 410 120 930 120 L 930 170" fill="none" stroke="#f77f00" strokeWidth={10} />
        {Array.from({ length: 10 }).map((_, i) => <path key={i} d={`M ${i * 110 + ((f * 2) % 110)} 1150 q 20 -12 40 0`} fill="none" stroke="#4cc9f055" strokeWidth={5} strokeLinecap="round" />)}
        <rect x="-20" y="1100" width="1120" height="150" fill="#2b3a4f" stroke={L} strokeWidth={6} />
        <rect x="-20" y="1250" width="1120" height="710" fill="#415a77" stroke={L} strokeWidth={5} />
        {Array.from({ length: 6 }).map((_, i) => Array.from({ length: 4 }).map((_, j) => <rect key={`${i}-${j}`} x={i * 190 - 10} y={1260 + j * 180} width={170} height={160} fill="none" stroke="#5c7594" strokeWidth={4} />))}
      </g>
    );
  } else if (lugar === 'cafe') {
    // cafetería: barra con cafetera que echa vapor, pizarrón con dibujos (sin letras), lámparas colgantes y ventana a la calle
    escena = (
      <g>
        <rect width="1080" height="2420" fill="#f3e1c7" />
        {Array.from({ length: 12 }).map((_, i) => <rect key={i} x={i * 90} y="0" width="45" height="1100" fill="#ead2ae" />)}
        <rect x="560" y="220" width="440" height="440" rx="10" fill="#a9def9" stroke={L} strokeWidth={8} />
        <rect x="560" y="520" width="440" height="140" fill="#c9c9c9" />
        {[600, 760, 900].map((x, i) => <rect key={x} x={x} y={380 - i * 30} width="90" height={140 + i * 30} fill={['#b5838d', '#6d6875', '#e5989b'][i]} stroke={L} strokeWidth={4} />)}
        <path d="M 780 220 L 780 660 M 560 440 L 1000 440" stroke={L} strokeWidth={8} />
        <rect x="80" y="240" width="380" height="300" rx="8" fill="#2d3a2e" stroke="#8d6e63" strokeWidth={14} />
        <path d="M 130 330 q 30 -40 60 0 q -30 40 -60 0 M 250 300 l 40 0 l -10 60 l -20 0 z M 330 330 a 30 30 0 1 0 60 0 a 30 30 0 1 0 -60 0 M 140 440 l 220 0 M 140 480 l 160 0" fill="none" stroke="#f1faee" strokeWidth={5} strokeLinecap="round" />
        {[200, 540, 880].map((x) => <g key={x}><path d={`M ${x} 0 L ${x} 120`} stroke={L} strokeWidth={4} /><path d={`M ${x - 50} 170 Q ${x} 100 ${x + 50} 170 Z`} fill="#2a9d8f" stroke={L} strokeWidth={5} /><ellipse cx={x} cy="178" rx="26" ry="10" fill="#ffe8a3" opacity={0.8 + 0.2 * Math.sin(f / 12)} /></g>)}
        <rect x="-20" y="900" width="1120" height="200" fill="#6f4e37" stroke={L} strokeWidth={6} />
        <rect x="120" y="760" width="160" height="150" rx="12" fill="#adb5bd" stroke={L} strokeWidth={6} />
        <rect x="160" y="850" width="40" height="50" rx="6" fill="#fff" stroke={L} strokeWidth={4} />
        {[0, 1, 2].map((i) => <path key={i} d={`M ${170 + i * 12} ${840 - ((f * 1.6 + i * 25) % 90)} q 10 -15 0 -30`} fill="none" stroke="#ffffffaa" strokeWidth={6} strokeLinecap="round" opacity={1 - ((f * 1.6 + i * 25) % 90) / 90} />)}
        {[420, 520, 620].map((x, i) => <g key={x}><rect x={x} y="860" width="60" height="40" rx="8" fill={['#e76f51', '#f4a261', '#2a9d8f'][i]} stroke={L} strokeWidth={4} /></g>)}
        <rect x="-20" y="1100" width="1120" height="150" fill="#8d6e63" stroke={L} strokeWidth={6} />
        <rect x="-20" y="1250" width="1120" height="710" fill="#c8a97e" stroke={L} strokeWidth={5} />
        {Array.from({ length: 9 }).map((_, i) => <path key={i} d={`M -20 ${1290 + i * 80} L 1100 ${1290 + i * 80}`} stroke="#b08f64" strokeWidth={4} />)}
      </g>
    );
  } else if (lugar === 'noche') {
    escena = (
      <g>
        <Cielo arriba="#0f1b3d" abajo="#2b3f7a" sol={false} />
        {Array.from({ length: 40 }).map((_, i) => <circle key={i} cx={azar(i) * 1080} cy={azar(i + 3) * 900} r={3} fill="#fff" opacity={0.4 + 0.6 * ((Math.sin(f / 10 + i) + 1) / 2)} />)}
        <circle cx="820" cy="260" r="80" fill="#fff4c2" stroke={L} strokeWidth={5} />
        <Pasto f={f} color="#2f6b3f" oscuro="#24543a" />
      </g>
    );
  } else {
    // campo: montañas, árboles y granero a lo lejos, arbustos y pájaros (antes solo cielo y pasto)
    const arbol = (x: number, y: number, e: number, k: string) => (
      <g key={k} transform={`translate(${x} ${y}) scale(${e}) rotate(${Math.sin(f / 30 + x) * 1.2})`}>
        <rect x={-9} y={-70} width={18} height={70} fill="#8a5a35" stroke={L} strokeWidth={4} />
        <circle cx={0} cy={-100} r={48} fill="#4caf50" stroke={L} strokeWidth={4} />
        <circle cx={-30} cy={-78} r={32} fill="#43a047" stroke={L} strokeWidth={4} />
        <circle cx={30} cy={-80} r={34} fill="#4caf50" stroke={L} strokeWidth={4} />
        <circle cx={-12} cy={-112} r={10} fill="#7bd17f" />
      </g>
    );
    const arbusto = (x: number, y: number, e: number, k: string) => (
      <g key={k} transform={`translate(${x} ${y}) scale(${e})`}>
        <circle cx={-40} cy={0} r={46} fill="#3f9b3a" stroke={L} strokeWidth={5} />
        <circle cx={20} cy={-20} r={58} fill="#48ad42" stroke={L} strokeWidth={5} />
        <circle cx={78} cy={4} r={42} fill="#3f9b3a" stroke={L} strokeWidth={5} />
        {[[-30, -10], [30, -40], [70, -6]].map(([a, b], i) => <circle key={i} cx={a} cy={b} r={7} fill="#e63946" stroke={L} strokeWidth={2} />)}
      </g>
    );
    escena = (
      <g>
        <Cielo />
        {/* montañas lejanas con nieve */}
        <path d="M -40 1130 L 150 860 L 300 1010 L 430 900 L 600 1130 Z" fill="#9bb7d4" stroke={L} strokeWidth={4} strokeLinejoin="round" />
        <path d="M 150 860 L 195 925 L 165 915 L 140 940 L 112 915 Z" fill="#fff" stroke={L} strokeWidth={3} strokeLinejoin="round" />
        <path d="M 560 1130 L 790 830 L 930 990 L 1120 900 L 1120 1130 Z" fill="#8aa8c8" stroke={L} strokeWidth={4} strokeLinejoin="round" />
        <path d="M 790 830 L 840 895 L 805 885 L 780 905 L 752 880 Z" fill="#fff" stroke={L} strokeWidth={3} strokeLinejoin="round" />
        <Nubes f={f} />
        {/* pájaros */}
        {[0, 1, 2].map((i) => { const x = ((f * (1.4 + i * 0.3) + i * 260) % 1300) - 120; const y = 520 + i * 55 + Math.sin(f / 9 + i) * 10; const a = Math.sin(f / 4 + i) * 8; return <path key={i} d={`M ${x - 22} ${y - a} Q ${x - 10} ${y - 12} ${x} ${y} Q ${x + 10} ${y - 12} ${x + 22} ${y - a}`} fill="none" stroke={L} strokeWidth={5} strokeLinecap="round" />; })}
        {/* granero y árboles en el horizonte (a los lados: el centro queda libre para vías, tubos o caminos) */}
        <g transform="translate(830 1150)">
          <rect x={-60} y={-90} width={120} height={90} fill="#d62828" stroke={L} strokeWidth={4} />
          <path d="M -72 -90 L 0 -140 L 72 -90 Z" fill="#8a1c1c" stroke={L} strokeWidth={4} strokeLinejoin="round" />
          <rect x={-22} y={-50} width={44} height={50} fill="#fff" stroke={L} strokeWidth={4} />
          <path d="M -22 -50 L 22 0 M 22 -50 L -22 0" stroke={L} strokeWidth={3} />
        </g>
        {arbol(110, 1160, 0.8, 'a1')}{arbol(250, 1140, 0.6, 'a2')}{arbol(980, 1150, 0.75, 'a3')}{arbol(700, 1130, 0.45, 'a4')}
        <Pasto f={f} />
        {/* cerca de madera a la izquierda */}
        {[0, 1, 2, 3].map((i) => <rect key={i} x={30 + i * 70} y={1235 - i * 6} width={16} height={80} rx={4} fill="#c68b59" stroke={L} strokeWidth={4} />)}
        <path d="M 20 1255 L 260 1238 M 20 1290 L 260 1273" stroke="#a0673a" strokeWidth={10} strokeLinecap="round" />
        {arbusto(60, 1520, 1, 'b1')}{arbusto(1020, 1470, 0.9, 'b2')}
      </g>
    );
  }
  return (
    <AbsoluteFill>
      <svg width="1080" height="2420" viewBox="0 0 1080 2420" style={{ position: 'absolute', left: 0, top: 0 }}>
        {escena}
        {lejos}
        {camino ? <Camino /> : null}
        {hora === 'tarde' ? (
          // atardecer: cielo naranja-rosa arriba (se desvanece hacia el horizonte) y luz cálida en todo lo demás
          <g>
            <defs>
              <linearGradient id="cielo-tarde" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#ff5e62" stopOpacity="0.9" />
                <stop offset="0.6" stopColor="#ff9966" stopOpacity="0.75" />
                <stop offset="1" stopColor="#ffc371" stopOpacity="0" />
              </linearGradient>
            </defs>
            <rect width="1080" height="1000" fill="url(#cielo-tarde)" />
            <rect width="1080" height="2420" fill="#ffb27a" opacity={0.28} style={{ mixBlendMode: 'multiply' }} />
          </g>
        ) : null}
      </svg>
    </AbsoluteFill>
  );
};

export const SUELO_LUGAR = SUELO;

/** Algo largo que se va al fondo (punto de fuga): tubo, cerca o vías. lado = de dónde sale cerca de la cámara. */
export const Fuga = ({ tipo = 'tubo', lado = 'der', color, movil, huecos, torcida }: { tipo?: 'tubo' | 'cerca' | 'via'; lado?: 'izq' | 'der' | 'centro'; color?: string; movil?: { icono?: string; iconoSvg?: string; en?: number; dura?: number }; huecos?: boolean; torcida?: boolean }) => {
  const f = useCurrentFrame();
  const V = { x: 540 + Math.sin(f / 90) * 6, y: 1112 };
  // cerca de la cámara sale por un lado y arriba del piso (va elevado sobre soportes); el centro va por el piso
  const N = tipo === 'tubo' && lado !== 'centro' ? { x: lado === 'izq' ? -60 : 1140, y: 1260 } : { x: lado === 'izq' ? 120 : lado === 'centro' ? 540 : 960, y: 1800 };
  const dx = N.x - V.x;
  const dy = N.y - V.y;
  const largo = Math.hypot(dx, dy);
  const px = -dy / largo;
  const py = dx / largo;
  const en = (z: number) => ({ x: V.x + dx / z, y: V.y + dy / z });
  const zs = [1, 1.3, 1.7, 2.3, 3.1, 4.2, 5.8, 8, 11, 16, 24];
  const suelo = (z: number) => V.y + (1700 - V.y) / z;
  // algo que viene por la vía/el camino desde el fondo hacia la cámara (un tren, un coche...)
  const vehiculo = movil?.iconoSvg ? (() => {
    const t0 = (movil.en ?? 0.3) * 30;
    const p = Math.max(0, Math.min(1, (f - t0) / ((movil.dura ?? 2.5) * 30)));
    if (f < t0) return null;
    const z = 24 * Math.pow(2.6 / 24, p * p * (3 - 2 * p)); // llega cerca pero sin tapar los subtítulos
    const a = en(z);
    const tam = 620 / z;
    return <image href={`data:image/svg+xml;utf8,${encodeURIComponent(movil.iconoSvg.replaceAll('currentColor', L))}`} x={a.x - tam / 2} y={a.y - tam * 0.92 + Math.sin(f * 1.5) * 2} width={tam} height={tam} />;
  })() : null;
  if (tipo === 'via') {
    const ancho = 260;
    // torcida: los rieles se doblan hacia un lado a media vía (por el calor)
    const doblez = (z: number) => (torcida ? Math.sin(Math.min(1, Math.max(0, (z - 1.4) / 5)) * Math.PI) * 120 / Math.sqrt(z) : 0);
    const punto = (z: number, s: number) => { const a = en(z); return { x: a.x + (px * ancho * s) / z + doblez(z), y: a.y + (py * ancho * s) / z }; };
    const tramosZ = Array.from({ length: 22 }).map((_, k) => 1 * Math.pow(30, k / 21));
    const riel = (s: number) => {
      if (!huecos && !torcida) { const a = en(1); return `M ${a.x + px * ancho * s} ${a.y + py * ancho * s} L ${V.x} ${V.y}`; }
      // por tramos: con huecos se deja un espacio entre cada tramo
      return tramosZ.slice(0, -1).map((z, k) => {
        const z2 = tramosZ[k + 1];
        const zf = huecos ? z + (z2 - z) * 0.62 : z2; // huecos grandes para que se noten
        const a = punto(z, s);
        const b = punto(zf, s);
        return `M ${a.x} ${a.y} L ${b.x} ${b.y}`;
      }).join(' ');
    };
    return (
      <svg width="1080" height="2420" viewBox="0 0 1080 2420" style={{ position: 'absolute', left: 0, top: 0 }}>
        {zs.map((z, i) => { const a = en(z); const w = (ancho * 1.4) / z; return <rect key={i} x={a.x - w + doblez(z)} y={a.y - 8 / z} width={w * 2} height={Math.max(2, 22 / z)} fill="#8a5a35" stroke={L} strokeWidth={Math.max(1, 4 / z)} />; })}
        <path d={riel(-1)} stroke={L} strokeWidth={20} strokeLinecap={huecos ? 'butt' : 'round'} fill="none" />
        <path d={riel(1)} stroke={L} strokeWidth={20} strokeLinecap={huecos ? 'butt' : 'round'} fill="none" />
        <path d={riel(-1)} stroke="#b8c0ca" strokeWidth={12} strokeLinecap={huecos ? 'butt' : 'round'} fill="none" />
        <path d={riel(1)} stroke="#b8c0ca" strokeWidth={12} strokeLinecap={huecos ? 'butt' : 'round'} fill="none" />
        {torcida ? <text x={en(3).x + doblez(3) + 60} y={en(3).y - 20} fontSize={60} fontWeight={900} fill="#e63946" stroke={L} strokeWidth={6} paintOrder="stroke">!</text> : null}
        {vehiculo}
      </svg>
    );
  }
  if (tipo === 'cerca') {
    const c = color ?? '#c99a66';
    return (
      <svg width="1080" height="2420" viewBox="0 0 1080 2420" style={{ position: 'absolute', left: 0, top: 0 }}>
        {[0.45, 0.8].map((h, k) => { const a = en(1); const alto = 420; return <path key={k} d={`M ${a.x} ${a.y - alto * h} L ${V.x} ${V.y}`} stroke={c} strokeWidth={18} />; })}
        {zs.map((z, i) => { const a = en(z); const alto = 420 / z; const w = Math.max(3, 40 / z); return <rect key={i} x={a.x - w / 2} y={a.y - alto} width={w} height={alto} fill={c} stroke={L} strokeWidth={Math.max(1, 5 / z)} />; })}
      </svg>
    );
  }
  // tubo con uniones y soportes
  const r = 150;
  const c = color ?? '#c7ced6';
  const a1 = en(1);
  return (
    <svg width="1080" height="2420" viewBox="0 0 1080 2420" style={{ position: 'absolute', left: 0, top: 0 }}>
      <defs>
        <linearGradient id="tubo-metal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.45" stopColor={c} />
          <stop offset="1" stopColor="#7d8794" />
        </linearGradient>
      </defs>
      {zs.map((z, i) => { const a = en(z); const top = a.y + r / z * 0.6; return <g key={`s${i}`}><rect x={a.x - 8 / z * 3} y={top} width={Math.max(2, 14 / z * 2)} height={Math.max(0, suelo(z) - top)} fill="#9aa3ad" stroke={L} strokeWidth={Math.max(1, 4 / z)} /></g>; })}
      <path d={`M ${a1.x + px * r} ${a1.y + py * r} L ${V.x} ${V.y} L ${a1.x - px * r} ${a1.y - py * r} Z`} fill="url(#tubo-metal)" stroke={L} strokeWidth={6} strokeLinejoin="round" />
      {zs.map((z, i) => { const a = en(z); return <line key={i} x1={a.x + (px * r) / z * 1.08} y1={a.y + (py * r) / z * 1.08} x2={a.x - (px * r) / z * 1.08} y2={a.y - (py * r) / z * 1.08} stroke="#2a9d8f" strokeWidth={Math.max(2, 26 / z)} strokeLinecap="round" />; })}
    </svg>
  );
};

/**
 * Una puerta grande pegada a la orilla (como si la cámara estuviera junto a ella): para "cruzó la puerta", "entró", "salió".
 * Se dibuja en dos capas: `capa="atras"` (el hueco, la puerta abierta y lo que se ve del otro cuarto) antes de los personajes,
 * y `capa="frente"` (el marco) después, para que quien cruza quede DENTRO de la puerta y no encima.
 */
export const PARED_LUGAR: Record<string, string> = { recamara: '#4a4e8c', cocina: '#e9f5ec', salon: '#f6e7c8' };
export const Puerta = ({ lado = 'der', abierta = true, cierra = false, color = '#b5835a', capa = 'atras', pared = '#f2e6d0', duracionFrames = 90 }: { lado?: 'izq' | 'der'; abierta?: boolean; cierra?: boolean; color?: string; capa?: 'atras' | 'frente'; pared?: string; duracionFrames?: number }) => {
  const f = useCurrentFrame();
  // la puerta se abre al empezar la toma (si está abierta)
  // cierra: empieza abierta y se cierra al final de la toma ("se cierra el capítulo")
  const giro = cierra ? interpolate(f, [duracionFrames * 0.6, duracionFrames * 0.8], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : abierta ? interpolate(f, [0, 14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 0;
  const x0 = 760; // hueco de 760 a 1040; el marco sigue hasta la orilla
  const top = 330;
  const piso = 1450;
  const marco = 34;
  const g = lado === 'izq' ? 'translate(1080 0) scale(-1 1)' : undefined;
  if (capa === 'frente') {
    return (
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', left: 0, top: 0 }}>
        <g transform={g}>
          {/* marco (jamba izquierda, dintel y jamba derecha) */}
          <path d={`M ${x0 - marco} ${piso} L ${x0 - marco} ${top - marco} L 1120 ${top - marco} L 1120 ${top} L ${x0} ${top} L ${x0} ${piso} Z`} fill={color} stroke={L} strokeWidth={6} strokeLinejoin="round" />
          <path d={`M ${x0 - marco / 2} ${piso - 10} L ${x0 - marco / 2} ${top - marco / 2}`} stroke="#00000022" strokeWidth={6} />
        </g>
      </svg>
    );
  }
  // hoja de la puerta: gira sobre la bisagra de la derecha (se ve angosta cuando está abierta)
  const ancho = 280 * (1 - giro * 0.78);
  return (
    <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', left: 0, top: 0 }}>
      <g transform={g}>
        {/* pared alrededor (para que la puerta no quede pintada encima de los muebles) */}
        <rect x={x0 - marco - 40} y={top - marco - 60} width={1200} height={piso - top + marco + 60} fill={pared} stroke={L} strokeWidth={6} />
        {/* lo que se ve del otro cuarto: un pasillo con luz */}
        <rect x={x0} y={top} width={1080 - x0 + 40} height={piso - top} fill="#ffe8b0" />
        <path d={`M ${x0} ${piso} L ${x0 + 90} ${piso - 160} L 1120 ${piso - 160} L 1120 ${piso} Z`} fill="#e9c98f" />
        <rect x={x0 + 120} y={top + 140} width={120} height={160} rx={8} fill="#fff6d6" stroke={L} strokeWidth={4} opacity={0.8} />
        {/* la hoja */}
        <g>
          {/* bisagra del lado de la orilla: abierta, la hoja queda angosta pegada a la orilla y no cruza por detrás de quien
              está en la puerta (el personaje de palito es delgado y la hoja se veía "a través" de él) */}
          <path d={`M ${1040 - ancho} ${top + 10 + giro * 20} L 1040 ${top} L 1040 ${piso} L ${1040 - ancho} ${piso - 10 - giro * 20} Z`} fill={color} stroke={L} strokeWidth={6} strokeLinejoin="round" />
          <circle cx={1040 - ancho + 34 * (1 - giro * 0.6)} cy={(top + piso) / 2 + 40} r={14} fill="#ffd166" stroke={L} strokeWidth={4} />
        </g>
      </g>
    </svg>
  );
};
