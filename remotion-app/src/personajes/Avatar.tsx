/* Avatar: caras de DiceBear. Solo estilos libres para uso comercial (CC0 o "free for commercial use").
 * Misma semilla = misma cara siempre. En avataaars la `expresion` cambia ojos, cejas y boca.
 */
import { useMemo } from 'react';
import { createAvatar } from '@dicebear/core';
import { avataaars, bottts, lorelei, notionists, openPeeps, pixelArt, thumbs } from '@dicebear/collection';

const ESTILOS = { avataaars, bottts, lorelei, notionists, openPeeps, pixelArt, thumbs } as const;
export const ESTILOS_AVATAR = Object.keys(ESTILOS);

const EXPRESIONES: Record<string, Record<string, string[]>> = {
  feliz: { mouth: ['smile'], eyes: ['happy'], eyebrows: ['raisedExcitedNatural'] },
  sorprendido: { mouth: ['screamOpen'], eyes: ['surprised'], eyebrows: ['raisedExcited'] },
  triste: { mouth: ['sad'], eyes: ['cry'], eyebrows: ['sadConcerned'] },
  enojado: { mouth: ['serious'], eyes: ['squint'], eyebrows: ['angryNatural'] },
  enamorado: { mouth: ['smile'], eyes: ['hearts'], eyebrows: ['raisedExcitedNatural'] },
  mareado: { mouth: ['grimace'], eyes: ['xDizzy'], eyebrows: ['unibrowNatural'] },
  pensando: { mouth: ['serious'], eyes: ['side'], eyebrows: ['upDownNatural'] },
  asco: { mouth: ['vomit'], eyes: ['squint'], eyebrows: ['frownNatural'] },
  neutral: { mouth: ['default'], eyes: ['default'], eyebrows: ['defaultNatural'] },
};

export interface AvatarProps { estilo?: string; semilla?: string; expresion?: string; opciones?: Record<string, unknown>; tamano?: number; fondo?: boolean }

export const Avatar = ({ estilo = 'avataaars', semilla = 'Ana', expresion, opciones = {}, tamano = 300, fondo = false }: AvatarProps) => {
  const uri = useMemo(() => {
    const st = (ESTILOS as Record<string, never>)[estilo] ?? avataaars;
    const extra = estilo === 'avataaars' && expresion ? EXPRESIONES[expresion] ?? {} : {};
    return createAvatar(st, { seed: semilla, ...(fondo ? { backgroundColor: ['b6e3f4', 'c0aede', 'ffd5dc', 'ffdfbf'] } : {}), ...extra, ...opciones }).toDataUri();
  }, [estilo, semilla, expresion, opciones, fondo]);
  return <img src={uri} style={{ width: tamano, height: tamano, display: 'block' }} />;
};
