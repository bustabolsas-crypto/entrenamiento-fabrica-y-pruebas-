/* Figura: un personaje de cualquier biblioteca según `tipo`.
 *   persona (default) → nuestro Persona configurable
 *   peep              → Open Peeps dibujados a mano
 *   avatar            → cara de DiceBear
 */
import { Persona, type PersonaProps } from './Persona';
import { Peep, type PeepProps } from './Peep';
import { Avatar, type AvatarProps } from './Avatar';

export type FiguraProps = ({ tipo?: 'persona' } & PersonaProps) | ({ tipo: 'peep' } & PeepProps) | ({ tipo: 'avatar' } & AvatarProps & { alto?: number });

export const Figura = (p: FiguraProps & { alto?: number }) => {
  if (p.tipo === 'peep') return <Peep {...p} />;
  if (p.tipo === 'avatar') return <Avatar {...p} tamano={p.tamano ?? p.alto ?? 300} />;
  return <Persona {...(p as PersonaProps)} />;
};
