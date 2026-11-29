/* ReporteLupa — Documento ("REPORTE", "CONTRATO") que una lupa recorre; al final un sello opcional ("SIN CONFIRMAR"). */
import { useCurrentFrame } from 'remotion';
import { EscenarioNoticias, Etiqueta, Sello, useAparece, SANS } from './base';

interface Props { titulo?: string; etiqueta?: string; sello?: string; tono?: string; duracionFrames: number }

export const ReporteLupa = ({ titulo = 'REPORTE', etiqueta, sello, tono: t, duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const a = useAparece(0, 110, 14);
  const lx = 330 + Math.sin(frame / 14) * 170;
  const ly = 380 + Math.cos(frame / 19) * 150;
  return (
    <EscenarioNoticias t={t} duracionFrames={duracionFrames}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24 }}>
        {etiqueta ? <Etiqueta texto={etiqueta} t={t} /> : null}
        <div style={{ position: 'relative', opacity: a, transform: `scale(${0.9 + a * 0.1})` }}>
          <div style={{ width: 640, height: 780, background: '#f2efe6', boxShadow: '0 40px 90px rgba(0,0,0,0.7)', padding: 40, boxSizing: 'border-box', fontFamily: SANS }}>
            <div style={{ background: '#1a1a1a', color: '#fff', fontWeight: 900, letterSpacing: 6, textAlign: 'center', padding: 10, fontSize: 30 }}>{titulo}</div>
            {Array.from({ length: 17 }).map((_, i) => <div key={i} style={{ height: 12, background: '#bdb8ac', margin: '22px 0 0', width: `${60 + ((i * 29) % 40)}%` }} />)}
          </div>
          <svg width={260} height={260} style={{ position: 'absolute', left: lx - 110, top: ly - 110 }}>
            <circle cx={110} cy={110} r={80} fill="#bfe8ff33" stroke="#222" strokeWidth={16} />
            <line x1={168} y1={168} x2={245} y2={245} stroke="#222" strokeWidth={26} strokeLinecap="round" />
          </svg>
          {sello ? <div style={{ position: 'absolute', left: 60, bottom: 120 }}><Sello texto={sello} retraso={Math.round(duracionFrames * 0.45)} colorSello="#f59e0b" /></div> : null}
        </div>
      </div>
    </EscenarioNoticias>
  );
};
