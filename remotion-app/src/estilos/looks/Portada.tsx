/* Portada — Título grande con subtítulo, en el look elegido (bauhaus, memphis, synthwave u oscuro). */
import { interpolate } from 'remotion';
import { EscenarioLook, estiloTitulo, estiloSecundario, useEntra } from './looks';

interface Props { titulo: string; subtitulo?: string; look?: string; duracionFrames: number }

export const Portada = ({ titulo, subtitulo, look = 'oscuro', duracionFrames }: Props) => {
  const a = useEntra(2, 150, 12);
  const b = useEntra(12);
  const tam = titulo.length > 22 ? 96 : titulo.length > 12 ? 124 : 160;
  return (
    <EscenarioLook look={look} duracionFrames={duracionFrames}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: look === 'bauhaus' ? 'flex-start' : 'center', gap: 34, width: '100%' }}>
        <div style={{ ...estiloTitulo(look, tam), textAlign: look === 'bauhaus' ? 'left' : 'center', opacity: a, transform: `translateY(${(1 - a) * 80}px) rotate(${look === 'memphis' ? interpolate(a, [0, 1], [-10, -3]) : 0}deg) scale(${interpolate(a, [0, 1], [0.85, 1])})` }}>{titulo}</div>
        {subtitulo ? <div style={{ ...estiloSecundario(look), opacity: b, transform: `${estiloSecundario(look).transform ?? ''} translateY(${(1 - b) * 30}px)` }}>{subtitulo}</div> : null}
      </div>
    </EscenarioLook>
  );
};
