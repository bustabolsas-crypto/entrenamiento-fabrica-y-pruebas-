/* OrbitaAgentes — Un orbe central y varios satélites que giran alrededor con etiquetas; pueden ir recibiendo ✓.
 * Sirve para "un agente por tarea", "tus clientes alrededor de tu negocio", sistemas, ecosistemas.
 */
import { useCurrentFrame, interpolate } from 'remotion';
import { EscenarioTech, Orbe, Chip, Acento, Icono, TU, color, useAparece } from './base';

interface Satelite { etiqueta: string; color?: string; icono?: string }
interface Props {
  centro?: { icono?: string; color?: string; etiqueta?: string };
  satelites: Satelite[];
  textoAcento?: string;
  checks?: boolean;
  acento?: string;
  rotulo?: string;
  duracionFrames: number;
}

const PALETA = [TU.azul, TU.rosa, TU.verde, TU.violeta, TU.ambar, TU.coral];

export const OrbitaAgentes = ({ centro = {}, satelites, textoAcento, checks = false, acento, rotulo, duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const cColor = color(centro.color, TU.coral);
  const entraCentro = useAparece(0, 120, 12);
  const lista = (satelites ?? []).slice(0, 6);
  const RX = 380;
  const RY = 150;

  return (
    <EscenarioTech acento={color(acento, cColor)} rotulo={rotulo} duracionFrames={duracionFrames}>
      <div style={{ position: 'relative', width: 1000, height: 700 }}>
        {/* órbita */}
        <div style={{ position: 'absolute', left: 500 - RX, top: 350 - RY, width: RX * 2, height: RY * 2, borderRadius: '50%', border: `2px solid ${cColor}55`, opacity: entraCentro }} />
        {lista.map((s, i) => {
          const ang = (i / lista.length) * Math.PI * 2 + frame * 0.018;
          const x = 500 + Math.cos(ang) * RX;
          const y = 350 + Math.sin(ang) * RY;
          const delante = Math.sin(ang) > 0;
          const esc = 0.8 + 0.25 * (Math.sin(ang) + 1) / 2;
          const entra = interpolate(frame, [8 + i * 6, 22 + i * 6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
          const sc = color(s.color, PALETA[i % PALETA.length]);
          const check = checks ? interpolate(frame, [duracionFrames * 0.45 + i * 8, duracionFrames * 0.45 + i * 8 + 8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 0;
          return (
            <div key={i} style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%) scale(${esc * entra})`, zIndex: delante ? 3 : 1, opacity: entra }}>
              <div style={{ position: 'relative' }}>
                <Orbe tam={110} colorOrbe={sc} icono={s.icono ?? 'robot'} />
                {check > 0 ? (
                  <div style={{ position: 'absolute', right: -8, top: -8, width: 44, height: 44, borderRadius: 99, background: TU.verde, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${check})`, boxShadow: `0 0 20px ${TU.verde}` }}>
                    <Icono nombre="check" tam={28} colorIcono="#05170f" />
                  </div>
                ) : null}
              </div>
              <div style={{ position: 'absolute', top: 120, left: '50%', transform: 'translateX(-50%)' }}><Chip colorChip={sc} style={{ fontSize: 28 }}>{s.etiqueta}</Chip></div>
            </div>
          );
        })}
        <div style={{ position: 'absolute', left: 500, top: 350, transform: `translate(-50%, -50%) scale(${entraCentro})`, zIndex: 2 }}>
          <Orbe tam={230} colorOrbe={cColor} icono={centro.icono ?? 'chispa'} pulso={(Math.sin(frame / 8) + 1) / 2} />
        </div>
        {centro.etiqueta ? <div style={{ position: 'absolute', left: 500, top: 490, transform: 'translateX(-50%)', zIndex: 2 }}><Chip colorChip={cColor}>{centro.etiqueta}</Chip></div> : null}
        {textoAcento ? <div style={{ position: 'absolute', left: 0, right: 0, top: 600, textAlign: 'center', zIndex: 4 }}><Acento texto={textoAcento} colorTexto={cColor} retraso={20} /></div> : null}
      </div>
    </EscenarioTech>
  );
};
