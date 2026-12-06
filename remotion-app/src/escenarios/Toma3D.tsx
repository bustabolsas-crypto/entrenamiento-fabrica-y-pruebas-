/* Toma3D: un clip 3D YA RENDERIZADO de la biblioteca (release "biblioteca-3d", ver fabrica/blender/biblioteca/).
 * Remotion solo lo pone de fondo y dibuja encima lo que cambia en cada video: placas pegadas a puntos del mundo
 * (pico, valle, playa, desembocadura, mar), sal que baja por el río, lluvia, vapor que sube del mar.
 * Los puntos vienen del JSON que Blender exporta con la toma (posición en pantalla al inicio y al final del clip),
 * así las placas quedan EXACTO encima del objeto aunque la cámara se mueva. */
import React, { useEffect, useState } from 'react';
import { AbsoluteFill, OffthreadVideo, continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';

type Punto = [number, number, number];
type Zonas = { mar?: Punto[]; montana?: Punto[]; tierra?: Punto[] };
type Datos = { frames: number; inicio: { puntos: Record<string, Punto>; rio: Punto[]; zonas?: Zonas }; fin: { puntos: Record<string, Punto>; rio: Punto[]; zonas?: Zonas } };
type Efecto = 'ninguno' | 'lluvia' | 'sal-rio' | 'vapor' | 'sal-mar' | 'sal-roca' | 'evapora' | 'capa';
type Placa = { texto: string; en: string; dx?: number; dy?: number; desde?: number };
type Props = {
  duracionFrames?: number;
  cuenta?: string;
  toma: string; // ej. "costa-lejos"
  luz?: 'dia' | 'atardecer' | 'noche' | 'tormenta';
  placas?: Placa[];
  efecto?: Efecto;
  efectos?: Efecto[]; // varios a la vez, ej. ['lluvia','sal-roca']
  titulo?: { texto: string; claves?: string[]; y?: number }; // título en el cielo (cierre)
};
const clamp = { extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const };
const azar = (i: number) => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };

