/* TerminalComando — Terminal oscura donde se escribe un comando letra por letra y luego aparecen respuestas en verde. */
import { useCurrentFrame, interpolate } from 'remotion';
import { EscenarioTech, Vidrio, TU, MONO, color, useAparece } from './base';

interface Props {
  titulo?: string;
  comando: string;
  respuestas?: string[];
  acento?: string;
  rotulo?: string;
  duracionFrames: number;
}

export const TerminalComando = ({ titulo = 'Terminal', comando, respuestas = [], acento, rotulo, duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const entra = useAparece(0, 120, 16);
  const c = color(acento, TU.verde);
  const inicio = 8;
  const porLetra = Math.max(0.7, Math.min(2, (duracionFrames * 0.45) / Math.max(1, comando.length)));
  const letras = Math.floor(interpolate(frame, [inicio, inicio + comando.length * porLetra], [0, comando.length], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
  const finEscritura = inicio + comando.length * porLetra;
  const cursor = Math.floor(frame / 15) % 2 === 0;

  return (
    <EscenarioTech acento={c} rotulo={rotulo} duracionFrames={duracionFrames}>
      <Vidrio style={{ width: 900, overflow: 'hidden', opacity: entra, transform: `translateY(${(1 - entra) * 60}px)` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 22px', borderBottom: `1px solid ${TU.borde}` }}>
          {['#ff5f57', '#febc2e', '#28c840'].map((k) => <span key={k} style={{ width: 15, height: 15, borderRadius: 99, background: k }} />)}
          <span style={{ marginLeft: 14, fontFamily: MONO, fontSize: 22, color: TU.tenue }}>{titulo}</span>
        </div>
        <div style={{ padding: '30px 32px 40px', fontFamily: MONO, fontSize: 34, lineHeight: 1.5, minHeight: 260 }}>
          <div style={{ color: TU.texto, wordBreak: 'break-all' }}>
            <span style={{ color: c }}>&gt; </span>
            {comando.slice(0, letras)}
            {frame < finEscritura + 6 || cursor ? <span style={{ display: 'inline-block', width: 18, height: 36, background: TU.texto, verticalAlign: 'middle', opacity: cursor ? 1 : 0.2, marginLeft: 2 }} /> : null}
          </div>
          {respuestas.map((r, i) => {
            const a = interpolate(frame, [finEscritura + 8 + i * 8, finEscritura + 14 + i * 8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            return <div key={i} style={{ color: c, fontSize: 28, opacity: a, transform: `translateX(${(1 - a) * 20}px)`, marginTop: 10 }}>✓ {r}</div>;
          })}
        </div>
      </Vidrio>
    </EscenarioTech>
  );
};
