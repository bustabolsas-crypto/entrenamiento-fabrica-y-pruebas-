/* PizarronClase — Pizarrón verde donde se escriben a mano (con gis) un título y renglones, uno tras otro.
 * Puede encerrar un renglón en un círculo de gis y la mascota Chispa lo señala desde abajo.
 */
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { FondoMorado, Superficie, tinta, gis, useSalida, type Superficie as TipoSuperficie } from './base';
import { Chispa, type ExpresionChispa, type PoseChispa } from '../../personajes/Chispa';
import { MANO, SANS } from '../../fuentes';

type Renglon = string | { texto: string; color?: string; tamano?: number };
interface Props {
  etiqueta?: string;
  titulo?: string;
  lineas?: Renglon[];
  encerrar?: number;   // índice del renglón a encerrar (0 = primero)
  subrayar?: number;   // índice del renglón a subrayar
  mascota?: { pose?: PoseChispa; expresion?: ExpresionChispa } | false;
  superficie?: TipoSuperficie; // pizarron | pantalla | pared | cuaderno
  duracionFrames: number;
}

export const PizarronClase = ({ etiqueta, titulo, lineas = [], encerrar, subrayar, mascota = {}, superficie = 'pizarron', duracionFrames }: Props) => {
  const letra = superficie === 'pantalla' ? SANS : MANO;
  const brillo = (c: string) => (superficie === 'pantalla' ? `0 0 14px ${c}aa` : superficie === 'cuaderno' ? 'none' : `0 0 3px ${c}66`);
  const frame = useCurrentFrame();
  const salida = useSalida(duracionFrames);
  const items = lineas.slice(0, 6).map((l) => (typeof l === 'string' ? { texto: l } : l));
  const bloques = (titulo ? 1 : 0) + items.length;
  const tramo = Math.max(8, (duracionFrames * 0.7) / Math.max(1, bloques));
  const escribe = (k: number, largo: number) => interpolate(frame, [4 + k * tramo, 4 + k * tramo + Math.min(tramo, 6 + largo * 0.9)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const finEscritura = 4 + bloques * tramo;
  const circulo = interpolate(frame, [finEscritura - tramo * 0.5, finEscritura + 6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill style={{ opacity: salida }}>
      <FondoMorado />
      <Superficie tipo={superficie}>
        <div style={{ position: 'absolute', inset: 0, padding: '46px 56px 120px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 26 }}>
          {etiqueta ? <div style={{ position: 'absolute', top: 36, left: 50, fontFamily: letra, fontWeight: 700, fontSize: superficie === 'pantalla' ? 38 : 54, color: tinta('amarillo', superficie), borderBottom: `3px solid ${tinta('amarillo', superficie)}88` }}>{etiqueta}</div> : null}
          {titulo ? (
            <div style={{ fontFamily: letra, fontWeight: superficie === 'pantalla' ? 900 : 700, fontSize: (titulo.length > 20 ? 110 : 150) * (superficie === 'pantalla' ? 0.75 : 1), color: tinta('blanco', superficie), textAlign: 'center', lineHeight: 1, clipPath: `inset(0 ${(1 - escribe(0, titulo.length)) * 100}% 0 0)`, textShadow: brillo(tinta('blanco', superficie)), marginBottom: 10 }}>{titulo}</div>
          ) : null}
          {items.map((it, i) => {
            const k = i + (titulo ? 1 : 0);
            const p = escribe(k, it.texto.length);
            const c = tinta(it.color, superficie);
            return (
              <div key={i} style={{ position: 'relative', fontFamily: letra, fontWeight: superficie === 'pantalla' ? 800 : 700, fontSize: (it.tamano ?? (it.texto.length > 20 ? 84 : 110)) * (superficie === 'pantalla' ? 0.75 : 1), color: c, textAlign: 'center', lineHeight: 1.1, clipPath: `inset(-40px ${(1 - p) * 100}% -40px -40px)`, textShadow: brillo(c) }}>
                {it.texto}
                {encerrar === i ? (
                  <svg style={{ position: 'absolute', left: -40, top: -26, width: 'calc(100% + 80px)', height: 'calc(100% + 52px)', overflow: 'visible' }} viewBox="0 0 100 100" preserveAspectRatio="none">
                    <ellipse cx="50" cy="50" rx="48" ry="44" fill="none" stroke={superficie === 'cuaderno' ? '#dc2626' : gis('amarillo')} strokeWidth="2.2" vectorEffect="non-scaling-stroke" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - circulo} style={{ strokeWidth: 6 }} />
                  </svg>
                ) : null}
                {subrayar === i ? <div style={{ position: 'absolute', left: 0, bottom: -6, height: 6, width: `${circulo * 100}%`, background: superficie === 'cuaderno' ? '#dc2626' : gis('amarillo'), borderRadius: 3 }} /> : null}
              </div>
            );
          })}
        </div>
      </Superficie>
      {mascota !== false ? (
        <div style={{ position: 'absolute', left: -20, top: 860 }}>
          <Chispa pose={mascota?.pose ?? 'senalar'} expresion={mascota?.expresion ?? 'feliz'} hablando tam={380} />
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
