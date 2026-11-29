/* Objetos: escena hecha con la biblioteca de íconos, caras y personitas.
 * Modos:
 *   centro     un objeto grande con rayos girando atrás
 *   versus     dos cosas frente a frente con "VS"
 *   fila       2 a 3 en fila
 *   cuadricula 4 a 8 en cuadrícula
 *   orbita     uno al centro y los demás girando alrededor
 *   lluvia     el/los objetos caen del cielo y se apilan
 * Cada objeto aparece con rebote (escalonado o en `aparece`), flota, y puede salir `tachado`.
 */
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Icono } from './Icono';
import { Avatar, type AvatarProps } from '../personajes/Avatar';
import { Peep, type PeepProps } from '../personajes/Peep';
import { getTema } from '../temas';
import { SANS } from '../fuentes';
import { FondoLook } from '../estilos/looks/looks';

export interface ItemObjeto {
  icono?: string;
  iconoSvg?: string;
  avatar?: AvatarProps;
  peep?: PeepProps;
  texto?: string;
  tachado?: boolean;
  aparece?: number;
  color?: string;
  efecto?: 'crece' | 'burbujas' | 'vapor' | 'brilla';
  estado?: 'nuevo' | 'viejo'; // viejo = gris y apagado (para comparar dos versiones del mismo objeto) // el objeto cambia mientras se ve (un proceso: la masa que se infla, el pan que suelta vapor)
}
type Modo = 'centro' | 'versus' | 'fila' | 'cuadricula' | 'orbita' | 'lluvia';
interface Props { items: ItemObjeto[]; modo?: Modo; titulo?: string; cantidad?: number; colorFondo?: string; look?: string; duracionFrames: number; cuenta?: string }

const azar = (n: number) => {
  const x = Math.sin(n * 91.7 + 13.3) * 43758.5453;
  return x - Math.floor(x);
};

const Contenido = ({ it, tamano, color }: { it: ItemObjeto; tamano: number; color: string }) => {
  if (it.peep) return <Peep alto={tamano * 1.4} {...it.peep} />;
  if (it.avatar) return <Avatar tamano={tamano} {...it.avatar} />;
  return <Icono svg={it.iconoSvg} tamano={tamano} color={it.color ?? color} style={{ filter: 'drop-shadow(0 18px 18px rgba(0,0,0,0.35))' }} />;
};

