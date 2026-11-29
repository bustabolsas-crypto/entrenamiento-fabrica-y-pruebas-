/* Base del estilo Tech UI oscuro: colores, fondo con piso de grilla, vidrio, chips, íconos y textos de acento.
 * Referencia: videos tipo "Superpowers" (UI oscura, tarjetas de vidrio, brillos, piso de grilla en perspectiva).
 */
import type { CSSProperties, ReactNode } from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { MONO, SANS, SERIF } from '../../fuentes';

export const TU = {
  fondo: '#07070a',
  texto: '#f4f4f5',
  tenue: '#a1a1aa',
  muyTenue: '#52525b',
  ambar: '#f5b342',
  coral: '#e8765c',
  violeta: '#a78bfa',
  verde: '#34d399',
  azul: '#60a5fa',
  rosa: '#f472b6',
  rojo: '#ef4444',
  vidrio: 'rgba(22,22,28,0.86)',
  borde: 'rgba(255,255,255,0.12)',
};

export const COLORES: Record<string, string> = {
  ambar: TU.ambar, coral: TU.coral, violeta: TU.violeta, verde: TU.verde, azul: TU.azul, rosa: TU.rosa, rojo: TU.rojo,
};
export const color = (c?: string, porDefecto = TU.ambar) => (c ? COLORES[c] ?? c : porDefecto);

export { MONO, SANS, SERIF };

/** Valor 0→1 con rebote, empezando en `retraso` frames. */
export const useAparece = (retraso = 0, rigidez = 140, amortiguacion = 15) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - retraso, fps, config: { damping: amortiguacion, stiffness: rigidez, mass: 0.8 } });
};

