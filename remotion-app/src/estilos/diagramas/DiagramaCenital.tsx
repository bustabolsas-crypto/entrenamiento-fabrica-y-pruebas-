/* DiagramaCenital — Diagrama visto DESDE ARRIBA (caricatura plana con contorno) para explicar trayectorias y formas en el terreno.
 * Fondo de pasto visto desde arriba (matitas, florecitas, piedras, arbustos y sombras de nubes que pasan),
 * opcional un camino que cruza con su línea punteada y coches chiquitos.
 *
 *   lineas:    1 a 3 trayectorias {forma: recta|zigzag|curva|ondas|tramos, color?, grosor?, etiqueta?, x?, dibujar?, nodos?,
 *              huecos? (tramos: 0-1 del largo de un segmento, 0.35), segmentos? (tramos: 4-10, 7)}
 *              Se dibujan de abajo hacia arriba (strokeDashoffset). dibujar: 0 → el primer cuadro ya trae 25%; false → completas.
 *              tramos = recta hecha de segmentos con huecos; con calor los segmentos crecen, cierran los huecos SIN doblarse
 *              y sale una chispa verde en cada unión.
 *   Texto (etiquetas e insignias) nunca en la franja de subtítulos y 700-1250: se acomoda arriba (o abajo si arriba no cabe).
 *   deformar:  {linea: índice o [índices], en: segundo, tipo: calor|empuje} → la recta se tuerce feo; zigzag/curva/ondas
 *              se comprimen como acordeón y aguantan. Con brillo naranja (calor) o flechas (empuje) y líneas de vibración.
 *   insignias: [{texto, en, x, y, color}] píldoras que aparecen con rebote.
 *   camino:    'horizontal' | 'vertical' | false
 *   lejos:     {icono} ícono de la biblioteca chiquito en una esquina (resolverIconos pone iconoSvg)
 *   titulo:    texto corto arriba
 */
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { getTema } from '../../temas';
import { SANS } from '../../fuentes';

const L = '#1d1712'; // contorno
const W = 1080;
const azar = (i: number) => Math.abs(Math.sin(i * 91.7 + 3.1) * 4373.13) % 1;
const PALETA = ['#3b82f6', '#f59e0b', '#ef4444', '#22c55e'];
const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
// Franja donde pueden salir los subtítulos (en algunos estilos van a media pantalla): ahí no va texto de la pieza
const BANDA_SUB = [700, 1250];
const PISO_INS = 1370; // debajo de esto van los subtítulos normales (y≈1430)

type Forma = 'recta' | 'zigzag' | 'curva' | 'ondas' | 'tramos';
interface Linea { forma?: Forma | string; color?: string; grosor?: number; etiqueta?: string; x?: number; dibujar?: number | false | null; nodos?: boolean; huecos?: number; segmentos?: number }
interface Insignia { texto: string; en?: number; x?: number; y?: number; color?: string }
interface Props {
  lineas?: Linea[];
  deformar?: { linea?: number | number[]; en?: number; tipo?: 'calor' | 'empuje' | string } | null;
  insignias?: Insignia[];
  camino?: 'horizontal' | 'vertical' | boolean | null;
  lejos?: { icono?: string; iconoSvg?: string; x?: number; y?: number } | null;
  titulo?: string;
  duracionFrames: number;
  cuenta?: string;
}

