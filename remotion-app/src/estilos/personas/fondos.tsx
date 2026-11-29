/* Fondos de los looks con personajes: vectorial (oscuro con foco), cartoon (cielo y pasto), kurzgesagt (noche azul), comic (trama de puntos). */
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import type { Trazo } from '../../personajes/Persona';

const azar = (i: number) => Math.abs(Math.sin(i * 45.17) * 9871.3) % 1;

export const FondoPersonas = ({ look = 'vectorial', color }: { look?: Trazo | string; color?: string }) => {
  const frame = useCurrentFrame();
  if (look === 'cartoon') {
    return (
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, #7dd3fc 0%, #bae6fd 60%, #86efac 60%, #4ade80 100%)' }}>
        <div style={{ position: 'absolute', right: 120, top: 180, width: 180, height: 180, borderRadius: '50%', background: '#fde047', boxShadow: '0 0 80px #fde047' }} />
        {[0, 1, 2].map((i) => <div key={i} style={{ position: 'absolute', left: ((i * 380 + frame * 0.6) % 1300) - 200, top: 260 + i * 110, width: 220, height: 70, borderRadius: 40, background: '#fff', opacity: 0.9 }} />)}
      </AbsoluteFill>
    );
  }
  if (look === 'kurzgesagt') {
    return (
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, #0b1b3f 0%, #1d2d6b 55%, #2b3f8f 100%)' }}>
        {Array.from({ length: 50 }).map((_, i) => <div key={i} style={{ position: 'absolute', left: azar(i) * 1080, top: azar(i + 7) * 1100, width: 4, height: 4, borderRadius: 4, background: '#fff', opacity: 0.25 + 0.6 * ((Math.sin(frame / 12 + i) + 1) / 2) }} />)}
        <div style={{ position: 'absolute', left: -200, right: -200, top: 1240, height: 900, borderRadius: '50% 50% 0 0', background: 'linear-gradient(180deg, #3b5bdb 0%, #2b3f8f 100%)' }} />
      </AbsoluteFill>
    );
  }
  if (look === 'comic') {
    const c = color ?? '#ffd23f';
    return (
      <AbsoluteFill style={{ background: c }}>
        <AbsoluteFill style={{ backgroundImage: 'radial-gradient(#0000002a 30%, transparent 32%)', backgroundSize: '22px 22px' }} />
        <AbsoluteFill style={{ background: `repeating-conic-gradient(from 0deg at 50% 45%, #ffffff55 0deg 3deg, transparent 3deg 12deg)`, WebkitMaskImage: 'radial-gradient(circle at 50% 45%, transparent 25%, black 70%)' }} />
      </AbsoluteFill>
    );
  }
  const c = color ?? '#b91c3c';
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 60% 45% at 50% 52%, ${c} 0%, #2a0a14 70%, #12050a 100%)` }}>
      <div style={{ position: 'absolute', left: '50%', top: 120, width: 900, height: 1400, transform: 'translateX(-50%)', background: 'radial-gradient(ellipse at 50% 0%, #ffffff18, transparent 60%)' }} />
    </AbsoluteFill>
  );
};
