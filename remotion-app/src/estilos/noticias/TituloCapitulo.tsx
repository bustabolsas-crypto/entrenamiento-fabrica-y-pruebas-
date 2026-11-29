/* TituloCapitulo — Portada o cambio de capítulo: título enorme en neón, subtítulo y etiqueta "CAPÍTULO 1". */
import { useCurrentFrame, interpolate } from 'remotion';
import { EscenarioNoticias, TituloNeon, Subtitulo, Etiqueta, tono } from './base';

interface Props { titulo: string; subtitulo?: string; capitulo?: string; tono?: string; duracionFrames: number }

export const TituloCapitulo = ({ titulo, subtitulo, capitulo, tono: t, duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const c = tono(t);
  const linea = interpolate(frame, [4, 20], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <EscenarioNoticias t={t} duracionFrames={duracionFrames}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22, padding: '0 60px' }}>
        {capitulo ? <Etiqueta texto={capitulo} t={t} /> : null}
        <div style={{ width: 520 * linea, height: 3, background: c.neon, boxShadow: `0 0 14px ${c.neon}` }} />
        <TituloNeon texto={titulo} t={t} tamano={titulo.length > 12 ? 120 : 170} retraso={4} style={{ maxWidth: 800 }} />
        <div style={{ width: 520 * linea, height: 3, background: c.neon, boxShadow: `0 0 14px ${c.neon}` }} />
        {subtitulo ? <Subtitulo texto={subtitulo} t={t} /> : null}
      </div>
    </EscenarioNoticias>
  );
};
