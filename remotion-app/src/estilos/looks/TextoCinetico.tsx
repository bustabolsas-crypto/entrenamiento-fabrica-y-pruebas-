/* TextoCinetico — Tipografía cinética: la frase aparece palabra por palabra, grande, cada una con un movimiento distinto.
 * Las palabras en `claves` salen más grandes y de color. Funciona sola o con cualquier look.
 */
import { useCurrentFrame, spring, useVideoConfig, interpolate } from 'remotion';
import { EscenarioLook, estiloTitulo, paleta } from './looks';

interface Props { frase: string; claves?: string[]; look?: string; duracionFrames: number }

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ]/g, '');

export const TextoCinetico = ({ frase, claves = [], look = 'oscuro', duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const P = paleta(look);
  const palabras = String(frase).split(/\s+/).filter(Boolean).slice(0, 12);
  const clavesN = new Set(claves.flatMap((c) => c.split(/\s+/)).map(norm));
  const tramo = Math.max(3, Math.min(9, (duracionFrames * 0.65) / Math.max(1, palabras.length)));
  return (
    <EscenarioLook look={look} duracionFrames={duracionFrames}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: '6px 26px', width: '100%' }}>
        {palabras.map((w, i) => {
          const s = spring({ frame: frame - 2 - i * tramo, fps, config: { damping: 11, stiffness: 190, mass: 0.6 } });
          const clave = clavesN.has(norm(w));
          const modo = i % 4;
          const t = modo === 0 ? `scale(${interpolate(s, [0, 1], [2.2, 1])})`
            : modo === 1 ? `translateX(${(1 - s) * -260}px)`
              : modo === 2 ? `translateY(${(1 - s) * 200}px) rotate(${(1 - s) * 18}deg)`
                : `translateX(${(1 - s) * 260}px)`;
          const color = clave ? P.acentos[0] : undefined;
          // ya escrita, cada palabra sigue viva: las clave laten, las demás se mecen
          const vivo = s > 0.95 ? (clave ? ` scale(${1 + Math.sin((frame - i * tramo) / 6) * 0.06})` : ` translateY(${Math.sin(frame / 14 + i) * 4}px)`) : '';
          return (
            <span key={i} style={{ ...estiloTitulo(look, clave ? 150 : 104, look === 'synthwave' ? undefined : color), display: 'inline-block', opacity: Math.min(1, s * 1.5), transform: t + vivo }}>{w}</span>
          );
        })}
      </div>
    </EscenarioLook>
  );
};
