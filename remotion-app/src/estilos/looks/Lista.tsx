/* Lista — Título y de 3 a 5 puntos que entran uno por uno, en el look elegido. */
import { useCurrentFrame, spring, useVideoConfig } from 'remotion';
import { EscenarioLook, estiloTitulo, paleta } from './looks';
import { SANS } from '../../fuentes';

interface Props { titulo: string; items: string[]; look?: string; duracionFrames: number }

export const Lista = ({ titulo, items, look = 'oscuro', duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const P = paleta(look);
  const lista = (items ?? []).slice(0, 5);
  const tramo = Math.max(8, (duracionFrames * 0.6) / Math.max(1, lista.length));
  return (
    <EscenarioLook look={look} duracionFrames={duracionFrames}>
      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 26 }}>
        <div style={{ ...estiloTitulo(look, titulo.length > 18 ? 72 : 92), marginBottom: 14 }}>{titulo}</div>
        {lista.map((it, i) => {
          const s = spring({ frame: frame - 8 - i * tramo, fps, config: { damping: 14, stiffness: 160 } });
          const c = P.acentos[i % P.acentos.length];
          const caja = look === 'memphis'
            ? { background: '#fff', border: '6px solid #141414', boxShadow: `8px 8px 0 ${c}` }
            : look === 'bauhaus'
              ? { background: 'transparent', borderLeft: `22px solid ${c}` }
              : look === 'synthwave'
                ? { background: '#16062688', border: `3px solid ${c}`, boxShadow: `0 0 24px ${c}` }
                : { background: '#ffffff0d', border: '2px solid #ffffff22' };
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 24, padding: '20px 28px', borderRadius: look === 'bauhaus' ? 0 : 18, opacity: s, transform: `translateX(${(1 - s) * (i % 2 ? 300 : -300)}px)`, ...caja }}>
              <span style={{ fontFamily: SANS, fontWeight: 900, fontSize: 56, color: look === 'memphis' || look === 'bauhaus' ? '#141414' : c, minWidth: 60 }}>{i + 1}</span>
              <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 44, color: look === 'memphis' || look === 'bauhaus' ? '#141414' : '#fff', lineHeight: 1.15 }}>{it}</span>
            </div>
          );
        })}
      </div>
    </EscenarioLook>
  );
};