// ── Colores ──
const aRgb = (c: string): [number, number, number] | null => {
  let s = (c || '').trim().replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(s)) return null;
  if (s.length === 3) s = s.split('').map((x) => x + x).join('');
  const n = parseInt(s, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mezclar = (a: string, b: string, t: number) => {
  const A = aRgb(a);
  const B = aRgb(b);
  if (!A || !B) return a;
  const m = A.map((v, i) => Math.round(v + (B[i] - v) * Math.max(0, Math.min(1, t))));
  return `rgb(${m[0]},${m[1]},${m[2]})`;
};

// Corta un texto sin partir palabras (si se puede)
const cortar = (t: string, max: number) => {
  const s = String(t ?? '').trim();
  if (s.length <= max) return s;
  const corte = s.slice(0, max + 1).lastIndexOf(' ');
  return (corte > max * 0.5 ? s.slice(0, corte) : s.slice(0, max)).trim();
};

// ── Tramos: línea recta hecha de segmentos con huecos. Con calor cada segmento crece y cierra los huecos sin doblarse ──
const armarTramos = (X: number, yTop: number, yBot: number, segmentos: number, huecos: number, k: number, p: number) => {
  const S = Math.round(Math.max(4, Math.min(10, segmentos)));
  const h = Math.max(0.05, Math.min(1, huecos));
  const largo = yBot - yTop;
  const s0 = largo / (S + (S - 1) * h); // largo de un segmento
  const g0 = h * s0; // largo de un hueco
  const crece = g0 * 0.98 * k; // cuánto crece cada segmento (mitad hacia cada lado)
  const cabeza = yBot - p * largo; // hasta dónde va el dibujo
  const color: string[] = [];
  const contorno: string[] = [];
  for (let j = 0; j < S; j++) {
    const centro = yBot - (j * (s0 + g0) + s0 / 2);
    const y0 = centro + (s0 + crece) / 2; // abajo
    const y1 = Math.max(centro - (s0 + crece) / 2, cabeza); // arriba (recortado por el dibujo)
    if (y1 >= y0 - 0.5) continue;
    color.push(`M${X} ${y0.toFixed(1)} L${X} ${y1.toFixed(1)}`);
    contorno.push(`M${X} ${(y0 + 6).toFixed(1)} L${X} ${(y1 - 6).toFixed(1)}`);
  }
  const uniones = Array.from({ length: S - 1 }, (_, j) => yBot - ((j + 1) * (s0 + g0) - g0 / 2));
  return { d: color.join(' '), dContorno: contorno.join(' '), uniones };
};

// ── Geometría de una línea ──
interface Punto { x: number; y: number; t: number }
const N_SUAVE = 120; // múltiplo de 5, 4 y 6: los nodos caen justo en una muestra

const armarLinea = (forma: string, X: number, yTop: number, yBot: number, A: number, Aext: number, k: number, tipo: string, f: number, vib: number, lado: number) => {
  const Y = (t: number) => yBot - t * (yBot - yTop);
  const pts: Punto[] = [];
  let nodosT: number[] = [];
  if (forma === 'zigzag') {
    const n = 6;
    const amp = A * (1 + 0.32 * k + 0.04 * k * Math.sin(f / 4));
    const ts = [0, ...Array.from({ length: n }, (_, i) => (i + 0.5) / n), 1];
    ts.forEach((t, i) => {
      const dx = i === 0 || i === ts.length - 1 ? 0 : (i % 2 ? amp : -amp);
      pts.push({ x: X + dx, y: Y(t), t });
    });
    nodosT = ts;
  } else {
    for (let i = 0; i <= N_SUAVE; i++) {
      const t = i / N_SUAVE;
      let dx = 0;
      if (forma === 'curva' || forma === 'ondas') {
        const amp = A * (1 + 0.32 * k + 0.04 * k * Math.sin(f / 4));
        dx = forma === 'curva' ? amp * Math.sin(2 * Math.PI * t) : amp * 0.62 * Math.sin(2 * Math.PI * 3 * t);
      } else {
        // recta: con calor se tuerce feo (pandeo con un quiebre); con empuje se arquea hacia un lado
        const s = Math.sin(Math.PI * t);
        const torcida = tipo === 'empuje'
          ? s
          : 0.62 * s + 0.36 * Math.sin(2 * Math.PI * t) - 0.5 * Math.exp(-(((t - 0.7) / 0.06) ** 2)) + 0.3 * Math.exp(-(((t - 0.3) / 0.07) ** 2));
        dx = lado * k * Aext * torcida + vib * s * Math.sin(f * 1.9 + t * 23);
      }
      pts.push({ x: X + dx, y: Y(t), t });
    }
    nodosT = forma === 'curva' ? [0, 0.25, 0.5, 0.75, 1] : forma === 'ondas' ? [0, 1, 2, 3, 4, 5, 6].map((i) => i / 6) : [0, 0.2, 0.4, 0.6, 0.8, 1];
  }
  const acum = [0];
  for (let i = 1; i < pts.length; i++) acum.push(acum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const total = acum[acum.length - 1] || 1;
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const indiceDe = (t: number) => {
    let mejor = 0;
    pts.forEach((p, i) => { if (Math.abs(p.t - t) < Math.abs(pts[mejor].t - t)) mejor = i; });
    return mejor;
  };
  const nodos = nodosT.map((t) => { const i = indiceDe(t); return { ...pts[i], frac: acum[i] / total }; });
  const enFraccion = (fr: number) => {
    const meta = fr * total;
    for (let i = 1; i < pts.length; i++) {
      if (acum[i] >= meta) {
        const u = (meta - acum[i - 1]) / Math.max(0.001, acum[i] - acum[i - 1]);
        return { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * u, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * u };
      }
    }
    return pts[pts.length - 1];
  };
  const puntoT = (t: number) => pts[indiceDe(t)];
  return { d, nodos, enFraccion, puntoT, total };
};

// ── Fondo: pasto visto desde arriba ──
const Pasto = ({ f }: { f: number }) => (
  <g>
    <rect x={-150} y={-150} width={W + 300} height={1920 + 300} fill="#7cd35a" />
    {Array.from({ length: 16 }).map((_, i) => (
      <ellipse key={`m${i}`} cx={azar(i + 2) * 1200 - 60} cy={azar(i + 40) * 2100 - 90} rx={110 + azar(i + 7) * 120} ry={60 + azar(i + 9) * 70}
        transform={`rotate(${azar(i + 11) * 180} ${azar(i + 2) * 1200 - 60} ${azar(i + 40) * 2100 - 90})`} fill={i % 3 ? '#6fc84e' : '#8ddc68'} />
    ))}
    {Array.from({ length: 6 }).map((_, i) => {
      const x = azar(i + 70) * 1000 + 40;
      const y = azar(i + 80) * 1700 + 100;
      return <ellipse key={`p${i}`} cx={x} cy={y} rx={16 + azar(i) * 12} ry={11 + azar(i + 1) * 8} fill="#c9c2b6" stroke={L} strokeWidth={4} />;
    })}
    {Array.from({ length: 80 }).map((_, i) => {
      const x = azar(i + 100) * 1180 - 50;
      const y = azar(i + 300) * 2050 - 60;
      const meneo = Math.sin(f / 14 + i) * 3;
      return <path key={`t${i}`} d={`M ${x} ${y} l ${-8 + meneo} -16 M ${x} ${y} l ${meneo} -22 M ${x} ${y} l ${8 + meneo} -16`} stroke="#4fa63a" strokeWidth={4.5} strokeLinecap="round" fill="none" />;
    })}
    {Array.from({ length: 18 }).map((_, i) => {
      const x = azar(i + 500) * 1080;
      const y = azar(i + 600) * 1900 + 20;
      const giro = Math.sin(f / 30 + i) * 12;
      return (
        <g key={`f${i}`} transform={`translate(${x} ${y}) rotate(${giro})`}>
          {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 8} cy={Math.sin((a * Math.PI) / 180) * 8} r={7} fill={i % 3 === 0 ? '#ffd23f' : i % 3 === 1 ? '#fff' : '#ff8fab'} stroke={L} strokeWidth={2.5} />)}
          <circle r={5} fill="#f59f00" stroke={L} strokeWidth={2} />
        </g>
      );
    })}
  </g>
);

