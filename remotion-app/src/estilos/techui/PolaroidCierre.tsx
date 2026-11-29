/* PolaroidCierre — Cierre: una foto polaroid flotando con un mini resumen visual, texto escrito a mano y el llamado a la acción. */
import { useCurrentFrame } from 'remotion';
import { EscenarioTech, Orbe, Chip, TU, SERIF, MONO, color, useAparece } from './base';

interface Props {
  texto: string;       // ej. "Superpowers · 15 skills"
  cta?: string;        // ej. "comentá PLUGIN"
  esquina?: string;    // ej. "★ 318 mil"
  usuario?: string;    // ej. "@tucuenta"
  nodos?: string[];    // etiquetas chiquitas del mini diagrama
  acento?: string;
  rotulo?: string;
  duracionFrames: number;
}

const PALETA = [TU.azul, TU.verde, TU.rosa, TU.ambar, TU.violeta, TU.coral];

export const PolaroidCierre = ({ texto, cta, esquina, usuario, nodos = [], acento, rotulo, duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const c = color(acento, TU.coral);
  const entra = useAparece(0, 90, 13);
  const flota = Math.sin(frame / 20) * 8;

  return (
    <EscenarioTech acento={c} rotulo={rotulo} duracionFrames={duracionFrames}>
      <div style={{ transform: `translateY(${(1 - entra) * 500 + flota}px) rotate(${-4 + (1 - entra) * -14}deg)` }}>
        <div style={{ width: 720, background: '#f3efe6', padding: '30px 30px 40px', borderRadius: 6, boxShadow: '0 40px 90px rgba(0,0,0,0.7)' }}>
          <div style={{ position: 'relative', height: 520, background: '#0d0d12', borderRadius: 3, overflow: 'hidden' }}>
            {esquina ? <div style={{ position: 'absolute', right: 22, top: 18, fontFamily: MONO, fontSize: 22, color: TU.ambar }}>{esquina}</div> : null}
            <svg width="660" height="520" style={{ position: 'absolute', left: 0, top: 0 }}>
              <path d="M 40 300 C 220 240, 380 260, 620 120" stroke={TU.ambar} strokeWidth="4" fill="none" opacity="0.8" />
            </svg>
            <div style={{ position: 'absolute', left: 290, top: 170 }}><Orbe tam={110} colorOrbe={c} /></div>
            {nodos.slice(0, 6).map((n, i) => {
              const x = 70 + i * 100;
              const y = 360 + (i % 2) * 50;
              const col = PALETA[i % PALETA.length];
              return (
                <div key={i} style={{ position: 'absolute', left: x, top: y, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 44, height: 44, borderRadius: 99, background: col, boxShadow: `0 0 16px ${col}` }} />
                  <span style={{ fontFamily: MONO, fontSize: 13, color: TU.tenue, whiteSpace: 'nowrap' }}>{n}</span>
                </div>
              );
            })}
          </div>
          <div style={{ textAlign: 'center', marginTop: 26, fontFamily: SERIF, fontStyle: 'italic', fontSize: 52, color: '#2a2a2a' }}>{texto}</div>
          {cta ? <div style={{ textAlign: 'center', marginTop: 6, fontFamily: MONO, fontSize: 26, color: '#555', letterSpacing: 2 }}>{cta}</div> : null}
        </div>
        {usuario ? <div style={{ display: 'flex', justifyContent: 'center', marginTop: 26 }}><Chip colorChip={TU.texto}>{usuario}  ·  Seguir</Chip></div> : null}
      </div>
    </EscenarioTech>
  );
};
