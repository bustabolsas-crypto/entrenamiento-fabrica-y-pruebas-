/* Declaracion — Tarjeta con micrófono: quién dijo qué ("X ASEGURA QUE..."). Texto en mayúsculas. */
import { EscenarioNoticias, useAparece, tono, SANS } from './base';

interface Props { quien: string; dice: string; tono?: string; duracionFrames: number }

export const Declaracion = ({ quien, dice, tono: t, duracionFrames }: Props) => {
  const c = tono(t);
  const a = useAparece(0, 130, 14);
  return (
    <EscenarioNoticias t={t} duracionFrames={duracionFrames}>
      <div style={{ width: 820, border: `2px solid ${c.neon}aa`, borderRadius: 22, background: '#000b', padding: '46px 50px', textAlign: 'center', opacity: a, transform: `translateY(${(1 - a) * 80}px)`, boxShadow: `0 0 40px ${c.neon}33` }}>
        <svg width="70" height="100" viewBox="0 0 24 34" style={{ filter: `drop-shadow(0 0 8px ${c.neon})` }}>
          <rect x="7" y="1" width="10" height="18" rx="5" fill="none" stroke="#fff" strokeWidth="1.8" />
          <path d="M3 14a9 9 0 0 0 18 0M12 23v8M7 32h10" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 48, color: '#fff', textTransform: 'uppercase', marginTop: 18, lineHeight: 1.1 }}>{quien} asegura</div>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 32, color: c.neon, textTransform: 'uppercase', marginTop: 14, letterSpacing: 1, lineHeight: 1.25 }}>{dice}</div>
      </div>
    </EscenarioNoticias>
  );
};