const Arbusto = ({ x, y, s, f, i }: { x: number; y: number; s: number; f: number; i: number }) => {
  const r = 1 + Math.sin(f / 22 + i) * 0.02;
  return (
    <g transform={`translate(${x} ${y}) scale(${s * r})`}>
      <ellipse cx={14} cy={18} rx={92} ry={80} fill="#00000022" />
      {[[-40, -10, 52], [30, -30, 56], [40, 30, 50], [-20, 40, 48], [0, 0, 58]].map(([cx, cy, rr], j) => (
        <circle key={j} cx={cx} cy={cy} r={rr} fill={j === 4 ? '#4cae3f' : '#3f9a3a'} stroke={L} strokeWidth={5} />
      ))}
      <circle cx={-12} cy={-14} r={16} fill="#7fd66b" />
      <circle cx={42} cy={-38} r={10} fill="#7fd66b" />
    </g>
  );
};

// Sombras de nubes que pasan sobre el pasto (lo que se ve desde arriba)
const SombrasNubes = ({ f }: { f: number }) => (
  <g>
    {[0, 1].map((i) => {
      const x = ((i * 700 + f * (1.3 + i * 0.5)) % 1900) - 500;
      const y = 300 + i * 900 + Math.sin(f / 60 + i) * 30;
      return <ellipse key={i} cx={x} cy={y} rx={380} ry={220} fill="url(#sombra-nube)" />;
    })}
  </g>
);

// Camino visto desde arriba (en coordenadas locales: horizontal, centrado en y=0)
const Camino = ({ f }: { f: number }) => {
  const largo = 2400;
  const coche = (k: number, carril: number, color: string, vel: number) => {
    const x = carril > 0 ? ((f * vel + k * 900) % (largo + 400)) - 300 : largo - 100 - ((f * vel + k * 700) % (largo + 400));
    const y = carril * 46;
    return (
      <g key={`c${k}`} transform={`translate(${x} ${y}) ${carril < 0 ? 'scale(-1 1)' : ''}`}>
        <rect x={-62} y={-30} width={124} height={60} rx={18} fill="#00000030" transform="translate(6 8)" />
        <rect x={-62} y={-30} width={124} height={60} rx={18} fill={color} stroke={L} strokeWidth={5} />
        <rect x={12} y={-22} width={26} height={44} rx={7} fill="#bfe3ff" stroke={L} strokeWidth={4} />
        <rect x={-40} y={-22} width={20} height={44} rx={6} fill="#bfe3ff" stroke={L} strokeWidth={4} />
        <circle cx={58} cy={-18} r={5} fill="#fff6a8" />
        <circle cx={58} cy={18} r={5} fill="#fff6a8" />
      </g>
    );
  };
  return (
    <g>
      <rect x={-200} y={-118} width={largo + 400} height={236} fill="#d9c49a" stroke={L} strokeWidth={5} />
      <rect x={-200} y={-96} width={largo + 400} height={192} fill="#5c6370" stroke={L} strokeWidth={5} />
      {Array.from({ length: 22 }).map((_, i) => <rect key={i} x={i * 130 - 200} y={-7} width={72} height={14} rx={4} fill="#fff" />)}
      {coche(0, 1, '#ff595e', 6)}
      {coche(1, -1, '#ffca3a', 4.5)}
    </g>
  );
};

