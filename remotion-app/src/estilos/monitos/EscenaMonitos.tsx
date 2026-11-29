/* EscenaMonitos — Escena de video largo horizontal (YouTube "¿qué pasaría si…?"): un fondo ilustrado fijo
 * (render de Blender en public/fondos-yt/) con desenfoque de cine según el plano, monitos encima, polvo en el aire,
 * viñeta y los letreros del formato: etiqueta del día arriba a la izquierda, título en cápsula, lista que se va
 * tachando (✕ TRABAJO ✕ CUARTO), letrero blanco junto al personaje, nombres sobre la cabeza y marcas ("VENDIDO").
 * Parece 3D sin serlo: el fondo es una foto fija y la "cámara" solo se acerca despacio.
 */
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Monito, type MonitoProps } from '../../personajes/Monito';
import { REDONDA } from '../../fuentes';

type Texto = string | { texto: string; arriba?: string; icono?: string; iconoSvg?: string; emoji?: string; color?: string; en?: number };
interface Personaje extends MonitoProps { x?: number; escala?: number; nombre?: string; camina?: 'izq' | 'der'; entra?: number }
interface Props {
  fondo?: string; // id de public/fondos-yt/<id>.jpg
  plano?: 'abierto' | 'medio' | 'cerca';
  personajes?: Personaje[];
  multitud?: number; // gente chiquita atrás (cine, fila, subasta)
  multitudCara?: 'feliz' | 'preocupado' | 'confundido' | 'enojado' | 'sorprendido';
  etiqueta?: string; // "LUNES · NOCHE"
  titulo?: Texto;
  lista?: { texto: string; marca?: 'no' | 'si' }[];
  letrero?: Texto;
  marcas?: { texto: string; x: number; y: number; en?: number; color?: string }[];
  desenfoque?: number; // px; por defecto lo pone el plano
  suelo?: number; // 0-1, dónde pisan (por defecto según el plano)
  hora?: 'dia' | 'noche';
  duracionFrames: number;
}

const ANCHO = 1920; const ALTO = 1080;
// dónde está el piso (banqueta, camino) en cada fondo para el plano abierto (0-1 de arriba a abajo)
const PISO_ABIERTO: Record<string, number> = { calle: 0.75, 'calle-tarde': 0.75, 'calle-noche': 0.75 };
const PALETA = ['#f2b632', '#3fb6a8', '#e85d75', '#5b8def', '#9b6bd3', '#f07f3c', '#58b85c', '#d9d9d9'];
const hash = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const comoTexto = (t?: Texto) => (t === undefined ? undefined : typeof t === 'string' ? { texto: t } : t);

const Capsula = ({ children, color = '#45e0d0', tam = 30, fondo = 'rgba(14,18,30,0.82)' }: { children: React.ReactNode; color?: string; tam?: number; fondo?: string }) => (
  <div style={{ display: 'inline-flex', alignItems: 'center', gap: tam * 0.35, fontFamily: REDONDA, fontWeight: 700, fontSize: tam, letterSpacing: 1, textTransform: 'uppercase',
    color, background: fondo, border: `3px solid ${color}`, borderRadius: tam * 0.42, padding: `${tam * 0.18}px ${tam * 0.55}px`, boxShadow: `0 0 18px ${color}66, inset 0 0 12px ${color}33`, whiteSpace: 'nowrap' }}>
    {children}
  </div>
);

