/* BarrasComparacion — Barras 3D sobre una plataforma con brillo; cada barra crece y cuenta su valor.
 * Props: titulo? (string), barras ([{nombre, valor, color?}] 2-4), prefijo? (string), sufijo? (string),
 *        duracionFrames (number), cuenta? (string)
 */
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { getTema } from '../temas';
import { VideoBackground } from '../components/VideoBackground';

interface Barra {
  nombre: string;
  valor: number;
  color?: string;
}

interface BarrasComparacionProps {
  titulo?: string;
  barras: Barra[];
  prefijo?: string;
  sufijo?: string;
  duracionFrames: number;
  cuenta?: string;
}

const PALETA = ['#e07a5f', '#e9c46a', '#2a9d8f', '#8ab4f8'];

const formatear = (n: number) => Math.round(n).toLocaleString('es-MX');

// Aclara u oscurece un color hex para las caras de la barra.
const ajustar = (hex: string, factor: number) => {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * factor)));
  const r = c((n >> 16) & 255), g = c((n >> 8) & 255), b = c(n & 255);
  return `rgb(${r},${g},${b})`;
};

export const BarrasComparacion = ({
  titulo = '',
  barras,
  prefijo = '',
  sufijo = '',
  duracionFrames,
  cuenta,
}: BarrasComparacionProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tema = getTema(cuenta);

  const lista = (barras ?? []).slice(0, 4);
  const max = Math.max(1, ...lista.map((b) => b.valor));
  const ALTURA_MAX = 760;
  const ANCHO = lista.length <= 2 ? 250 : lista.length === 3 ? 200 : 165;
  const PROF = 34; // profundidad 3D

  const fadeOut = 1 /* sin oscurecer al final: el corte a la siguiente escena lo hace Escena */;
  const tituloIn = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const plataforma = spring({ frame: frame - 4, fps, config: { damping: 18, stiffness: 80 } });

  return (
    <AbsoluteFill style={{ background: tema.gradiente, opacity: fadeOut, fontFamily: 'Inter, system-ui, sans-serif' }}>
      <VideoBackground cuenta={cuenta} />

      {titulo ? (
        <div style={{
          position: 'absolute', top: 260, width: '100%', textAlign: 'center',
          color: tema.colorTexto, fontSize: 68, fontWeight: 800, letterSpacing: -1,
          padding: '0 80px', boxSizing: 'border-box',
          opacity: tituloIn, transform: `translateY(${(1 - tituloIn) * -40}px)`,
          textShadow: '0 6px 30px rgba(0,0,0,0.5)',
        }}>
          {titulo}
        </div>
      ) : null}

      {/* Plataforma con brillo */}
      <div style={{
        position: 'absolute', left: '50%', top: 1330, width: 980, height: 190,
        transform: `translate(-50%, -50%) scale(${plataforma})`,
        borderRadius: '50%',
        background: `radial-gradient(ellipse at center, ${tema.colorPrimario}66 0%, ${tema.colorPrimario}22 45%, transparent 70%)`,
        boxShadow: `0 0 120px ${tema.colorPrimario}55`,
        border: `2px solid ${tema.colorPrimario}88`,
      }} />

      <div style={{
        position: 'absolute', left: 0, right: 0, top: 1330 - ALTURA_MAX - 40, height: ALTURA_MAX + 40,
        display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: lista.length <= 2 ? 150 : 70,
      }}>
        {lista.map((b, i) => {
          const color = b.color ?? PALETA[i % PALETA.length];
          const inicio = 10 + i * 8;
          const crece = spring({ frame: frame - inicio, fps, config: { damping: 16, stiffness: 70, mass: 1.1 } });
          const altura = Math.max(8, (b.valor / max) * ALTURA_MAX * crece);
          const etiquetaIn = spring({ frame: frame - inicio - 12, fps, config: { damping: 12, stiffness: 140 } });

          return (
            <div key={i} style={{ position: 'relative', width: ANCHO, height: altura }}>
              {/* Etiqueta flotante */}
              <div style={{
                position: 'absolute', bottom: altura + PROF + 30, left: '50%',
                transform: `translateX(-50%) scale(${etiquetaIn})`,
                background: 'rgba(15,15,20,0.85)', border: `2px solid ${color}`,
                borderRadius: 18, padding: '14px 24px', whiteSpace: 'nowrap', textAlign: 'center',
                boxShadow: `0 0 30px ${color}55`,
              }}>
                <div style={{ color: '#fff', fontSize: 34, fontWeight: 700 }}>{b.nombre}</div>
                <div style={{ color, fontSize: 38, fontWeight: 800, marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>
                  {prefijo}{formatear(b.valor * crece)}{sufijo}
                </div>
              </div>

              {/* Cara superior */}
              <div style={{
                position: 'absolute', top: -PROF, left: 0, width: ANCHO, height: PROF,
                background: ajustar(color, 1.25), transform: 'skewX(-45deg)', transformOrigin: 'bottom left',
              }} />
              {/* Cara lateral */}
              <div style={{
                position: 'absolute', top: 0, right: -PROF, width: PROF, height: altura,
                background: ajustar(color, 0.7), transform: 'skewY(-45deg)', transformOrigin: 'top left',
              }} />
              {/* Cara frontal */}
              <div style={{
                position: 'absolute', inset: 0,
                background: `linear-gradient(180deg, ${ajustar(color, 1.08)} 0%, ${color} 100%)`,
                boxShadow: `0 0 60px ${color}44`,
              }}>
                {[0.33, 0.66].map((p) => (
                  <div key={p} style={{ position: 'absolute', left: 0, right: 0, top: `${p * 100}%`, height: 3, background: 'rgba(255,255,255,0.35)' }} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