/** Opacidad de salida en los últimos frames de la escena. */
export const useSalida = (duracionFrames: number, frames = 10) => {
  const frame = useCurrentFrame();
  return interpolate(frame, [duracionFrames - frames, duracionFrames], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
};

/** Fondo: negro, brillo de color y un piso de grilla en perspectiva que avanza despacio. */
export const FondoTech = ({ acento = TU.ambar, horizonte = 0.56 }: { acento?: string; horizonte?: number }) => {
  const frame = useCurrentFrame();
  const top = `${horizonte * 100}%`;
  return (
    <AbsoluteFill style={{ background: TU.fondo, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 38% at 50% ${horizonte * 100}%, ${acento}38 0%, ${acento}12 45%, transparent 75%)` }} />
      <div style={{
        position: 'absolute', top, left: '-100%', width: '300%', height: '120%',
        transformOrigin: 'top center', transform: 'perspective(700px) rotateX(74deg)',
        backgroundImage: 'linear-gradient(rgba(255,255,255,0.09) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,0.09) 2px, transparent 2px)',
        backgroundSize: '110px 110px',
        backgroundPosition: `0 ${frame * 1.2}px`,
        WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 18%, black 60%, transparent 100%)',
        maskImage: 'linear-gradient(to bottom, transparent 0%, black 18%, black 60%, transparent 100%)',
      }} />
      <div style={{ position: 'absolute', top, left: 0, right: 0, height: 2, background: `linear-gradient(90deg, transparent, ${acento}66, transparent)`, boxShadow: `0 0 40px ${acento}88` }} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.75) 100%)' }} />
    </AbsoluteFill>
  );
};

/** Escenario estándar: fondo + contenido centrado arriba de la franja de subtítulos + rótulo opcional. */
export const EscenarioTech = ({ children, acento, rotulo, duracionFrames, horizonte }: {
  children: ReactNode; acento?: string; rotulo?: string; duracionFrames: number; horizonte?: number;
}) => {
  const salida = useSalida(duracionFrames);
  return (
    <AbsoluteFill style={{ opacity: salida, fontFamily: SANS }}>
      <FondoTech acento={acento} horizonte={horizonte} />
      {rotulo ? <Rotulo texto={rotulo} /> : null}
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', paddingBottom: 400 }}>
        <div style={{ transform: 'scale(1.12)' }}>{children}</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Pastilla chiquita arriba al centro, ej. "obra/superpowers · MIT". */
export const Rotulo = ({ texto }: { texto: string }) => {
  const a = useAparece(2);
  return (
    <div style={{ position: 'absolute', top: 210, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: a, transform: `translateY(${(1 - a) * -20}px)` }}>
      <div style={{
        fontFamily: MONO, fontSize: 24, color: TU.tenue, padding: '8px 20px', borderRadius: 999,
        background: 'rgba(255,255,255,0.05)', border: `1px solid ${TU.borde}`, display: 'flex', gap: 10, alignItems: 'center',
      }}>
        <span style={{ width: 10, height: 10, borderRadius: 99, background: TU.verde, boxShadow: `0 0 10px ${TU.verde}` }} />
        {texto}
      </div>
    </div>
  );
};

export const Vidrio = ({ children, style, brillo }: { children: ReactNode; style?: CSSProperties; brillo?: string }) => (
  <div style={{
    background: TU.vidrio, border: `1.5px solid ${brillo ? `${brillo}88` : TU.borde}`, borderRadius: 24,
    boxShadow: `0 30px 90px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.06)${brillo ? `, 0 0 50px ${brillo}33` : ''}`,
    ...style,
  }}>
    {children}
  </div>
);

export const Chip = ({ children, colorChip = TU.tenue, style }: { children: ReactNode; colorChip?: string; style?: CSSProperties }) => (
  <span style={{
    fontFamily: MONO, fontSize: 22, color: colorChip, padding: '5px 14px', borderRadius: 999,
    border: `1.5px solid ${colorChip}66`, background: `${colorChip}14`, whiteSpace: 'nowrap', ...style,
  }}>{children}</span>
);

/** Texto de acento en cursiva serif, ej. "un agente por tarea", "¡solo!". */
export const Acento = ({ texto, colorTexto = TU.ambar, tamano = 72, retraso = 0, style }: {
  texto: string; colorTexto?: string; tamano?: number; retraso?: number; style?: CSSProperties;
}) => {
  const a = useAparece(retraso, 120, 13);
  return (
    <div style={{
      fontFamily: SERIF, fontStyle: 'italic', fontWeight: 500, fontSize: tamano, color: colorTexto,
      opacity: a, transform: `translateY(${(1 - a) * 30}px) rotate(-3deg)`, textShadow: `0 0 30px ${colorTexto}55`, ...style,
    }}>{texto}</div>
  );
};

/** Íconos simples dibujados con SVG (sin emojis ni logos de marcas). */
export const Icono = ({ nombre, tam = 40, colorIcono = TU.texto }: { nombre: string; tam?: number; colorIcono?: string }) => {
  const p = { fill: 'none', stroke: colorIcono, strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const formas: Record<string, ReactNode> = {
    rayo: <path {...p} d="M13 2 4 14h7l-1 8 9-12h-7l1-8z" />,
    estrella: <path {...p} fill={colorIcono} d="m12 2 3 6.5 7 .8-5.2 4.8 1.5 7L12 17.5 5.7 21l1.5-7L2 9.3l7-.8z" />,
    codigo: <path {...p} d="m8 6-6 6 6 6M16 6l6 6-6 6" />,
    robot: <g {...p}><rect x="4" y="7" width="16" height="12" rx="3" /><path d="M12 3v4M9 12h.01M15 12h.01M9 16h6" /></g>,
    check: <path {...p} d="m4 12 5 5L20 6" />,
    reloj: <g {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></g>,
    candado: <g {...p}><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></g>,
    chispa: <path {...p} d="M12 2v6M12 16v6M2 12h6M16 12h6M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3" />,
    carpeta: <path {...p} d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
    cerebro: <path {...p} d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 3 3h1V4zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-3 3h-1V4z" />,
    cohete: <path {...p} d="M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2M12 15l-3-3M9 12c1-5 5-9 12-9 0 7-4 11-9 12zM15 9h.01" />,
    dinero: <g {...p}><rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="3" /></g>,
    grafica: <path {...p} d="M3 3v18h18M7 15l4-4 3 3 6-7" />,
    usuario: <g {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></g>,
  };
  return <svg width={tam} height={tam} viewBox="0 0 24 24">{formas[nombre] ?? formas.chispa}</svg>;
};

/** Esfera con brillo (el "orbe" central de varias piezas). */
export const Orbe = ({ tam = 200, colorOrbe = TU.coral, icono = 'chispa', pulso = 0 }: { tam?: number; colorOrbe?: string; icono?: string; pulso?: number }) => (
  <div style={{
    width: tam, height: tam, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: `radial-gradient(circle at 35% 30%, #ffffffcc 0%, ${colorOrbe} 32%, ${colorOrbe}cc 60%, #00000066 100%)`,
    boxShadow: `0 0 ${60 + pulso * 40}px ${colorOrbe}aa, 0 0 ${140 + pulso * 60}px ${colorOrbe}55`,
  }}>
    <Icono nombre={icono} tam={tam * 0.42} colorIcono="#fff" />
  </div>
);
