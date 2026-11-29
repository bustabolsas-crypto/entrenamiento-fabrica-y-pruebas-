/* ProductoAmbiente — cosas que flotan alrededor del producto con profundidad de cine:
 * las de atrás chiquitas y borrosas, las de enfrente grandes y desenfocadas.
 * tipos: 'dulces' (tiras enchiladas con azúcar y chile), 'chile' (polvo), 'hielo', 'gotas', 'chispas'.
 * capa 'atras' se dibuja antes del producto y 'frente' después. Todo sale del frame y de random(semilla).
 */
import { random, useCurrentFrame } from 'remotion';

export type TipoAmbiente = 'dulces' | 'chile' | 'hielo' | 'gotas' | 'chispas';

const COLORES_TIRA = [
  ['#FF3B30', '#FFCC00', '#34C759'],
  ['#FF2D55', '#FF9500', '#FFE066'],
  ['#5AC8FA', '#34C759', '#FFCC00'],
  ['#FF6B35', '#E8322B', '#FFD23F'],
];

// Tira de dulce enchilado: tres bandas de color que ondulan, con azúcar blanca y chile encima.
const Tira = ({ largo, grosor, colores, giro, semilla }: { largo: number; grosor: number; colores: string[]; giro: number; semilla: string }) => {
  const puntos = 22;
  const amp = grosor * 0.75;
  const ondas = 3 + random(semilla + 'o') * 1.5;
  const camino = (dy: number) => {
    let d = '';
    for (let i = 0; i <= puntos; i++) {
      const t = i / puntos;
      const x = t * largo;
      const y = Math.sin(t * Math.PI * 2 * ondas + giro) * amp + dy;
      d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)} `;
    }
    return d;
  };
  const banda = grosor / 3;
  return (
    <g>
      {colores.map((c, i) => (
        <path key={i} d={camino((i - 1) * banda)} stroke={c} strokeWidth={banda + 1} fill="none" strokeLinecap="round" />
      ))}
      <path d={camino(-banda * 0.6)} stroke="#fff" strokeOpacity={0.35} strokeWidth={banda * 0.5} fill="none" strokeLinecap="round" />
      {/* azúcar y chile */}
      <path d={camino(-banda)} stroke="#fff" strokeOpacity={0.85} strokeWidth={grosor * 0.12} strokeDasharray={`1 ${grosor * 0.35}`} fill="none" strokeLinecap="round" />
      <path d={camino(banda * 0.7)} stroke="#7a1d0c" strokeOpacity={0.9} strokeWidth={grosor * 0.14} strokeDasharray={`1 ${grosor * 0.5}`} fill="none" strokeLinecap="round" />
      <path d={camino(0)} stroke="#b8321a" strokeOpacity={0.8} strokeWidth={grosor * 0.1} strokeDasharray={`1 ${grosor * 0.62}`} fill="none" strokeLinecap="round" />
    </g>
  );
};

const Cosa = ({ tipo, tam, semilla, frame }: { tipo: TipoAmbiente; tam: number; semilla: string; frame: number }) => {
  if (tipo === 'dulces') {
    const colores = COLORES_TIRA[Math.floor(random(semilla + 'c') * COLORES_TIRA.length)];
    return <Tira largo={tam * 2.4} grosor={tam * 0.32} colores={colores} giro={frame / 9 + random(semilla) * 6} semilla={semilla} />;
  }
  if (tipo === 'hielo') {
    return (
      <g>
        <rect x={0} y={0} width={tam} height={tam} rx={tam * 0.18} fill="rgba(200,235,255,0.35)" stroke="rgba(255,255,255,0.8)" strokeWidth={tam * 0.04} />
        <rect x={tam * 0.15} y={tam * 0.12} width={tam * 0.3} height={tam * 0.12} rx={tam * 0.06} fill="rgba(255,255,255,0.8)" />
      </g>
    );
  }
  if (tipo === 'gotas') {
    const r = tam * 0.3;
    return (
      <g>
        <path d={`M0 ${-r * 1.8} Q${r} ${-r * 0.4} ${r} ${r * 0.2} A${r} ${r} 0 1 1 ${-r} ${r * 0.2} Q${-r} ${-r * 0.4} 0 ${-r * 1.8}Z`} fill="rgba(120,200,255,0.55)" stroke="rgba(255,255,255,0.8)" strokeWidth={tam * 0.03} />
        <circle cx={-r * 0.35} cy={0} r={r * 0.22} fill="#fff" opacity={0.8} />
      </g>
    );
  }
  if (tipo === 'chispas') {
    const s = tam * 0.4 * (0.6 + 0.4 * Math.abs(Math.sin(frame / 7 + random(semilla) * 6)));
    return <path d={`M0 ${-s} Q0 0 ${s} 0 Q0 0 0 ${s} Q0 0 ${-s} 0 Q0 0 0 ${-s}Z`} fill="#fff" opacity={0.9} />;
  }
  // chile en polvo
  return <circle r={tam * 0.06} fill={random(semilla + 'k') > 0.5 ? '#9b2a12' : '#d0461f'} />;
};

export const ProductoAmbiente = ({ tipo, capa, ancho = 1080, alto = 1920 }: { tipo: TipoAmbiente; capa: 'atras' | 'frente'; ancho?: number; alto?: number }) => {
  const frame = useCurrentFrame();
  const cuantos = tipo === 'chile' ? 60 : capa === 'atras' ? 12 : 3;
  return (
    <svg width={ancho} height={alto} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      {Array.from({ length: cuantos }).map((_, i) => {
        const s = `${tipo}-${capa}-${i}`;
        const z = capa === 'atras' ? 0.35 + random(s + 'z') * 0.55 : 1.25 + random(s + 'z') * 0.5; // profundidad
        const tam = (tipo === 'chile' ? 60 : capa === 'frente' ? 80 : 110) * z;
        const vel = (0.6 + random(s + 'v') * 0.8) * (tipo === 'chile' ? 1.2 : 2.4) * z;
        const recorrido = alto + 600;
        const y = ((random(s + 'y') * recorrido + frame * vel) % recorrido) - 300;
        // las de enfrente van por las orillas para no tapar el producto, el precio ni los subtítulos
        const x = (capa === 'frente' ? (i % 2 ? ancho - 40 - random(s + 'x') * 120 : 40 + random(s + 'x') * 120) : random(s + 'x') * ancho) + Math.sin(frame / 40 + i) * 30 * z;
        const rot = random(s + 'r') * 360 + frame * (random(s + 'w') - 0.5) * 3;
        const borroso = capa === 'atras' ? (1 - z) * 9 : (z - 1.2) * 14;
        const opacidad = capa === 'atras' ? 0.45 + z * 0.5 : 0.95;
        return (
          <g key={i} transform={`translate(${x} ${y}) rotate(${rot}) translate(${-tam} 0)`} opacity={opacidad} style={{ filter: borroso > 0.5 ? `blur(${borroso}px)` : undefined }}>
            <Cosa tipo={tipo} tam={tam} semilla={s} frame={frame} />
          </g>
        );
      })}
    </svg>
  );
};