const Tacha = ({ t, tamano }: { t: number; tamano: number }) => {
  const p = interpolate(t, [0, 8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const q = interpolate(t, [5, 13], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const L = tamano * 1.15;
  return (
    <svg width={tamano} height={tamano} style={{ position: 'absolute', left: '50%', top: tamano / 2, transform: 'translate(-50%, -50%)', overflow: 'visible' }}>
      <line x1={0} y1={0} x2={tamano} y2={tamano} stroke="#ef4444" strokeWidth={tamano * 0.09} strokeLinecap="round" strokeDasharray={L * 1.3} strokeDashoffset={L * 1.3 * (1 - p)} />
      <line x1={tamano} y1={0} x2={0} y2={tamano} stroke="#ef4444" strokeWidth={tamano * 0.09} strokeLinecap="round" strokeDasharray={L * 1.3} strokeDashoffset={L * 1.3 * (1 - q)} />
    </svg>
  );
};

const Etiqueta = ({ texto, color, tamano = 52 }: { texto: string; color: string; tamano?: number }) => (
  <div style={{ marginTop: 18, fontFamily: SANS, fontWeight: 900, fontSize: tamano, color: '#111', background: '#fff', padding: '8px 26px', borderRadius: 999, border: `5px solid ${color}`, whiteSpace: 'nowrap', textAlign: 'center' }}>{texto}</div>
);

export const Objetos = ({ items = [], modo, titulo, cantidad = 26, colorFondo, look, duracionFrames, cuenta }: Props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tema = getTema(cuenta);
  const acento = tema.colorPrimario;
  const lista = items.slice(0, 8);
  const m: Modo = modo ?? (lista.length <= 1 ? 'centro' : lista.length === 2 ? 'versus' : lista.length === 3 ? 'fila' : 'cuadricula');
  // Cuándo entra cada uno: lo que diga `aparece`, o repartidos en la primera mitad de la escena
  // el primero entra de inmediato (antes había medio segundo de pantalla vacía)
  const inicio = (i: number) => (lista[i]?.aparece !== undefined ? (i === 0 ? Math.min(2, lista[i].aparece! * fps) : lista[i].aparece! * fps) : m === 'versus' ? 1 + i * 6 : 1 + (i * duracionFrames * 0.5) / Math.max(1, lista.length)); // en versus entran casi juntos (antes la pantalla quedaba vacía 1 s)

  // en la caricatura, el mismo cielo con pasto (antes salía un fondo oscuro que rompía el estilo)
  const fondo = look === 'cartoon' && !colorFondo ? <FondoLook look="cartoon" /> : (
    <AbsoluteFill style={{ background: colorFondo ?? tema.gradiente }}>
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 46%, ${acento}55 0%, transparent 55%)` }} />
      {m === 'centro' || m === 'orbita' ? (
        <div style={{ position: 'absolute', left: '50%', top: '46%', width: 2400, height: 2400, transform: `translate(-50%, -50%) rotate(${frame * 0.4}deg)`, opacity: 0.18,
          background: `repeating-conic-gradient(from 0deg, ${acento} 0deg 9deg, transparent 9deg 22.5deg)`, maskImage: 'radial-gradient(circle, #000 0%, transparent 60%)', WebkitMaskImage: 'radial-gradient(circle, #000 0%, transparent 60%)' }} />
      ) : null}
    </AbsoluteFill>
  );

  // Un objeto en (x, y) con su entrada, flote y tacha
  const Pieza = ({ it, i, x, y, tamano, giro = 0 }: { it: ItemObjeto; i: number; x: number; y: number; tamano: number; giro?: number }) => {
    const t = frame - inicio(i);
    if (t < 0) return null;
    const s = spring({ frame: t, fps, config: { damping: 9, stiffness: 170 } });
    const flota = Math.sin((frame + i * 20) / 18) * 12;
    const rot = interpolate(s, [0, 1], [-25, 0]) + Math.sin((frame + i * 9) / 25) * 3 + giro;
    // "crece": se infla poco a poco y respira (como masa con levadura)
    const crece = it.efecto === 'crece' ? interpolate(t, [0, Math.max(20, duracionFrames - inicio(i))], [0.6, 1.25], { extrapolateRight: 'clamp' }) * (1 + Math.sin(t / 5) * 0.015) : 1;
    return (
      <div style={{ position: 'absolute', left: x, top: y + flota, transform: `translate(-50%, -50%) scale(${s}) rotate(${rot}deg)`, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ position: 'relative' }}>
          <div style={{ transform: `scale(${crece})`, transformOrigin: '50% 85%', filter: [look === 'cartoon' ? 'drop-shadow(6px 0 0 #1b1b1b) drop-shadow(-6px 0 0 #1b1b1b) drop-shadow(0 6px 0 #1b1b1b) drop-shadow(0 -6px 0 #1b1b1b)' : '', it.estado === 'viejo' ? 'grayscale(0.85) brightness(0.7) contrast(1.1)' : ''].join(' ').trim() || undefined }}><Contenido it={it} tamano={tamano} color={acento} /></div>
          {it.tachado ? <Tacha t={t - 12} tamano={tamano} /> : null}
          {it.efecto === 'burbujas' || it.efecto === 'crece' ? Array.from({ length: 9 }, (_, k) => {
            const v = ((t + k * 11) % 50) / 50;
            const bx = tamano * (0.2 + ((k * 37) % 60) / 100) + Math.sin(t / 7 + k) * 10;
            const r = tamano * (0.03 + (k % 3) * 0.015) * (0.6 + v * 0.8);
            return <div key={k} style={{ position: 'absolute', left: bx - r, top: tamano * (0.55 - v * 0.75) - r, width: r * 2, height: r * 2, borderRadius: '50%', border: '4px solid #1b1b1b', background: 'radial-gradient(circle at 35% 35%, #ffffff, #bfe8ff 60%, #8ecae6)', opacity: v < 0.85 ? 1 : (1 - v) / 0.15 }} />;
          }) : null}
          {it.efecto === 'vapor' ? [0, 1, 2].map((k) => { const v = ((t + k * 14) % 42) / 42; return <svg key={k} width={60} height={120} viewBox="0 0 60 120" style={{ position: 'absolute', left: tamano * (0.3 + k * 0.2) - 30, top: tamano * 0.1 - v * tamano * 0.4 - 120, opacity: 1 - v }}><path d="M30 115 q 20 -25 0 -50 q -20 -25 0 -55" fill="none" stroke="#fff" strokeWidth={12} strokeLinecap="round" /><path d="M30 115 q 20 -25 0 -50 q -20 -25 0 -55" fill="none" stroke="#1b1b1b" strokeWidth={4} strokeLinecap="round" opacity={0.4} /></svg>; }) : null}
          {it.efecto === 'brilla' ? [0, 1, 2, 3].map((k) => { const v = ((t + k * 8) % 32) / 32; const a = k * 1.7; return <svg key={k} width={70} height={70} viewBox="-14 -14 28 28" style={{ position: 'absolute', left: tamano / 2 + Math.cos(a) * tamano * 0.55 - 35, top: tamano / 2 + Math.sin(a) * tamano * 0.5 - 35, transform: `scale(${Math.sin(v * Math.PI)})` }}><path d="M 0 -12 L 3 -3 L 12 0 L 3 3 L 0 12 L -3 3 L -12 0 L -3 -3 Z" fill="#ffd23f" stroke="#1b1b1b" strokeWidth={2} /></svg>; }) : null}
        </div>
        {it.texto ? <Etiqueta texto={it.texto} color={acento} tamano={tamano > 400 ? 64 : 48} /> : null}
      </div>
    );
  };

  let cuerpo: React.ReactNode = null;
  // en caricatura el objeto llena la pantalla (antes quedaba chico en medio de mucho cielo)
  if (m === 'centro') cuerpo = lista.slice(0, 1).map((it, i) => <Pieza key={i} it={it} i={i} x={540} y={look === 'cartoon' ? 820 : 900} tamano={look === 'cartoon' ? 760 : 540} />);
  if (m === 'versus') {
    const vs = spring({ frame: frame - inicio(1) - 6, fps, config: { damping: 8 } });
    cuerpo = (
      <>
        {/* con título, todo baja un poco (error real: el título se encimaba con el primer objeto) */}
        <Pieza it={lista[0]} i={0} x={540} y={look === 'cartoon' ? (titulo ? 580 : 440) : (titulo ? 600 : 520)} tamano={look === 'cartoon' ? (titulo ? 410 : 470) : 380} />
        {lista[1] ? <Pieza it={lista[1]} i={1} x={540} y={look === 'cartoon' ? (titulo ? 1150 : 1090) : 1180} tamano={look === 'cartoon' ? (titulo ? 410 : 470) : 380} /> : null}
        <div style={{ position: 'absolute', left: look === 'cartoon' ? 870 : 540, top: look === 'cartoon' ? (titulo ? 880 : 770) : 850, transform: `translate(-50%, -50%) scale(${vs}) rotate(${-8 + Math.sin(frame / 4) * 3}deg)`, fontFamily: SANS, fontWeight: 900, fontSize: 150, color: '#fff', WebkitTextStroke: `14px #111`, paintOrder: 'stroke fill', textShadow: `8px 8px 0 ${acento}` }}>VS</div>
      </>
    );
  }
  // en caricatura más grandes (antes se veían chiquitos en mucho cielo)
  if (m === 'fila') cuerpo = lista.map((it, i) => <Pieza key={i} it={it} i={i} x={540} y={look === 'cartoon' ? 290 + i * 430 : 400 + i * 380} tamano={look === 'cartoon' ? 310 : 270} />);
  if (m === 'cuadricula') {
    const filas = Math.ceil(lista.length / 2);
    const paso = Math.min(440, 1050 / filas);
    // el bloque queda centrado en la zona útil (entre el título y los subtítulos)
    const y0 = 860 - ((filas - 1) * paso) / 2;
    cuerpo = lista.map((it, i) => <Pieza key={i} it={it} i={i} x={i % 2 === 0 ? 290 : 790} y={y0 + Math.floor(i / 2) * paso} tamano={Math.min(320, paso * 0.66)} />);
  }
  if (m === 'orbita') {
    cuerpo = (
      <>
        <Pieza it={lista[0]} i={0} x={540} y={860} tamano={360} />
        {lista.slice(1).map((it, j) => {
          const a = (j / (lista.length - 1)) * Math.PI * 2 + frame / 45;
          return <Pieza key={j} it={it} i={j + 1} x={540 + Math.cos(a) * 390} y={860 + Math.sin(a) * 390} tamano={190} giro={0} />;
        })}
      </>
    );
  }
  if (m === 'lluvia') {
    cuerpo = Array.from({ length: cantidad }, (_, k) => {
      const it = lista[k % Math.max(1, lista.length)];
      if (!it) return null;
      const t0 = 3 + (k / cantidad) * duracionFrames * 0.6;
      const t = frame - t0;
      if (t < 0) return null;
      const x = 120 + azar(k) * 840;
      const piso = 1330 - Math.floor(k / 7) * 70 - azar(k + 5) * 40; // se van apilando
      const caida = Math.min(piso, -200 + 0.5 * 4.2 * t * t);
      const rebote = caida >= piso ? Math.abs(Math.sin((t - Math.sqrt((piso + 200) / 2.1)) / 3)) * 30 * Math.exp(-(t - Math.sqrt((piso + 200) / 2.1)) / 8) : 0;
      const tam = 150 + azar(k + 9) * 90;
      return (
        <div key={k} style={{ position: 'absolute', left: x, top: caida - rebote, transform: `translate(-50%, -50%) rotate(${(azar(k + 2) - 0.5) * 90 + (caida < piso ? t * 6 : 0)}deg)` }}>
          <Contenido it={it} tamano={tam} color={acento} />
        </div>
      );
    });
  }

  const ts = spring({ frame, fps, config: { damping: 12 } });
  return (
    <AbsoluteFill>
      {fondo}
      {cuerpo}
      {titulo ? (
        <div style={{ position: 'absolute', zIndex: 10, top: m === 'versus' ? 150 : 170, left: 60, right: 60, textAlign: 'center', fontFamily: SANS, fontWeight: 900, fontSize: 86, WebkitTextStroke: '10px rgba(0,0,0,0.55)', paintOrder: 'stroke fill', lineHeight: 1, color: tema.colorTexto,
          transform: `translateY(${interpolate(ts, [0, 1], [-60, 0])}px)`, opacity: ts, textShadow: '0 6px 24px rgba(0,0,0,0.4)' }}>
          {titulo}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