export const DiagramaCenital = ({ lineas, deformar, insignias, camino, lejos, titulo, duracionFrames, cuenta }: Props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tema = getTema(cuenta);
  const dur = Math.max(1, duracionFrames);
  const durS = dur / fps;
  const salida = 1; // sin desvanecer al final: el corte lo hace la transición (se veía oscuro)

  const lista: Linea[] = (lineas && lineas.length ? lineas : [{ forma: 'recta' }]).slice(0, 3);
  const n = lista.length;
  const xsDef = n === 1 ? [0.5] : n === 2 ? [0.3, 0.7] : [0.2, 0.5, 0.8];
  const xs = lista.map((l, i) => Math.max(0.12, Math.min(0.88, typeof l.x === 'number' ? l.x : xsDef[i])));
  const ordenX = [...xs].sort((a, b) => a - b);
  let hueco = 1;
  for (let i = 1; i < ordenX.length; i++) hueco = Math.min(hueco, ordenX[i] - ordenX[i - 1]);
  const huecoPx = n === 1 ? 600 : Math.max(160, hueco * W);
  const A = Math.min(150, huecoPx * 0.27); // amplitud de zigzag/curva/ondas
  const Aext = Math.min(170, huecoPx * 0.34); // cuánto se tuerce la recta
  const yTop = titulo ? 560 : 440;

  // ── Deformación ──
  const defLineas = (deformar ? (Array.isArray(deformar.linea) ? deformar.linea : [deformar.linea ?? 0]) : []).map(Number).filter((i) => i >= 0 && i < n);
  const hayDef = defLineas.length > 0;
  // ── Camino ──
  let caminoX = 0.5;
  if (camino === 'vertical') {
    const dist = (c: number) => Math.min(...xs.map((x) => Math.abs(x - c)));
    caminoX = dist(0.5) >= 0.15 ? 0.5 : dist(0.07) >= dist(0.93) ? 0.07 : 0.93;
  }
  
  // ── Lejos: esquina de abajo con más espacio ──
  const lejosPos = (() => {
    if (!lejos?.iconoSvg) return null;
    const ancho = lista.map((l, i) => {
      const forma = String(l.forma ?? 'recta');
      const def = defLineas.includes(i);
      return 22 + (forma === 'tramos' ? 0 : forma === 'recta' ? (def ? Aext * 0.25 : 0) : A * (def ? 1.0 : 0.75));
    });
    const caminoMedio = camino === 'vertical' ? [{ x: caminoX, a: 120 }] : [];
    const libreIzq = Math.min(...lista.map((_, i) => xs[i] * W - ancho[i]), ...caminoMedio.map((c) => c.x * W - c.a));
    const libreDer = Math.min(...lista.map((_, i) => W - xs[i] * W - ancho[i]), ...caminoMedio.map((c) => W - c.x * W - c.a));
    const x = typeof lejos.x === 'number' ? lejos.x : libreIzq >= libreDer ? 0.11 : 0.89;
    // Si no cabe a un lado de las líneas, va más chico debajo de donde terminan (y las líneas se acortan)
    const abajo = typeof lejos.y !== 'number' && Math.max(libreIzq, libreDer) < 150;
    const y = typeof lejos.y === 'number' ? lejos.y : abajo ? 1360 / 1920 : 1310 / 1920;
    return { x: Math.max(0.1, Math.min(0.9, x)) * W, y: Math.max(0.1, Math.min(0.72, y)) * 1920, s: abajo ? 0.72 : 1, abajo };
  })();
  const yBot = lejosPos?.abajo ? 1240 : 1330;
  const caminoY = (yTop + yBot) / 2;

  const tipo = deformar?.tipo === 'empuje' ? 'empuje' : 'calor';
  const inicios = lista.map((l, i) => {
    if (l.dibujar === false || l.dibujar === null || (typeof l.dibujar === 'number' && l.dibujar < 0)) return null;
    const s = typeof l.dibujar === 'number' ? l.dibujar : i * 0.5;
    return Math.max(0, Math.min(s * fps, dur - 1.3 * fps));
  });
  const DIBUJO = Math.round(1.0 * fps);
  const finDibujo = Math.max(0, ...inicios.map((s) => (s === null ? 0 : s + DIBUJO)));
  const enDef = hayDef && deformar ? Math.max(0, Math.min((typeof deformar.en === 'number' ? deformar.en * fps : Math.max(finDibujo + 0.3 * fps, dur * 0.4)), dur - 0.8 * fps)) : Infinity;
  const calorK = hayDef ? interpolate(frame, [enDef - 0.35 * fps, enDef + 0.3 * fps], [0, 1], CLAMP) : 0;
  const durCierre = Math.max(0.6 * fps, Math.min(1.5 * fps, dur - enDef - 0.6 * fps)); // tramos: cuánto tardan en cerrar los huecos

  // ── Cámara: se acerca sola y da un golpecito cuando se deforma ──
  const golpe = hayDef ? interpolate(frame - enDef, [0, 5, 22], [0, 1, 0], CLAMP) : 0;
  const zoom = interpolate(frame, [0, dur], [1.0, 1.06], CLAMP) + golpe * 0.025;
  const sx = golpe * 5 * Math.sin(frame * 2.3);
  const sy = golpe * 4 * Math.cos(frame * 1.7);

  // ── Líneas ya calculadas ──
  const datos = lista.map((l, i) => {
    const forma = ['recta', 'zigzag', 'curva', 'ondas', 'tramos'].includes(String(l.forma)) ? String(l.forma) : 'recta';
    const color = l.color || PALETA[i % PALETA.length] || tema.colorPrimario;
    const g = Math.max(14, Math.min(60, l.grosor ?? (n === 3 ? 28 : 34)));
    const deforma = defLineas.includes(i);
    const kSpring = deforma ? spring({ frame: frame - enDef, fps, config: forma === 'recta' ? { damping: 7, stiffness: 60, mass: 1.1 } : { damping: 10, stiffness: 80 } }) : 0;
    // tramos: los segmentos crecen poco a poco (sin rebote) hasta cerrar los huecos
    const k = forma === 'tramos' ? (deforma ? interpolate(frame, [enDef, enDef + durCierre], [0, 1], { ...CLAMP, easing: Easing.inOut(Easing.quad) }) : 0) : kSpring;
    const vib = deforma ? calorK * (forma === 'recta' ? 4 : 0) : 0;
    const lado = n === 1 ? -1 : xs[i] < 0.5 ? -1 : 1; // la recta se dobla hacia afuera
    const geo = armarLinea(forma === 'tramos' ? 'recta' : forma, xs[i] * W, yTop, yBot, A, Aext, forma === 'tramos' ? 0 : k, tipo, frame, vib, lado);
    const ini = inicios[i];
    // Si empieza al inicio de la escena, el primer cuadro ya trae un 25% dibujado (nunca pasto vacío)
    const p = ini === null ? 1 : interpolate(frame, [ini, ini + DIBUJO], [ini <= 0 ? 0.25 : 0, 1], { ...CLAMP, easing: Easing.inOut(Easing.cubic) });
    const tramos = forma === 'tramos' ? armarTramos(xs[i] * W, yTop, yBot, l.segmentos ?? 7, l.huecos ?? 0.35, k, p) : null;
    return { l, i, forma, color, g, deforma, k, geo, p, ini, lado, tramos };
  });

  // Etiquetas: si se enciman con la vecina, una baja un poco
  const fsEtiqueta = n === 3 ? 44 : 52;
  const anchoEt = (t?: string) => (t ? cortar(t, 14).length * fsEtiqueta * 0.68 + 64 : 0);
  const bajar: boolean[] = lista.map(() => false);
  const porX = datos.map((d) => d.i).sort((a, b) => xs[a] - xs[b]);
  for (let j = 1; j < porX.length; j++) {
    const a = porX[j - 1];
    const b = porX[j];
    if (!lista[a].etiqueta || !lista[b].etiqueta || bajar[a]) continue;
    if (Math.abs(xs[a] - xs[b]) * W < (anchoEt(lista[a].etiqueta) + anchoEt(lista[b].etiqueta)) / 2 + 12) bajar[b] = true;
  }
  const cajasEt = lista.map((l, i) => {
    const w = anchoEt(l.etiqueta);
    const h = fsEtiqueta + 36;
    // nunca en la franja de subtítulos (y 700-1250)
    return l.etiqueta ? { x: Math.max(w / 2 + 52, Math.min(W - w / 2 - 52, xs[i] * W)), y: Math.min(yTop - 70 + (bajar[i] ? 100 : 0), BANDA_SUB[0] - h / 2 - 10), w, h } : null;
  });

  // Insignias: dónde van (se calcula una vez). Nunca en la franja de subtítulos, ni encima de etiquetas, del título u otra insignia.
  const listaIns = (insignias ?? []).slice(0, 4);
  const puestas: { x: number; y: number; w: number; h: number }[] = [];
  const posIns = listaIns.map((ins, j) => {
    const texto = cortar(ins.texto, 12);
    const circulo = texto.length <= 3;
    const fs = circulo ? 58 : texto.length <= 8 ? 52 : 44;
    const w = circulo ? 150 : texto.length * fs * 0.68 + 80;
    const h = circulo ? 150 : fs + 40;
    const xPedida = Math.max(0.15, Math.min(0.85, typeof ins.x === 'number' ? ins.x : n === 2 ? 0.5 : 0.78)) * W;
    const x = Math.max(w / 2 + 70, Math.min(W - w / 2 - 70, xPedida)); // que no se corte en la orilla
    const yPedida = Math.max(0.05, Math.min(0.75, typeof ins.y === 'number' ? ins.y : 0.33)) * 1920;
    const techo = (titulo ? 350 : 70) + h / 2;
    const encima = (a: { x: number; y: number; w: number; h: number }, y: number, m: number) => Math.abs(a.x - x) < (a.w + w) / 2 + m && Math.abs(a.y - y) < (a.h + h) / 2 + m;
    const choca = (y: number) =>
      y < techo || y + h / 2 > PISO_INS || (y + h / 2 > BANDA_SUB[0] && y - h / 2 < BANDA_SUB[1]) ||
      cajasEt.some((c) => c && encima(c, y, 14)) || puestas.some((c) => encima(c, y, 16));
    // Primero donde la pidieron; si no se puede, arriba de la franja (lo más cerca posible); abajo solo si arriba no cabe
    const arriba: number[] = [];
    for (let m = 0; m < 10; m++) arriba.push(BANDA_SUB[0] - h / 2 - 12 - m * (h / 2 + 10));
    const abajo = [BANDA_SUB[1] + h / 2 + 12];
    const candidatos = [yPedida, ...arriba.filter((c) => c >= techo - 1), ...abajo];
    const y = candidatos.find((c) => !choca(c)) ?? BANDA_SUB[0] - h / 2 - 12;
    puestas.push({ x, y, w, h });
    return { texto, circulo, fs, x, y, j };
  });

  return (
    <AbsoluteFill style={{ opacity: salida, overflow: 'hidden', background: '#7cd35a' }}>
      <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px) scale(${zoom})`, transformOrigin: '540px 900px' }}>
        <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          <defs>
            <radialGradient id="sombra-nube">
              <stop offset="0" stopColor="#1d4a1a" stopOpacity={0.16} />
              <stop offset="0.7" stopColor="#1d4a1a" stopOpacity={0.08} />
              <stop offset="1" stopColor="#1d4a1a" stopOpacity={0} />
            </radialGradient>
            {/* userSpaceOnUse: una línea recta vertical tiene ancho 0 y con objectBoundingBox el brillo desaparecería */}
            <filter id="brillo-calor" filterUnits="userSpaceOnUse" x={-300} y={-300} width={1680} height={2520}>
              <feGaussianBlur stdDeviation={16} />
            </filter>
          </defs>
          <Pasto f={frame} />
          {camino === 'horizontal' ? <g transform={`translate(-200 ${caminoY})`}><Camino f={frame} /></g> : null}
          {camino === 'vertical' ? <g transform={`translate(${caminoX * W} -240) rotate(90)`}><Camino f={frame} /></g> : null}
          {[[-10, 660, 0.9], [1090, 860, 1], [-20, 1560, 1.1], [1100, 1700, 0.95], [-30, 120, 1], [1100, 260, 0.9]].map(([x, y, s], i) => <Arbusto key={i} x={x} y={y} s={s} f={frame} i={i} />)}
          {lejosPos && lejos?.iconoSvg ? (
            <g transform={`translate(${lejosPos.x} ${lejosPos.y}) scale(${lejosPos.s * (1 + Math.sin(frame / 24) * 0.02)})`}>
              <rect x={-84} y={-80} width={168} height={160} rx={32} fill="#00000026" transform="translate(8 10)" />
              <rect x={-84} y={-80} width={168} height={160} rx={32} fill="#e6d3a3" stroke={L} strokeWidth={5} />
              <image href={`data:image/svg+xml;utf8,${encodeURIComponent(lejos.iconoSvg.replaceAll('currentColor', L))}`} x={-64} y={-68} width={128} height={128} />
            </g>
          ) : null}

          {/* Líneas */}
          {datos.map(({ i, color, g, deforma, geo, p, l, tramos }) => {
            if (p <= 0.001) return null;
            const caliente = deforma && tipo === 'calor' ? calorK : 0;
            const pulso = 0.75 + 0.25 * Math.sin(frame / 4 + i);
            const colorVivo = color;
            // tramos ya vienen recortados por el dibujo (cada segmento es un subtrazo); las demás usan strokeDashoffset
            const dash = tramos ? {} : { pathLength: 1, strokeDasharray: '1 1', strokeDashoffset: 1 - p };
            const d = tramos ? tramos.d : geo.d;
            const dOut = tramos ? tramos.dContorno : geo.d;
            const cap = tramos ? 'butt' : 'round';
            const cabeza = geo.enFraccion(p);
            const flujo = interpolate(p, [0.95, 1], [0, 1], CLAMP);
            if (!d) return null;
            return (
              <g key={i}>
                <path d={dOut} transform="translate(10 12)" fill="none" stroke="#00000030" strokeWidth={g + 14} strokeLinecap={cap} strokeLinejoin="round" {...dash} />
                {caliente ? <path d={geo.d} fill="none" stroke="#ff8a00" strokeOpacity={0.75 * caliente * pulso} strokeWidth={g + 70} strokeLinecap="round" strokeLinejoin="round" filter="url(#brillo-calor)" /> : null}
                <path d={dOut} fill="none" stroke={L} strokeWidth={g + 12} strokeLinecap={cap} strokeLinejoin="round" {...dash} />
                <path d={d} fill="none" stroke={colorVivo} strokeWidth={g} strokeLinecap={cap} strokeLinejoin="round" {...dash} />
                {caliente ? <path d={d} fill="none" stroke="#ffd166" strokeOpacity={caliente * (0.55 + 0.25 * Math.sin(frame / 3 + i))} strokeWidth={g * 0.38} strokeLinecap={cap} strokeLinejoin="round" {...dash} /> : null}
                <path d={d} transform={`translate(${-g * 0.2} 0)`} fill="none" stroke="#fff" strokeOpacity={0.4} strokeWidth={Math.max(4, g * 0.2)} strokeLinecap={cap} strokeLinejoin="round" {...dash} />
                {flujo > 0 ? <path d={d} fill="none" stroke="#fff" strokeOpacity={0.55 * flujo} strokeWidth={Math.max(4, g * 0.18)} strokeLinecap="round" strokeDasharray="16 54" strokeDashoffset={frame * 3} /> : null}
                {tramos && deforma ? tramos.uniones.map((yu, j) => {
                  // Chispa verde en cada unión cuando el hueco se cierra (de abajo hacia arriba)
                  const t = frame - (enDef + durCierre * 0.92) - j * 2;
                  if (t < 0) return null;
                  const sp = spring({ frame: t, fps, config: { damping: 9, stiffness: 170 } });
                  const brillo = interpolate(t, [0, 14], [1.25, 0.6], CLAMP) * (1 + 0.12 * Math.sin(frame / 3 + j));
                  const x0 = geo.puntoT(0).x;
                  return (
                    <g key={`u${j}`} transform={`translate(${x0} ${yu}) scale(${sp * brillo}) rotate(${frame * 2 + j * 20})`}>
                      {[0, 1, 2, 3, 4, 5, 6, 7].map((r) => {
                        const a = (r * Math.PI) / 4;
                        const r1 = r % 2 ? 42 : 62;
                        return (
                          <g key={r}>
                            <path d={`M ${Math.cos(a) * 20} ${Math.sin(a) * 20} L ${Math.cos(a) * r1} ${Math.sin(a) * r1}`} stroke={L} strokeWidth={13} strokeLinecap="round" />
                            <path d={`M ${Math.cos(a) * 20} ${Math.sin(a) * 20} L ${Math.cos(a) * r1} ${Math.sin(a) * r1}`} stroke="#4ade80" strokeWidth={7} strokeLinecap="round" />
                          </g>
                        );
                      })}
                      <circle r={17} fill="#86efac" stroke={L} strokeWidth={5} />
                      <circle r={6} fill="#fff" />
                    </g>
                  );
                }) : null}
                {l.nodos && !tramos ? geo.nodos.map((nd, j) => {
                  const ap = interpolate(p, [nd.frac - 0.02, nd.frac + 0.04], [0, 1], CLAMP);
                  if (ap <= 0) return null;
                  return (
                    <g key={j} transform={`translate(${nd.x} ${nd.y}) scale(${ap})`}>
                      <circle r={g * 0.78} fill={mezclar(color, L, 0.18)} stroke={L} strokeWidth={5} />
                      <circle cx={-g * 0.22} cy={-g * 0.22} r={g * 0.2} fill="#ffffff88" />
                    </g>
                  );
                }) : null}
                {p < 1 ? (
                  <g transform={`translate(${cabeza.x} ${cabeza.y})`}>
                    <circle r={g * 0.75 + 6 + Math.sin(frame / 2) * 2} fill="#fff" stroke={L} strokeWidth={5} />
                    {[0, 1, 2, 3].map((j) => {
                      const a = (j * Math.PI) / 2 + frame / 5;
                      const r0 = g * 0.75 + 16;
                      return <path key={j} d={`M ${Math.cos(a) * r0} ${Math.sin(a) * r0} L ${Math.cos(a) * (r0 + 14)} ${Math.sin(a) * (r0 + 14)}`} stroke="#fff3a0" strokeWidth={5} strokeLinecap="round" />;
                    })}
                  </g>
                ) : null}
              </g>
            );
          })}

          {/* Vibración, ondas de calor y flechas de empuje */}
          {datos.filter((d) => d.deforma && d.p > 0.5).map(({ i, g, geo, forma, lado }) => {
            const fuerte = forma === 'recta';
            const recto = forma === 'recta' || forma === 'tramos';
            const marcas = fuerte ? [0.3, 0.55, 0.8] : [0.5];
            return (
              <g key={`v${i}`} opacity={calorK}>
                {marcas.map((t, j) => {
                  const pt = geo.puntoT(t);
                  const visible = Math.floor(frame / 3 + j) % 2 === 0;
                  const off = g / 2 + 26 + (recto ? A * 0.25 : A * 1.35);
                  if (!visible) return null;
                  return (
                    <g key={j} transform={`translate(${pt.x} ${pt.y})`}>
                      <path d={`M ${-off} -26 q -14 26 0 52 M ${-off - 18} -18 q -10 18 0 36`} stroke={L} strokeWidth={5} strokeLinecap="round" fill="none" />
                      <path d={`M ${off} -26 q 14 26 0 52 M ${off + 18} -18 q 10 18 0 36`} stroke={L} strokeWidth={5} strokeLinecap="round" fill="none" />
                    </g>
                  );
                })}
                {tipo === 'calor' ? [0, 1, 2, 3, 4, 5].map((j) => {
                  const fase = ((frame + j * 11) % 40) / 40;
                  const pt = geo.puntoT(0.12 + (j / 6) * 0.8);
                  const ladoOnda = j % 2 ? 1 : -1;
                  const x = pt.x + ladoOnda * (g / 2 + 40 + (recto ? 30 : A) + fase * 40);
                  return <path key={`o${j}`} d={`M ${x} ${pt.y + 20 - fase * 50} q 9 -11 0 -22 q -9 -11 0 -22`} stroke="#ff6b1a" strokeWidth={6} strokeLinecap="round" fill="none" opacity={Math.sin(Math.PI * fase)} />;
                }) : (() => {
                  const pt = geo.puntoT(0.5);
                  const vaiven = Math.sin(frame / 4) * 10;
                  // La flecha empuja desde el lado contrario hacia donde se dobla la línea
                  const x = pt.x - lado * (g / 2 + 40 + (recto ? 0 : A * 1.4) + vaiven);
                  return (
                    <g transform={`translate(${x} ${pt.y}) scale(${-lado} 1)`}>
                      <path d="M 0 0 l 70 -50 l 0 26 l 80 0 l 0 48 l -80 0 l 0 26 z" fill="#ff4d6d" stroke={L} strokeWidth={5} strokeLinejoin="round" />
                    </g>
                  );
                })()}
              </g>
            );
          })}
          <SombrasNubes f={frame} />
        </svg>

        {/* Etiquetas de cada línea (arriba, donde termina) */}
        {datos.map(({ l, i, color, p }) => {
          if (!l.etiqueta) return null;
          const ap = spring({ frame: frame - ((datos[i].ini ?? -40) + DIBUJO * 0.8), fps, config: { damping: 11, stiffness: 160 } });
          if (p < 0.6 && datos[i].ini !== null) return null;
          const caja = cajasEt[i]!;
          const y = caja.y + Math.sin(frame / 18 + i) * 4;
          const x = caja.x;
          return (
            <div key={`e${i}`} style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%) scale(${ap})`, display: 'flex', alignItems: 'center', gap: 12,
              background: '#fff', border: `6px solid ${L}`, borderRadius: 999, padding: '8px 24px 8px 14px', boxShadow: `6px 7px 0 ${L}`, whiteSpace: 'nowrap' }}>
              <div style={{ width: 30, height: 30, borderRadius: 30, background: color, border: `4px solid ${L}` }} />
              <span style={{ fontFamily: SANS, fontWeight: 900, fontSize: fsEtiqueta, color: L, textTransform: 'uppercase', lineHeight: 1 }}>{cortar(l.etiqueta, 14)}</span>
            </div>
          );
        })}

        {/* Insignias que rebotan */}
        {(insignias ?? []).slice(0, 4).map((ins, j) => {
          const en = Math.max(0, Math.min((typeof ins.en === 'number' ? ins.en : 0.6 + j * 0.6) * fps, dur - 0.5 * fps));
          const s = spring({ frame: frame - en, fps, config: { damping: 8, stiffness: 150 } });
          if (s <= 0.01) return null;
          const { texto, circulo, fs: fsIns, x, y } = posIns[j];
          const bg = ins.color || ['#ff6b1a', '#22c55e', '#ef4444', '#3b82f6'][j % 4];
          return (
            <div key={`i${j}`} style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%) scale(${s}) rotate(${Math.sin(frame / 12 + j) * 4 - 3}deg)`,
              background: bg, border: `6px solid ${L}`, borderRadius: 999, boxShadow: `8px 9px 0 ${L}`, whiteSpace: 'nowrap',
              ...(circulo ? { width: 150, height: 150, display: 'flex', alignItems: 'center', justifyContent: 'center' } : { padding: '14px 34px' }) }}>
              <span style={{ fontFamily: SANS, fontWeight: 900, fontSize: fsIns, color: '#fff', WebkitTextStroke: `9px ${L}`, paintOrder: 'stroke fill', textTransform: 'uppercase', lineHeight: 1, letterSpacing: 1 }}>{texto}</span>
            </div>
          );
        })}
      </AbsoluteFill>

      {/* Tinte cálido cuando hace calor */}
      {hayDef && tipo === 'calor' ? <AbsoluteFill style={{ background: 'radial-gradient(ellipse 80% 60% at 50% 50%, #ff9a1f00 30%, #ff7a1a55 100%)', opacity: calorK * (0.8 + 0.2 * Math.sin(frame / 6)), pointerEvents: 'none' }} /> : null}

      {titulo ? (
        <div style={{ position: 'absolute', top: 150, left: 50, right: 50, textAlign: 'center', fontFamily: SANS, fontWeight: 900, fontSize: 84, textTransform: 'uppercase', lineHeight: 0.98,
          color: '#fff', WebkitTextStroke: `11px ${L}`, paintOrder: 'stroke fill', textShadow: `6px 7px 0 ${L}`,
          transform: `translateY(${interpolate(spring({ frame, fps, config: { damping: 13, stiffness: 140 } }), [0, 1], [-260, 0])}px) rotate(${Math.sin(frame / 30) * 0.8}deg)` }}>{titulo}</div>
      ) : null}
    </AbsoluteFill>
  );
};
