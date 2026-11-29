/* ReciboAnimado — Factura o recibo de papel que entra girando, renglones que se dibujan y total que cuenta.
 * Props: empresa (string), concepto (string), detalle? (string), total (number), moneda? (string),
 *        periodo? (string), sello? (string), duracionFrames (number), cuenta? (string)
 */
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { getTema } from '../temas';
import { VideoBackground } from '../components/VideoBackground';
import { useT, useLocale } from '../idioma';

interface ReciboAnimadoProps {
  empresa: string;
  concepto: string;
  detalle?: string;
  total: number;
  moneda?: string;
  periodo?: string;
  sello?: string;
  duracionFrames: number;
  cuenta?: string;
}

export const ReciboAnimado = ({
  empresa,
  concepto,
  detalle = '',
  total,
  moneda = '$',
  periodo = '',
  sello = '',
  duracionFrames,
  cuenta,
}: ReciboAnimadoProps) => {
  const T = useT();
  const loc = useLocale();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tema = getTema(cuenta);

  const entra = spring({ frame, fps, config: { damping: 13, stiffness: 90, mass: 1 } });
  const flota = Math.sin(frame / 22) * 6;
  const giro = interpolate(entra, [0, 1], [-28, -4]);
  const y = interpolate(entra, [0, 1], [1400, 0]);

  const cuenta1 = spring({ frame: frame - 28, fps, config: { damping: 20, stiffness: 50, mass: 1.2 } });
  const totalMostrado = Math.round(total * cuenta1);

  const selloIn = spring({ frame: frame - 60, fps, config: { damping: 8, stiffness: 220 } });

  const fadeOut = 1 /* sin oscurecer al final: el corte a la siguiente escena lo hace Escena */;

  const renglones = [0.78, 0.55, 0.68, 0.4];

  return (
    <AbsoluteFill style={{ background: tema.gradiente, opacity: fadeOut, fontFamily: 'Inter, system-ui, sans-serif' }}>
      <VideoBackground cuenta={cuenta} />

      <div style={{
        position: 'absolute', left: '50%', top: '50%', width: 760,
        transform: `translate(-50%, calc(-50% + ${y + flota}px)) rotate(${giro}deg)`,
        background: '#fbfaf7', borderRadius: 14, overflow: 'hidden',
        boxShadow: '0 40px 90px rgba(0,0,0,0.55), 0 0 0 1px rgba(0,0,0,0.05)',
      }}>
        {/* Encabezado */}
        <div style={{ background: `linear-gradient(90deg, ${tema.colorPrimario}, ${tema.colorAcento === '#ffffff' ? tema.colorPrimario : tema.colorAcento})`, padding: '34px 44px' }}>
          <div style={{ color: '#fff', fontSize: 50, fontWeight: 800, letterSpacing: -0.5 }}>{empresa}</div>
          <div style={{ color: 'rgba(255,255,255,0.85)', fontSize: 24, fontWeight: 700, letterSpacing: 3, marginTop: 4 }}>{T.recibo}</div>
        </div>

        <div style={{ padding: '40px 44px 20px' }}>
          <div style={{ color: '#111', fontSize: 46, fontWeight: 800 }}>{concepto}</div>
          {detalle ? <div style={{ color: '#666', fontSize: 30, marginTop: 6 }}>{detalle}</div> : null}

          <div style={{ marginTop: 34 }}>
            {renglones.map((w, i) => {
              const p = interpolate(frame, [14 + i * 5, 26 + i * 5], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
              return (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 22 }}>
                  <div style={{ height: 16, width: `${w * 65 * p}%`, background: '#e3e1dc', borderRadius: 8 }} />
                  <div style={{ height: 16, width: `${18 * p}%`, background: '#e3e1dc', borderRadius: 8 }} />
                </div>
              );
            })}
          </div>
        </div>

        {/* Total */}
        <div style={{ background: '#f1efe9', padding: '30px 44px 38px', borderTop: '2px dashed #d6d3cc' }}>
          <div style={{ color: '#333', fontSize: 30, fontWeight: 800, letterSpacing: 1 }}>{T.totalAPagar}</div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'baseline', gap: 8 }}>
            <span style={{ color: '#1c1530', fontSize: 130, fontWeight: 900, letterSpacing: -4, fontVariantNumeric: 'tabular-nums' }}>
              {moneda}{totalMostrado.toLocaleString(loc)}
            </span>
            {periodo ? <span style={{ color: '#555', fontSize: 34, fontWeight: 700 }}>{periodo}</span> : null}
          </div>
        </div>

        {sello ? (
          <div style={{
            position: 'absolute', top: 210, right: 40,
            transform: `rotate(-14deg) scale(${interpolate(selloIn, [0, 1], [2.4, 1])})`,
            opacity: selloIn,
            border: '7px solid #d62828', color: '#d62828', borderRadius: 12,
            padding: '8px 24px', fontSize: 54, fontWeight: 900, letterSpacing: 4,
          }}>
            {sello}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
