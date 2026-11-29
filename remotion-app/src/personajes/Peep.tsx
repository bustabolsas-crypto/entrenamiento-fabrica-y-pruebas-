/* Peep: personitas dibujadas a mano (Open Peeps de Pablo Stanley, CC0) con nombres en español.
 * Se mecen solas, parpadean a ratos y, si están hablando, alternan la boca.
 */
import { useCurrentFrame } from 'remotion';
import PeepBase from 'react-peeps';

const POSES: Record<string, string> = {
  parado: 'RestingWB', caminando: 'WalkingWB', senalar: 'PointingFingerWB', brazosCruzados: 'CrossedArmsWB', bailar: 'RoboDanceWB',
  relajado: 'EasingWB', saco: 'BlazerPantsWB', camisa: 'ShirtPantsWB', doctor: 'DocStethoscope', lunares: 'PolkaDots',
};
const CARAS: Record<string, string> = {
  feliz: 'SmileBig', neutral: 'Calm', sorprendido: 'Awe', enojado: 'Rage', triste: 'Concerned', miedo: 'Fear', pensando: 'Suspicious',
  risa: 'SmileLol', enamorado: 'LoveGrin', cansado: 'Tired', serio: 'Serious', preocupado: 'ConcernedFear', emocionado: 'SmileTeeth', explicando: 'Explaining',
};
export const OPCIONES_PEEP = { poses: Object.keys(POSES), expresiones: Object.keys(CARAS) };

export interface PeepProps {
  pose?: string;
  expresion?: string;
  cabello?: string; // Afro, Bun, Long, Short, Mohawk, Hijab, Beanie... (ver contenido/biblioteca/LEEME.md)
  barba?: string;
  lentes?: string;
  color?: string; // color del trazo
  hablando?: boolean;
  mirando?: 'izq' | 'der';
  alto?: number;
  semilla?: number;
}

export const Peep = ({ pose = 'parado', expresion = 'feliz', cabello = 'Short', barba = 'None', lentes = 'None', color = '#111111', hablando = false, mirando = 'der', alto = 600, semilla = 0 }: PeepProps) => {
  const frame = useCurrentFrame() + semilla * 13;
  const mece = Math.sin(frame / 14) * 2;
  const respira = 1 + Math.sin(frame / 20) * 0.012;
  let cara = CARAS[expresion] ?? expresion;
  if (hablando && Math.floor(frame / 5) % 2 === 0) cara = expresion === 'feliz' ? 'SmileTeeth' : 'Explaining';
  if (frame % 97 < 4) cara = 'EyesClosed';
  return (
    <div style={{ width: alto * 0.55, height: alto, transform: `scaleX(${mirando === 'izq' ? -1 : 1}) rotate(${mece}deg) scaleY(${respira})`, transformOrigin: '50% 100%' }}>
      <PeepBase
        style={{ width: '100%', height: '100%' }}
        body={(POSES[pose] ?? pose) as never}
        face={cara as never}
        hair={cabello as never}
        facialHair={barba as never}
        accessory={lentes as never}
        strokeColor={color}
        backgroundColor="#ffffff"
        viewBox={{ x: '-60', y: '-20', width: '1100', height: '2000' }}
      />
    </div>
  );
};
