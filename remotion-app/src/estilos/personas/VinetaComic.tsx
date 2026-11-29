/* VinetaComic — De 2 a 3 viñetas de cómic apiladas que aparecen una tras otra, cada una con personas, globo y onomatopeya opcional. */
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Persona, type PersonaProps } from '../../personajes/Persona';
import { SANS, MANO } from '../../fuentes';

interface Vineta { personajes?: (PersonaProps & { x?: number })[]; globo?: string; onomatopeya?: string; color?: string; texto?: string }
interface Props { vinetas: Vineta[]; look?: string; duracionFrames: number }

const COLORES = ['#ffd23f', '#7dd3fc', '#ff9ec7'];

export const VinetaComic = ({ vinetas, look, duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const salida = 1 /* sin oscurecer al final: el corte a la siguiente escena lo hace Escena */;
  const lista = (vinetas ?? []).slice(0, 3);
  const n = lista.length;
  // todas las viñetas salen en el primer segundo (antes la última tardaba y quedaba media pantalla vacía)
  const tramo = Math.min(12, Math.max(6, (duracionFrames * 0.3) / Math.max(1, n)));
  const fuente = look === 'comic' ? MANO : SANS; // en caricatura, letra de palo gruesa: se lee mejor en el cel
  const altoV = (1180 - (n - 1) * 26) / n;
  return (
    <AbsoluteFill style={{ background: '#f4efe4', opacity: salida }}>
      {lista.map((v, i) => {
        const s = spring({ frame: frame - i * tramo, fps, config: { damping: 13, stiffness: 150 } });
        const c = v.color ?? COLORES[i % COLORES.length];
        return (
          <div key={i} style={{ position: 'absolute', left: 50, right: 50, top: 150 + i * (altoV + 26), height: altoV, border: '8px solid #141414', background: c, overflow: 'hidden', opacity: s, transform: `scale(${0.9 + s * 0.1}) rotate(${(i % 2 ? 1 : -1) * (1 - s) * 4}deg)` }}>
            <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(#0000002a 30%, transparent 32%)', backgroundSize: '20px 20px' }} />
            {v.texto ? <div style={{ position: 'absolute', left: 0, top: 0, background: '#fffbe6', borderRight: '6px solid #141414', borderBottom: '6px solid #141414', padding: '8px 18px', fontFamily: fuente, fontWeight: 800, fontSize: 54, color: '#141414' }}>{v.texto}</div> : null}
            {(v.personajes ?? []).slice(0, 2).map((p, k, arr) => (
              <div key={k} style={{ position: 'absolute', left: `${(p.x ?? (arr.length === 1 ? (v.globo ? 0.27 : 0.5) : 0.3 + k * 0.4)) * 100}%`, bottom: -altoV * 0.35, transform: 'translateX(-50%)' }}>
                <Persona {...p} trazo={look === 'cartoon' ? 'cartoon' : 'comic'} alto={altoV * 1.25} mirando={p.mirando ?? (k === 0 ? 'der' : 'izq')} hablando={k === 0 && !!v.globo} semilla={i * 3 + k + 1} />
              </div>
            ))}
            {v.globo ? <div style={{ position: 'absolute', right: 30, top: 24, maxWidth: 520, background: '#fff', border: '6px solid #141414', borderRadius: 30, padding: '14px 24px', fontFamily: fuente, fontWeight: 800, fontSize: 58, color: '#141414', lineHeight: 1.05 }}>{v.globo}</div> : null}
            {v.onomatopeya ? <div style={{ position: 'absolute', right: 40, bottom: 30, fontFamily: SANS, fontWeight: 900, fontSize: 110, color: '#ff4f4f', WebkitTextStroke: '10px #141414', paintOrder: 'stroke fill', transform: `rotate(-10deg) scale(${spring({ frame: frame - i * tramo - 8, fps, config: { damping: 8, stiffness: 220 } })})` }}>{v.onomatopeya}</div> : null}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
