/* TarjetaTitulo — Presenta algo: tarjeta de vidrio con ícono, nombre grande y subtítulo; debajo un orbe con etiquetas opcionales. */
import { useCurrentFrame, interpolate } from 'remotion';
import { EscenarioTech, Vidrio, Icono, Orbe, Chip, TU, MONO, color, useAparece } from './base';

interface Props {
  titulo: string;
  subtitulo?: string;
  icono?: string;
  etiquetaEsquina?: string;
  etiquetasOrbe?: string[];
  acento?: string;
  rotulo?: string;
  duracionFrames: number;
}

export const TarjetaTitulo = ({ titulo, subtitulo, icono = 'rayo', etiquetaEsquina, etiquetasOrbe = [], acento, rotulo, duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const c = color(acento, TU.ambar);
  const entra = useAparece(0, 130, 14);
  const orbe = useAparece(12, 110, 11);

  return (
    <EscenarioTech acento={c} rotulo={rotulo} duracionFrames={duracionFrames}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 70 }}>
        <Vidrio brillo={c} style={{ width: 860, padding: '34px 40px', display: 'flex', alignItems: 'center', gap: 30, opacity: entra, transform: `translateY(${(1 - entra) * -60}px)` }}>
          <div style={{ width: 110, height: 110, borderRadius: 24, background: `${c}22`, border: `2px solid ${c}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 0 30px ${c}55` }}>
            <Icono nombre={icono} tam={62} colorIcono={c} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 74, fontWeight: 900, color: TU.texto, letterSpacing: -2, lineHeight: 1 }}>{titulo}</div>
            {subtitulo ? <div style={{ fontSize: 30, color: c, marginTop: 10, fontWeight: 600 }}>{subtitulo}</div> : null}
          </div>
          {etiquetaEsquina ? <span style={{ alignSelf: 'flex-end', fontFamily: MONO, fontSize: 20, color: TU.tenue }}>{etiquetaEsquina}</span> : null}
        </Vidrio>
        {etiquetasOrbe.length ? (
          <div style={{ position: 'relative', width: 600, height: 300, transform: `scale(${orbe})` }}>
            <div style={{ position: 'absolute', left: 300, top: 150, transform: 'translate(-50%, -50%)' }}>
              <Orbe tam={190} colorOrbe={TU.coral} pulso={(Math.sin(frame / 9) + 1) / 2} />
            </div>
            {etiquetasOrbe.slice(0, 4).map((e, i) => {
              const pos = [[40, 210], [470, 210], [60, 40], [450, 40]][i];
              const a = interpolate(frame, [20 + i * 8, 30 + i * 8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
              return <div key={i} style={{ position: 'absolute', left: pos[0], top: pos[1], opacity: a }}><Chip colorChip={[TU.azul, TU.ambar, TU.verde, TU.violeta][i]}>{e}</Chip></div>;
            })}
          </div>
        ) : null}
      </div>
    </EscenarioTech>
  );
};