export const Toma3D: React.FC<Props> = ({ duracionFrames = 120, toma, luz = 'dia', placas = [], efecto = 'ninguno', efectos, titulo }) => {
  const ef = new Set<Efecto>([efecto, ...(efectos ?? [])]);
  const f = useCurrentFrame();
  const { width: W, height: H, fps } = useVideoConfig();
  const k = W / 1080;
  const [datos, setDatos] = useState<Datos | null>(null);
  const [handle] = useState(() => delayRender(`Toma3D ${toma}`));
  useEffect(() => {
    fetch(staticFile(`tomas3d/${toma}.json`)).then((r) => (r.ok ? r.json() : null)).then((d) => { setDatos(d); continueRender(handle); })
      .catch(() => continueRender(handle));
  }, [toma, handle]);
  const clipFrames = datos?.frames ?? 120;
  // el clip dura lo que dura la escena: si la escena es más larga, el clip va más lento (nunca salta)
  const vel = Math.min(1, clipFrames / Math.max(1, duracionFrames));
  const p = Math.min(1, (f * vel) / clipFrames);
  const pos = (nombre: string): [number, number] | null => {
    const a = datos?.inicio?.puntos?.[nombre], b = datos?.fin?.puntos?.[nombre];
    if (!a || !b) return null;
    return [(a[0] + (b[0] - a[0]) * p) * W, (a[1] + (b[1] - a[1]) * p) * H];
  };
  const rio = (datos?.inicio?.rio ?? []).map((a, i) => { const b = datos?.fin?.rio?.[i] ?? a; return [(a[0] + (b[0] - a[0]) * p) * W, (a[1] + (b[1] - a[1]) * p) * H]; });
  const enRio = (t: number): [number, number] | null => {
    if (rio.length < 2) return null;
    const x = t * (rio.length - 1), i = Math.min(rio.length - 2, Math.floor(x)), u = x - i;
    return [rio[i][0] + (rio[i + 1][0] - rio[i][0]) * u, rio[i][1] + (rio[i + 1][1] - rio[i][1]) * u];
  };
  const mar0 = pos('mar') ?? [W * 0.5, H * 0.65];
  // el punto del mar puede quedar fuera del cuadro en algunas tomas: se acerca a la zona visible del agua (arriba de subtítulos)
  const mar = [Math.min(W * 0.85, Math.max(W * 0.15, mar0[0])), Math.min(H * 0.68, Math.max(H * 0.5, mar0[1]))];
  // zonas del mundo en pantalla (muestras que exporta Blender): los efectos salen del lugar correcto
  const zona = (n: keyof Zonas) => (datos?.inicio?.zonas?.[n] ?? []).map((q) => [q[0] * W, q[1] * H] as [number, number]).filter((q) => q[1] < H * 0.7);
  const zMar = zona('mar'), zMont = zona('montana'), zTierra = zona('tierra');
  const elige = (z: [number, number][], i: number) => z[Math.floor(azar(i * 13.7) * z.length) % Math.max(1, z.length)];

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#5b86b8' }}>
      <OffthreadVideo src={staticFile(`tomas3d/${toma}-${luz}.mp4`)} playbackRate={vel} muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        {ef.has('lluvia') && Array.from({ length: 110 }).map((_, i) => {
          // la lluvia cae SOBRE la montaña (si se ve) y termina al tocar la roca
          const meta = zMont.length ? elige(zMont, i) : [azar(i) * W, H * 0.7];
          const t = ((f / 16 + azar(i * 3)) % 1), x = meta[0] + (1 - t) * 30 * k, y = -60 + t * (meta[1] + 60);
          return <line key={i} x1={x} y1={y} x2={x - 10 * k} y2={y + 48 * k} stroke="#e8f3ff" strokeWidth={5 * k} strokeLinecap="round" opacity={0.75} />;
        })}
        {ef.has('sal-rio') && Array.from({ length: 22 }).map((_, i) => {
          const t = ((f / 75 + azar(i * 7)) % 1), q = enRio(t);
          if (!q) return null;
          const s = (20 + 6 * Math.sin(f / 5 + i)) * k;
          return <rect key={i} x={q[0] - s / 2 + Math.sin(i * 5) * 10 * k} y={q[1] - s / 2} width={s} height={s} transform={`rotate(45 ${q[0]} ${q[1]})`} fill="#ffffff" stroke="#1d4f8a" strokeWidth={4 * k} opacity={0.95} style={{ filter: 'drop-shadow(0 0 6px rgba(0,0,0,0.5))' }} />;
        })}
        {(ef.has('sal-mar') || ef.has('evapora')) && Array.from({ length: Math.round(interpolate(f, [0, duracionFrames], [25, 110], clamp)) }).map((_, i) => {
          // la sal se QUEDA en el agua y se va juntando
          const q = zMar.length ? elige(zMar, i) : [mar[0] + (azar(i) - 0.5) * W * 0.9, mar[1] + (azar(i * 9) - 0.5) * H * 0.18];
          const x = q[0] + (azar(i * 5) - 0.5) * 40 * k, y = q[1];
          const s = (24 + 10 * azar(i * 2)) * k;
          return <rect key={i} x={x} y={y} width={s} height={s} transform={`rotate(45 ${x} ${y})`} fill="#ffffff" stroke="#1d4f8a" strokeWidth={3 * k} opacity={0.6 + 0.4 * Math.sin(f / 7 + i)} />;
        })}
        {(ef.has('vapor') || ef.has('evapora')) && (zMar.length > 0 || !datos) && Array.from({ length: 22 }).map((_, i) => {
          // el vapor sale SOLO del mar (error real: salía de los pinos)
          const t = ((f / 55 + i / 22) % 1);
          const q = zMar.length ? elige(zMar, i) : mar;
          const x = q[0] + Math.sin(t * 10 + i) * 18 * k, y = q[1] - t * H * 0.4;
          return <path key={i} d={`M${x} ${y} q${12 * k} ${-18 * k} 0 ${-36 * k} q${-12 * k} ${-18 * k} 0 ${-36 * k}`} stroke="#ffffff" strokeWidth={10 * k} fill="none" strokeLinecap="round" opacity={Math.sin(t * Math.PI) * 0.9} />;
        })}
        {ef.has('sal-roca') && zMont.length > 0 && Array.from({ length: 26 }).map((_, i) => {
          // granos de sal que se sueltan de la roca y bajan con el agua
          const q = elige(zMont, i), t = ((f / 60 + azar(i * 4)) % 1), s = (22 + 8 * azar(i)) * k;
          const x = q[0] + t * 50 * k * (azar(i * 8) - 0.5), y = q[1] + t * 160 * k;
          return <rect key={`r${i}`} x={x - s / 2} y={y - s / 2} width={s} height={s} transform={`rotate(45 ${x} ${y})`} fill="#ffffff" stroke="#1d4f8a" strokeWidth={4 * k} opacity={Math.sin(t * Math.PI)} style={{ filter: 'drop-shadow(0 0 6px rgba(0,0,0,0.5))' }} />;
        })}
        {ef.has('capa') && zTierra.length > 0 && zTierra.map((q, i) => {
          // la capa de sal cubriendo la tierra
          const c = interpolate(f, [duracionFrames * 0.1, duracionFrames * 0.7], [0, 1], clamp);
          return <circle key={`c${i}`} cx={q[0]} cy={q[1]} r={(30 + 40 * azar(i)) * k * c} fill="#f4f7fb" opacity={0.85} />;
        })}
      </svg>
      {placas.map((pl, i) => {
        const q = pos(pl.en);
        if (!q) return null;
        const s = spring({ frame: f - (pl.desde ?? 0.15) * duracionFrames, fps, config: { damping: 14 } });
        const x = Math.min(W * 0.8, Math.max(W * 0.2, q[0] + (pl.dx ?? 0) * W)), y = Math.min(H * 0.56, Math.max(H * 0.12, q[1] + (pl.dy ?? -0.08) * H)) // nunca en la franja de subtítulos;
        return (
          <React.Fragment key={i}>
            <svg width={W} height={H} style={{ position: 'absolute', inset: 0, opacity: s }}>
              <line x1={x} y1={y} x2={q[0]} y2={q[1]} stroke="#fff6e0" strokeWidth={4 * k} />
              <circle cx={q[0]} cy={q[1]} r={9 * k} fill="#fff6e0" />
            </svg>
            <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${s})`, padding: `${10 * k}px ${28 * k}px`, borderRadius: 16 * k,
              background: 'linear-gradient(180deg,#f6d58a,#a97a2c)', border: `${4 * k}px solid #6b4a14`, fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 900,
              fontSize: 60 * k, color: '#3a2406', whiteSpace: 'nowrap', boxShadow: `0 ${8 * k}px ${20 * k}px rgba(0,0,0,0.35)` }}>
              {pl.texto}
            </div>
          </React.Fragment>
        );
      })}
      {titulo?.texto && (
        <div style={{ position: 'absolute', left: W * 0.08, right: W * 0.08, top: (titulo.y ?? 0.16) * H, textAlign: 'center', fontFamily: 'Inter, system-ui, sans-serif',
          fontWeight: 900, fontSize: 96 * k, lineHeight: 1.08, color: '#ffffff', textShadow: '0 4px 24px rgba(10,30,60,0.55)' }}>
          {titulo.texto.split(/\s+/).map((w, i) => {
            const s2 = spring({ frame: f - i * 2, fps, config: { damping: 14, stiffness: 180 } });
            const clave = (titulo.claves || []).some((c) => w.toLowerCase().replace(/[^a-záéíóúñü0-9]/g, '') === c.toLowerCase());
            return <span key={i} style={{ display: 'inline-block', marginRight: '0.25em', opacity: s2, transform: `translateY(${(1 - s2) * 30}px)`, color: clave ? '#ffd27a' : undefined }}>{w}</span>;
          })}
        </div>
      )}
    </AbsoluteFill>
  );
};
