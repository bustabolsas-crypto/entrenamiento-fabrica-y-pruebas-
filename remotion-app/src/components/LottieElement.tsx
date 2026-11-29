/* LottieElement — Wrapper de @remotion/lottie Player con props simplificadas.
 * Props: animationData (object), loop? (boolean), style? (CSSProperties)
 */
import { Player } from '@remotion/lottie';
import React from 'react';

interface LottieElementProps {
  animationData: object;
  loop?: boolean;
  style?: React.CSSProperties;
}

export const LottieElement = ({ animationData, loop = true, style }: LottieElementProps) => {
  return (
    <Player
      animationData={animationData}
      loop={loop}
      style={style}
    />
  );
};
