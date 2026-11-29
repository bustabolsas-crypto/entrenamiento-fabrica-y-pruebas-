/* Dato — Un número grande que cuenta, con texto de contexto, en el look elegido. */
import { useCurrentFrame, interpolate, Easing } from 'remotion';
import { EscenarioLook, estiloTitulo, estiloSecundario, paleta, useEntra } from './looks';

interface Props { numero: number; prefijo?: string; sufijo?: string; texto?: string; decimales?: number; look?: string; duracionFrames: number }

export const Dato = ({ numero, prefijo = '', sufijo = '', texto, decimales = 0, look = 'oscuro', duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const P = paleta(look);
  const a = useEntra(0, 160, 11);
  const p = interpolate(frame, [4, 36], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const valor = `${prefijo}${(numero * p).toLocaleString('es-MX', { minimumFractionDigits: decimales, maximumFractionDigits: decimales })}${sufijo}`;
  // el tamaño sale del número final (no cambia mientras cuenta) y siempre cabe a lo ancho (error real: 1,000,000,000 se salía)
  const largo = `${prefijo}${numero.toLocaleString('es-MX', { minimumFractionDigits: decimales, maximumFractionDigits: decimales })}${sufijo}`.length;
  const tam = Math.min(230, Math.floor(840 / (largo * 0.6)));
  const color = look === 'bauhaus' ? P.acentos[0] : look === 'memphis' ? P.acentos[0] : undefined;
  return (
    <EscenarioLook look={look} duracionFrames={duracionFrames}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26 }}>
        <div style={{ position: 'relative' }}>
          <div style={{ ...estiloTitulo(look, tam, color), fontVariantNumeric: 'tabular-nums', transform: `scale(${interpolate(a, [0, 1], [0.6, 1]) * (frame > 36 ? 1 + Math.sin((frame - 36) / 7) * 0.025 : 1)})`, opacity: a }}>{valor}</div>
        </div>
        {texto ? <div style={{ ...estiloSecundario(look), textAlign: 'center', maxWidth: 900, opacity: interpolate(frame, [14, 26], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }), transform: `translateY(${interpolate(frame, [14, 26], [30, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}px)` }}>{texto}</div> : null}
      </div>
    </EscenarioLook>
  );
};