export const EscenaMonitos = ({ fondo, plano = 'medio', personajes = [], multitud = 0, multitudCara, etiqueta, titulo, lista = [], letrero, marcas = [], desenfoque, suelo, hora, duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / Math.max(1, duracionFrames);
  const blur = desenfoque ?? (plano === 'abierto' ? 0 : plano === 'medio' ? 5 : 12);
  const altoBase = plano === 'abierto' ? 440 : plano === 'medio' ? 820 : 1250;
  const piso = (suelo ?? (plano === 'abierto' ? PISO_ABIERTO[fondo ?? ''] ?? 0.9 : plano === 'medio' ? 1.04 : 1.42)) * ALTO;
  // "cámara": se acerca despacio; el fondo se mueve menos que los personajes (paralaje)
  const acerca = interpolate(t, [0, 1], [1, plano === 'cerca' ? 1.03 : 1.06]);
  const n = personajes.length;

  const pos = personajes.map((p, i) => {
    const alto = altoBase * (p.escala ?? (n >= 3 ? 0.9 : 1));
    let x = p.x ?? (n === 1 ? 0.5 : n === 2 ? 0.35 + i * 0.3 : 0.25 + i * (0.5 / (n - 1)));
    if (p.camina) {
      const dx = p.camina === 'der' ? 0.25 : -0.25;
      x = interpolate(t, [0, 0.85], [x - dx, x], { extrapolateRight: 'clamp' });
    }
    return { p, alto, x };
  });
  const principal = pos[0];

  return (
    <AbsoluteFill style={{ background: '#1a1d2b', overflow: 'hidden' }}>
      {/* fondo */}
      <AbsoluteFill style={{ transform: `scale(${1.05 * (1 + (acerca - 1) * 0.5)})`, filter: blur ? `blur(${blur}px)` : undefined }}>
        {fondo ? (
          <Img src={staticFile(`fondos-yt/${fondo}.jpg`)} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'saturate(1.3) contrast(1.08)' }} />
        ) : (
          <AbsoluteFill style={{ background: hora === 'noche' ? 'linear-gradient(180deg,#1b1f3a 0%,#2c2848 62%,#1a1a26 62%,#24222e 100%)' : 'linear-gradient(180deg,#f7c9a5 0%,#f3dfc9 62%,#cdb8a8 62%,#b8a294 100%)' }} />
        )}
      </AbsoluteFill>
      {hora === 'noche' && fondo ? <AbsoluteFill style={{ background: '#0b1030', opacity: 0.28, mixBlendMode: 'multiply' }} /> : null}
      {/* tarde: luz cálida encima (la calle de la tarde se veía igual que la de día) */}
      {fondo?.endsWith('-tarde') ? <AbsoluteFill style={{ background: 'linear-gradient(180deg, #ff8a5c 0%, #ffb36b 45%, #7a3d6b 100%)', opacity: 0.35, mixBlendMode: 'soft-light' }} /> : null}
      {fondo?.endsWith('-tarde') ? <AbsoluteFill style={{ background: 'linear-gradient(180deg, #ff9a6b55 0%, transparent 55%)' }} /> : null}

      {/* gente de atrás */}
      <AbsoluteFill style={{ transform: `scale(${acerca})`, transformOrigin: '50% 80%' }}>
        {Array.from({ length: multitud }).map((_, i) => {
          const alto = altoBase * (0.55 + hash(i + 3) * 0.1);
          const x = 0.06 + (i + 0.5) / multitud * 0.88 + (hash(i) - 0.5) * 0.04;
          const traje = hash(i + 9) > 0.55;
          return (
            <div key={`m${i}`} style={{ position: 'absolute', left: x * ANCHO - alto * 0.25, top: piso - alto * 0.97 - altoBase * 0.05, filter: `brightness(0.85) blur(${plano === 'abierto' ? 0.6 : 2}px)` }}>
              <Monito alto={alto} semilla={i + 5} ropa={traje ? '#4a5060' : PALETA[i % PALETA.length]} vestido={traje ? 'traje' : 'sudadera'} corbata={traje ? PALETA[(i + 2) % 4] : false}
                chongo={hash(i + 1) > 0.7} expresion={multitudCara ?? (['feliz', 'neutral', 'riendo', 'sorprendido'] as const)[i % 4]} mirando={x < 0.5 ? 'der' : 'izq'} />
            </div>
          );
        })}
        {/* personajes */}
        {pos.map(({ p, alto, x }, i) => {
          const entra = spring({ frame: frame - (p.entra ?? 0) * duracionFrames, fps, config: { damping: 14, stiffness: 140 } });
          return (
            <div key={i} style={{ position: 'absolute', left: x * ANCHO - alto * 0.25, top: piso - alto * 0.97, opacity: p.entra ? entra : 1, transform: p.entra ? `translateY(${(1 - entra) * 40}px)` : undefined }}>
              <Monito {...p} alto={alto} semilla={i} caminando={p.caminando ?? !!p.camina} mirando={p.mirando ?? (p.camina ? p.camina : n > 1 ? (x < 0.5 ? 'der' : 'izq') : 'der')} />
            </div>
          );
        })}
        {/* nombres sobre la cabeza */}
        {pos.map(({ p, alto, x }, i) => p.nombre ? (
          <div key={`n${i}`} style={{ position: 'absolute', left: x * ANCHO, top: Math.max(30, piso - alto * 0.93 - 70), transform: `translateX(-50%) scale(${spring({ frame: frame - 6, fps, config: { damping: 12 } })})` }}>
            <Capsula tam={46}>{p.nombre}</Capsula>
          </div>
        ) : null)}
      </AbsoluteFill>

      {/* polvo en el aire */}
      {Array.from({ length: 26 }).map((_, i) => {
        const x = (hash(i) * ANCHO + frame * (0.3 + hash(i + 7) * 0.6)) % ANCHO;
        const y = (hash(i + 2) * ALTO - frame * (0.15 + hash(i + 4) * 0.35) + ALTO * 4) % ALTO;
        return <div key={`p${i}`} style={{ position: 'absolute', left: x, top: y, width: 3 + hash(i + 5) * 4, height: 3 + hash(i + 5) * 4, borderRadius: '50%', background: '#fff', opacity: 0.12 + hash(i + 6) * 0.25, filter: 'blur(1px)' }} />;
      })}
      {/* viñeta */}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(0,0,0,0.42) 100%)' }} />

      {/* marcas sobre el lugar ("VENDIDO") */}
      {marcas.map((m, i) => {
        const s = spring({ frame: frame - (m.en ?? 0.1 + i * 0.12) * duracionFrames, fps, config: { damping: 10, stiffness: 200 } });
        return s > 0.01 ? <div key={`k${i}`} style={{ position: 'absolute', left: m.x * ANCHO, top: m.y * ALTO, transform: `translate(-50%,-50%) scale(${s}) rotate(-4deg)` }}><Capsula tam={48} color={m.color ?? '#ff4fa3'}>{m.texto}</Capsula></div> : null;
      })}

      {/* etiqueta del día */}
      {etiqueta ? (
        <div style={{ position: 'absolute', left: 56, top: 44, opacity: interpolate(frame, [0, 8], [0, 1], { extrapolateRight: 'clamp' }) }}>
          <Capsula tam={36} color="#bfeee8" fondo="rgba(14,18,30,0.75)">
            <svg width={36} height={25} viewBox="0 0 26 18"><path d="M1 9 Q13 -3 25 9 Q13 21 1 9 Z" fill="none" stroke="#bfeee8" strokeWidth={2.5} /><circle cx={13} cy={9} r={4} fill="#bfeee8" /></svg>
            {etiqueta}
          </Capsula>
        </div>
      ) : null}

      {/* título en cápsula */}
      {(() => {
        const ti = comoTexto(titulo);
        if (!ti) return null;
        const s = spring({ frame: frame - (ti.en ?? 0) * duracionFrames - 3, fps, config: { damping: 11, stiffness: 170 } });
        return (
          <div style={{ position: 'absolute', left: '50%', top: 100, transform: `translateX(-50%) scale(${s})` }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
              {ti.arriba ? <Capsula tam={44} color="#ffffff" fondo="rgba(14,18,30,0.7)">{ti.arriba}</Capsula> : null}
              <Capsula tam={ti.arriba ? 86 : 68} color={ti.color ?? '#ff6fb5'}>{ti.iconoSvg ? <img src={`data:image/svg+xml;utf8,${encodeURIComponent(ti.iconoSvg)}`} style={{ width: 80, height: 80 }} /> : ti.emoji ? <span>{ti.emoji}</span> : null}{ti.texto}</Capsula>
            </div>
          </div>
        );
      })()}

      {/* lista que se va armando a un lado del personaje */}
      {lista.length ? (
        // junto al protagonista, pero si hay alguien a su lado (error real: la lista tapaba la cabeza del segundo),
        // a la derecha del que esté más a la derecha; si no cabe, arriba de las cabezas
        <div style={(() => {
          const der = pos.reduce((m, q) => Math.max(m, q.x * ANCHO + q.alto * 0.3), 0);
          const cabeza = pos.reduce((m, q) => Math.min(m, piso - q.alto * 0.98), ALTO);
          const cabe = der + 560 < ANCHO - 40;
          return { position: 'absolute', left: principal ? (pos.length > 1 ? (cabe ? der + 20 : ANCHO / 2 - 260) : Math.min(ANCHO - 640, principal.x * ANCHO + principal.alto * 0.32)) : ANCHO * 0.6,
            top: principal ? (pos.length > 1 && !cabe ? Math.max(170, cabeza - 230) : Math.max(90, piso - principal.alto * 0.98)) : 200, display: 'flex', flexDirection: 'column', gap: 18 } as React.CSSProperties;
        })()}>
          {lista.map((it, i) => {
            const en = (0.08 + i * (0.6 / Math.max(1, lista.length))) * duracionFrames;
            const s = spring({ frame: frame - en, fps, config: { damping: 11, stiffness: 190 } });
            const c = it.marca === 'si' ? '#5ef08a' : '#ff4fa3';
            return s > 0.01 ? <div key={i} style={{ transform: `scale(${s})`, transformOrigin: 'left center' }}><Capsula tam={56} color={c}><span>{it.marca === 'si' ? '✓' : '✕'}</span>{it.texto}</Capsula></div> : null;
          })}
        </div>
      ) : null}

      {/* letrero blanco junto al personaje */}
      {(() => {
        const le = comoTexto(letrero);
        if (!le) return null;
        const s = spring({ frame: frame - (le.en ?? 0.35) * duracionFrames, fps, config: { damping: 12, stiffness: 180 } });
        const izq = principal && principal.x > 0.55;
        const x = principal ? principal.x * ANCHO + (izq ? -principal.alto * 0.3 : principal.alto * 0.3) : ANCHO / 2;
        return s > 0.01 ? (
          <div style={{ position: 'absolute', left: x, top: principal ? piso - principal.alto * 0.62 : ALTO * 0.45, transform: `translateX(${izq ? '-100%' : '0'}) scale(${s})`, transformOrigin: izq ? 'right center' : 'left center',
            fontFamily: REDONDA, fontWeight: 700, fontSize: 78, color: le.color ?? '#fff', textTransform: 'uppercase', whiteSpace: 'nowrap', textShadow: '0 5px 0 #000, 0 0 18px #000, 0 0 6px #000', background: 'rgba(10,12,20,0.55)', borderRadius: 22, padding: '4px 26px' }}>
            {le.emoji ? `${le.emoji} ` : ''}{le.texto}
          </div>
        ) : null;
      })()}
    </AbsoluteFill>
  );
};
