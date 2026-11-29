/* AbanicoTarjetas — De 3 a 6 tarjetas con borde de neón que se reparten en abanico (habilidades, opciones, herramientas). */
import { useCurrentFrame, spring, useVideoConfig } from 'remotion';
import { EscenarioTech, Icono, Chip, TU, MONO, color } from './base';

interface Tarjeta { titulo: string; icono?: string; color?: string; estado?: string }
interface Props { tarjetas: Tarjeta[]; acento?: string; rotulo?: string; duracionFrames: number }

const PALETA = [TU.azul, TU.ambar, TU.verde, TU.rosa, TU.violeta, TU.coral];

export const AbanicoTarjetas = ({ tarjetas, acento, rotulo, duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lista = (tarjetas ?? []).slice(0, 6);
  const n = lista.length;

  return (
    <EscenarioTech acento={color(acento, TU.violeta)} rotulo={rotulo} duracionFrames={duracionFrames}>
      <div style={{ position: 'relative', width: 1000, height: 600 }}>
        {lista.map((t, i) => {
          const c = color(t.color, PALETA[i % PALETA.length]);
          const centro = (n - 1) / 2;
          const rel = i - centro;
          const s = spring({ frame: frame - 4 - i * 5, fps, config: { damping: 14, stiffness: 110 } });
          const rot = rel * 9 * s;
          const x = rel * 150 * s;
          const y = Math.abs(rel) * 26 * s + (1 - s) * 500;
          const elevada = i === Math.round(centro);
          return (
            <div key={i} style={{
              position: 'absolute', left: 500 - 120, top: 60, width: 240, height: 360,
              transform: `translate(${x}px, ${y - (elevada ? 30 : 0)}px) rotate(${rot}deg)`, transformOrigin: '50% 120%',
              background: 'linear-gradient(180deg, rgba(30,30,40,0.97), rgba(14,14,20,0.97))', borderRadius: 22,
              border: `2.5px solid ${c}`, boxShadow: `0 0 30px ${c}66, 0 20px 50px rgba(0,0,0,0.7)`, zIndex: elevada ? 10 : 5 - Math.abs(rel),
              padding: 22, display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
            }}>
              <div style={{ width: 58, height: 58, borderRadius: 14, background: `${c}22`, border: `1.5px solid ${c}88`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icono nombre={t.icono ?? 'chispa'} tam={34} colorIcono={c} />
              </div>
              <div style={{ fontFamily: MONO, fontSize: 26, color: TU.texto, lineHeight: 1.25, fontWeight: 600 }}>{t.titulo}</div>
              <Chip colorChip={c} style={{ alignSelf: 'flex-start', fontSize: 19 }}>● {t.estado ?? 'activa'}</Chip>
            </div>
          );
        })}
      </div>
    </EscenarioTech>
  );
};
