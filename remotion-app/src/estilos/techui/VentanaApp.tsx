/* VentanaApp — Ventana de navegador/app oscura con un contador grande encima que sube (ej. estrellas, usuarios, descargas). */
import { useCurrentFrame, interpolate, Easing } from 'remotion';
import { EscenarioTech, Vidrio, Icono, TU, MONO, color, useAparece } from './base';
import { useT } from '../../idioma';

interface Props {
  url?: string;
  titulo: string;
  pestanas?: string[];
  contador?: { desde?: number; hasta: number; icono?: string; etiqueta?: string };
  acento?: string;
  rotulo?: string;
  duracionFrames: number;
}

export const VentanaApp = ({ url = 'app.ejemplo.com', titulo, pestanas: pestanasDadas, contador, acento, rotulo, duracionFrames }: Props) => {
  const T = useT();
  const pestanas = pestanasDadas ?? T.pestanasApp;
  const frame = useCurrentFrame();
  const c = color(acento, TU.ambar);
  const entra = useAparece(0, 110, 16);
  const chip = useAparece(10, 160, 12);
  const n = contador
    ? interpolate(frame, [8, Math.min(duracionFrames - 10, 70)], [contador.desde ?? 0, contador.hasta], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
    : 0;

  return (
    <EscenarioTech acento={c} rotulo={rotulo} duracionFrames={duracionFrames}>
      <div style={{ position: 'relative', transform: `translateY(${(1 - entra) * 80}px) scale(${0.92 + entra * 0.08})`, opacity: entra }}>
        <Vidrio style={{ width: 880, overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '18px 24px', borderBottom: `1px solid ${TU.borde}` }}>
            {['#ff5f57', '#febc2e', '#28c840'].map((k) => <span key={k} style={{ width: 16, height: 16, borderRadius: 99, background: k }} />)}
            <div style={{ marginLeft: 18, flex: 1, fontFamily: MONO, fontSize: 22, color: TU.tenue, background: 'rgba(255,255,255,0.05)', borderRadius: 10, padding: '6px 16px' }}>{url}</div>
          </div>
          <div style={{ display: 'flex', gap: 30, padding: '16px 28px 0', fontSize: 24, color: TU.tenue }}>
            {pestanas.map((p, i) => <span key={p} style={{ paddingBottom: 12, borderBottom: i === 0 ? `3px solid ${c}` : '3px solid transparent', color: i === 0 ? TU.texto : TU.tenue }}>{p}</span>)}
          </div>
          <div style={{ padding: '26px 30px 34px', borderTop: `1px solid ${TU.borde}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 34, fontWeight: 700, color: TU.azul }}>
              <Icono nombre="carpeta" tam={34} colorIcono={TU.tenue} /> {titulo}
            </div>
            {[0.82, 0.64, 0.74, 0.5, 0.68].map((w, i) => (
              <div key={i} style={{ display: 'flex', gap: 16, marginTop: 20, alignItems: 'center' }}>
                <span style={{ width: 22, height: 22, borderRadius: 5, background: 'rgba(255,255,255,0.08)' }} />
                <span style={{ height: 14, width: `${w * 60}%`, borderRadius: 7, background: 'rgba(255,255,255,0.08)' }} />
              </div>
            ))}
          </div>
        </Vidrio>

        {contador ? (
          <div style={{ position: 'absolute', left: '50%', top: '56%', transform: `translate(-50%, -50%) scale(${chip})` }}>
            <Vidrio brillo={c} style={{ padding: '22px 46px', textAlign: 'center', background: 'rgba(14,14,18,0.95)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 18, justifyContent: 'center' }}>
                <Icono nombre={contador.icono ?? 'estrella'} tam={64} colorIcono={c} />
                <span style={{ fontFamily: MONO, fontWeight: 600, fontSize: 104, color: TU.texto, fontVariantNumeric: 'tabular-nums', letterSpacing: -2 }}>
                  {Math.round(n).toLocaleString('es-MX')}
                </span>
              </div>
              {contador.etiqueta ? <div style={{ fontSize: 26, color: TU.tenue, marginTop: 4 }}>{contador.etiqueta}</div> : null}
            </Vidrio>
          </div>
        ) : null}
      </div>
    </EscenarioTech>
  );
};
