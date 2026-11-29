/* Cronometro — Reloj digital que corre (ej. "trabajando solo 2:07:12") con rayos de luz, barra de avance por pasos y texto de acento. */
import { useCurrentFrame, interpolate, Easing } from 'remotion';
import { EscenarioTech, Vidrio, Acento, TU, MONO, color, useAparece } from './base';

interface Props {
  etiqueta?: string;
  desde?: number; // segundos
  hasta: number;  // segundos
  pasos?: number;
  textoAcento?: string;
  acento?: string;
  rotulo?: string;
  duracionFrames: number;
}

const formato = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = Math.floor(s % 60);
  return `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
};

export const Cronometro = ({ etiqueta = 'trabajando solo', desde = 0, hasta, pasos = 6, textoAcento, acento, rotulo, duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const c = color(acento, TU.ambar);
  const entra = useAparece(0, 120, 14);
  const p = interpolate(frame, [6, duracionFrames - 12], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad) });
  const segundos = desde + (hasta - desde) * p;
  const hechos = Math.floor(p * pasos + 0.0001);

  return (
    <EscenarioTech acento={c} rotulo={rotulo} duracionFrames={duracionFrames}>
      <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: entra, transform: `scale(${0.9 + entra * 0.1})` }}>
        {/* rayos */}
        <div style={{
          position: 'absolute', left: '50%', top: 150, width: 1400, height: 1400, transform: `translate(-50%, -50%) rotate(${frame * 0.3}deg)`,
          background: `repeating-conic-gradient(from 0deg, ${c}22 0deg 4deg, transparent 4deg 14deg)`,
          WebkitMaskImage: 'radial-gradient(circle, black 8%, transparent 55%)', maskImage: 'radial-gradient(circle, black 8%, transparent 55%)',
        }} />
        {textoAcento ? <div style={{ position: 'absolute', right: -30, top: -110 }}><Acento texto={textoAcento} colorTexto={c} tamano={110} retraso={14} /></div> : null}
        <Vidrio brillo={c} style={{ padding: '30px 60px 34px', textAlign: 'center', position: 'relative' }}>
          <div style={{ fontSize: 26, color: TU.tenue, marginBottom: 6 }}>{etiqueta}</div>
          <div style={{ fontFamily: MONO, fontWeight: 600, fontSize: 150, color: TU.texto, letterSpacing: -4, fontVariantNumeric: 'tabular-nums', textShadow: `0 0 40px ${c}55` }}>
            {formato(segundos)}
          </div>
        </Vidrio>
        <Vidrio style={{ marginTop: 30, padding: '20px 26px', width: 760, position: 'relative' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: MONO, fontSize: 22, color: TU.tenue, marginBottom: 14 }}>
            <span>plan.md</span><span>{hechos}/{pasos}</span>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            {Array.from({ length: pasos }).map((_, i) => (
              <div key={i} style={{ flex: 1, height: 34, borderRadius: 8, background: i < hechos ? c : 'rgba(255,255,255,0.07)', boxShadow: i < hechos ? `0 0 16px ${c}88` : 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1a1205', fontWeight: 900, fontSize: 22 }}>
                {i < hechos ? '✓' : ''}
              </div>
            ))}
          </div>
        </Vidrio>
      </div>
    </EscenarioTech>
  );
};
