/* Base del estilo Pizarrón: fondo morado, pizarrón verde con marco de madera, gis de colores. */
import type { ReactNode } from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';

export const GIS: Record<string, string> = {
  blanco: '#f4f1ea', amarillo: '#ffe27a', azul: '#8fd3ff', rosa: '#ff9ec7', verde: '#a8f0b4', naranja: '#ffb36b',
};
export const gis = (c?: string) => (c ? GIS[c] ?? c : GIS.blanco);

export const FondoMorado = () => (
  <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 30%, #4b1f8a 0%, #2a0f57 55%, #170833 100%)' }}>
    <AbsoluteFill style={{ backgroundImage: 'radial-gradient(#ffffff14 2px, transparent 2px)', backgroundSize: '48px 48px' }} />
  </AbsoluteFill>
);

export type Superficie = 'pizarron' | 'pantalla' | 'pared' | 'cuaderno';

/** Color del texto según la superficie (gis, luz de pantalla, pintura, tinta). */
export const tinta = (c: string | undefined, sup: Superficie = 'pizarron') => {
  if (sup === 'cuaderno') return ({ azul: '#1d4ed8', rosa: '#db2777', amarillo: '#b45309', verde: '#15803d', naranja: '#c2410c' } as Record<string, string>)[c ?? ''] ?? '#1f2a44';
  if (sup === 'pantalla') return ({ azul: '#7dd3fc', rosa: '#f9a8d4', amarillo: '#fde047', verde: '#86efac', naranja: '#fdba74' } as Record<string, string>)[c ?? ''] ?? '#e8f4ff';
  return gis(c);
};

/** Superficie donde se explica: pizarrón, pantalla, pared o cuaderno. `children` va dentro (900 × 880 aprox). */
export const Superficie = ({ children, alto = 960, tipo = 'pizarron' }: { children: ReactNode; alto?: number; tipo?: Superficie }) => {
  if (tipo === 'pantalla') {
    return (
      <div style={{ position: 'absolute', left: 50, top: 170, width: 980, height: alto, background: '#111318', borderRadius: 34, padding: 26, boxSizing: 'border-box', boxShadow: '0 30px 80px rgba(0,0,0,0.6), inset 0 0 0 3px #2a2e38' }}>
        <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: 14, overflow: 'hidden', background: 'radial-gradient(ellipse at 50% 40%, #12305a 0%, #0a1830 70%, #060d1c 100%)' }}>
          <div style={{ position: 'absolute', inset: 0, backgroundImage: 'repeating-linear-gradient(180deg, #ffffff08 0 2px, transparent 2px 5px)' }} />
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, #ffffff14 0%, transparent 35%)' }} />
          {children}
        </div>
        <div style={{ position: 'absolute', left: '50%', bottom: -60, width: 160, height: 60, transform: 'translateX(-50%)', background: '#1a1d24' }} />
      </div>
    );
  }
  if (tipo === 'pared') {
    return (
      <div style={{ position: 'absolute', left: 0, right: 0, top: 120, height: alto + 120, overflow: 'hidden',
        background: '#8a3b2a', backgroundImage: 'linear-gradient(#5a2418 4px, transparent 4px), linear-gradient(90deg, #5a2418 4px, transparent 4px)', backgroundSize: '180px 70px' }}>
        <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 40%, #00000000 30%, #000000aa 100%)' }} />
        <div style={{ position: 'absolute', inset: '40px 60px' }}>{children}</div>
      </div>
    );
  }
  if (tipo === 'cuaderno') {
    return (
      <div style={{ position: 'absolute', left: 70, top: 170, width: 940, height: alto, background: '#fbfaf5', boxShadow: '0 30px 80px rgba(0,0,0,0.45)', transform: 'rotate(-1.2deg)',
        backgroundImage: 'linear-gradient(90deg, transparent 96px, #f2a7a7 96px, #f2a7a7 99px, transparent 99px), repeating-linear-gradient(180deg, transparent 0 62px, #a9c7ea 62px 64px)' }}>
        {[200, 480, 760].map((y) => <div key={y} style={{ position: 'absolute', left: 32, top: y, width: 30, height: 30, borderRadius: 30, background: '#2a0f57' }} />)}
        <div style={{ position: 'absolute', inset: '20px 30px 20px 110px' }}>{children}</div>
      </div>
    );
  }
  return <Pizarron alto={alto}>{children}</Pizarron>;
};

/** Pizarrón con marco. `children` va dentro del área verde (900 × 880 aprox). */
export const Pizarron = ({ children, alto = 960 }: { children: ReactNode; alto?: number }) => (
  <div style={{ position: 'absolute', left: 60, top: 170, width: 960, height: alto, background: '#7a4a22', borderRadius: 18, padding: 22, boxSizing: 'border-box', boxShadow: '0 30px 80px rgba(0,0,0,0.55)' }}>
    <div style={{
      position: 'relative', width: '100%', height: '100%', borderRadius: 8, overflow: 'hidden',
      background: 'radial-gradient(ellipse at 30% 20%, #3f7a5c 0%, #2c5c43 55%, #234a36 100%)',
      boxShadow: 'inset 0 0 60px rgba(0,0,0,0.45)',
    }}>
      {/* marcas de borrador */}
      <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(ellipse 260px 60px at 30% 40%, #ffffff0c, transparent), radial-gradient(ellipse 300px 70px at 70% 70%, #ffffff0a, transparent)' }} />
      {children}
    </div>
    <div style={{ position: 'absolute', left: 120, right: 120, bottom: -14, height: 18, background: '#5e3618', borderRadius: 6 }} />
  </div>
);

/** Salida suave al final de la escena. */
export const useSalida = (duracionFrames: number) => {
  const frame = useCurrentFrame();
  return 1 /* sin oscurecer al final: el corte a la siguiente escena lo hace Escena */;
};
