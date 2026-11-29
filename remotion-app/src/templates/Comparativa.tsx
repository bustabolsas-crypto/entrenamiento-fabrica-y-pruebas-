/* Comparativa — Split-screen ANTES vs DESPUES con paneles full-height.
 * Props: antes ({titulo, puntos}), despues ({titulo, puntos}), duracionFrames (number), cuenta? (string)
 */
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { getTema } from '../temas';
import { VideoBackground } from '../components/VideoBackground';

interface Lado {
  titulo: string;
  puntos: string[];
}

interface ComparativaProps {
  antes: Lado;
  despues: Lado;
  duracionFrames: number;
  cuenta?: string;
}

export const Comparativa = ({ antes, despues, duracionFrames, cuenta }: ComparativaProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tema = getTema(cuenta);

  const fadeOut = 1 /* sin oscurecer al final: el corte a la siguiente escena lo hace Escena */;
  const panelProgress = interpolate(frame, [0, 18], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });
  const leftX = interpolate(panelProgress, [0, 1], [-120, 0]);
  const rightX = interpolate(panelProgress, [0, 1], [120, 0]);
  const titleProgress = interpolate(frame, [15, 28], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });
  const titleScale = interpolate(titleProgress, [0, 1], [0.75, 1.0]);
  const strikethroughWidth = interpolate(frame, [28, 46], [0, 100], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });
  const dividerGlow = panelProgress;

  return (
    <AbsoluteFill style={{ backgroundColor: tema.colorFondo, opacity: fadeOut, overflow: 'hidden' }}>
      <VideoBackground cuenta={cuenta} />
      {/* Panel izquierdo: ANTES */}
      <div
        style={{
          position: 'absolute', left: 0, top: 0, width: 535, height: '100%',
          overflow: 'hidden', opacity: panelProgress, transform: `translateX(${leftX}px)`,
        }}
      >
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(160deg, #1a0a0a 0%, #2d0f0f 100%)', borderRight: '1px solid rgba(239,68,68,0.3)' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 30% 20%, rgba(239,68,68,0.10) 0%, transparent 60%)' }} />
        <div style={{ position: 'absolute', top: 180, left: 0, right: 0 }}>
          <div style={{ textAlign: 'center', marginBottom: 56, opacity: titleProgress, transform: `scale(${titleScale})`, transformOrigin: 'center top', padding: '0 24px', position: 'relative' }}>
            <span style={{ color: '#ffffff', fontSize: 56, fontWeight: 900, fontFamily: 'Inter, sans-serif', lineHeight: 1.1, display: 'inline-block', position: 'relative' }}>
              {antes.titulo}
              <div style={{ position: 'absolute', top: '50%', left: 0, width: `${strikethroughWidth}%`, height: 5, backgroundColor: '#ef4444', transform: 'translateY(-50%)', borderRadius: 3 }} />
            </span>
          </div>
          {antes.puntos.map((punto, i) => {
            const startFrame = 30 + i * 14;
            const itemSpring = spring({ frame: frame - startFrame, fps, config: { damping: 12, stiffness: 200, mass: 0.8 } });
            const slideX = interpolate(itemSpring, [0, 1], [-80, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            const opacity = interpolate(itemSpring, [0, 0.3], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 16, marginBottom: 36, paddingLeft: 28, paddingRight: 20, opacity, transform: `translateX(${slideX}px)` }}>
                <div style={{ width: 44, height: 44, borderRadius: '50%', backgroundColor: 'rgba(239,68,68,0.15)', border: '1.5px solid rgba(239,68,68,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 4 }}>
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M4 4L14 14M14 4L4 14" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round"/></svg>
                </div>
                <span style={{ color: 'rgba(255,255,255,0.85)', fontSize: 38, fontFamily: 'Inter, sans-serif', lineHeight: 1.35 }}>{punto}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Panel derecho: DESPUÉS */}
      <div
        style={{
          position: 'absolute', right: 0, top: 0, width: 535, height: '100%',
          overflow: 'hidden', opacity: panelProgress, transform: `translateX(${rightX}px)`,
        }}
      >
        <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(160deg, ${tema.colorFondo} 0%, ${tema.colorPrimario}22 100%)`, borderLeft: `1px solid ${tema.colorPrimario}4d` }} />
        <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse at 70% 20%, ${tema.colorPrimario}1e 0%, transparent 60%)` }} />
        <div style={{ position: 'absolute', top: 180, left: 0, right: 0 }}>
          <div style={{ textAlign: 'center', marginBottom: 56, opacity: titleProgress, transform: `scale(${titleScale})`, transformOrigin: 'center top', padding: '0 24px' }}>
            <span style={{ color: '#ffffff', fontSize: 56, fontWeight: 900, fontFamily: 'Inter, sans-serif', lineHeight: 1.1, textDecoration: 'underline', textDecorationColor: tema.colorPrimario, textDecorationThickness: '4px', textUnderlineOffset: '10px' }}>
              {despues.titulo}
            </span>
          </div>
          {despues.puntos.map((punto, i) => {
            const startFrame = 30 + i * 14;
            const itemSpring = spring({ frame: frame - startFrame, fps, config: { damping: 12, stiffness: 200, mass: 0.8 } });
            const slideX = interpolate(itemSpring, [0, 1], [80, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            const opacity = interpolate(itemSpring, [0, 0.3], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 16, marginBottom: 36, paddingLeft: 20, paddingRight: 28, opacity, transform: `translateX(${slideX}px)` }}>
                <div style={{ width: 44, height: 44, borderRadius: '50%', backgroundColor: 'rgba(16,185,129,0.15)', border: '1.5px solid rgba(16,185,129,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 4 }}>
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M3 9L7 13L15 5" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </div>
                <span style={{ color: 'rgba(255,255,255,0.85)', fontSize: 38, fontFamily: 'Inter, sans-serif', lineHeight: 1.35 }}>{punto}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Línea divisoria con glow */}
      <div
        style={{
          position: 'absolute', left: 537, top: 0, width: 6, height: '100%',
          background: `linear-gradient(180deg, transparent 0%, ${tema.colorPrimario}b3 30%, ${tema.colorPrimario}e6 50%, ${tema.colorPrimario}b3 70%, transparent 100%)`,
          boxShadow: `0 0 24px ${tema.colorPrimario}80`,
          opacity: panelProgress,
        }}
      />
    </AbsoluteFill>
  );
};
