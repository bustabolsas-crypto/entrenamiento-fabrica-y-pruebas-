/* Lugares 2D de caricatura (plano, con contorno) para EscenaPersonajes: campo, pueblo, ciudad, salon, cocina, playa, noche.
 * Los personajes pisan en y≈1450. Hay capas que se mueven distinto (parallax) para que el fondo nunca esté muerto.
 *   lejos:  ícono de la biblioteca en el horizonte (una fábrica, un castillo, una montaña...)
 *   camino: true → un camino que se va al fondo (punto de fuga), para tomas con profundidad
 */
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';

export type Lugar = 'campo' | 'pueblo' | 'ciudad' | 'salon' | 'cocina' | 'playa' | 'noche' | 'recamara';
export const LUGARES: Lugar[] = ['campo', 'pueblo', 'ciudad', 'salon', 'cocina', 'playa', 'noche'];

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

export const FondoLugar = ({ lugar = 'campo', lejosSvg, camino, hora }: { lugar?: Lugar | string; lejosSvg?: string; camino?: boolean; hora?: 'dia' | 'noche' }) => {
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
    escena = (
      <g>
        <Cielo arriba="#48b8f0" abajo="#bfe9ff" />
        <Nubes f={f} n={3} />
        <rect x="-20" y="1000" width="1120" height="260" fill="#2f9ee0" stroke={L} strokeWidth={5} />
        {[0, 1, 2].map((i) => <path key={i} d={`M ${-100 + ((f * 1.5 + i * 400) % 1300)} ${1060 + i * 60} q 30 -16 60 0 q 30 16 60 0`} fill="none" stroke="#fff" strokeWidth={6} strokeLinecap="round" />)}
        <path d="M -20 1230 Q 540 1170 1100 1240 L 1100 2420 L -20 2420 Z" fill="#f6d98b" stroke={L} strokeWidth={5} />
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
