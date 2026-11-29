/* UltimaHora — Titular de noticiero: barra roja "ÚLTIMA HORA" que entra barriendo, el titular palabra por palabra,
 * lugar y fecha con pin, el mapa del país detrás y una cinta de noticias que corre abajo. Sin personas.
 */
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { FondoNoticias, tono, useAparece, SANS, MONO } from './base';
import { PAISES, encuadre, geoDePais, proyeccion } from './mapa';
import { Icono } from '../../recursos/Icono';

interface Props {
  titular: string;
  lugar?: string;
  fecha?: string;
  pais?: string;
  paises?: string[];
  seccion?: string;
  cinta?: string[];
  icono?: string;
  iconoSvg?: string;
  insignia?: { icono?: string; iconoSvg?: string };
  tono?: string;
  duracionFrames: number;
}

export const UltimaHora = ({ titular = '', lugar, fecha, pais, paises = [], seccion = 'ÚLTIMA HORA', cinta = [], iconoSvg, insignia, tono: t, duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const c = tono(t ?? 'rojo');
  // el gancho se ve completo desde el cuadro 0 (regla de fallas.md): nada aparece desde cero, solo "pega" y brilla
  const barra = 1;
  const brillo = interpolate(frame, [0, 14], [-0.3, 1.3], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const palabras = titular.split(/\s+/).filter(Boolean);
  const pie = useAparece(6, 150, 14);
  // golpe de escala del titular COMPLETO (palabra por palabra se enciman en el cuadro 0)
  const golpe = interpolate(frame, [0, 9], [1.12, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(2)) });
  const parpadeo = Math.floor(frame / 12) % 2 === 0 ? 1 : 0.35;
  // mapa del país detrás (si se dio): se acerca despacito
  const lista = [...(pais ? [pais] : []), ...paises];
  const geos = lista.map(geoDePais).filter(Boolean) as any[];
  const geo = geos[0] || null;
  const W = 1080; const H = 1100;
  const enc = geo ? encuadre(lista, W, H, lista.length > 1 ? 0.04 : 0.12) : null;
  const mapa = enc ? proyeccion(enc.centro, enc.escala * interpolate(frame, [0, duracionFrames], [0.92, 1.05]), W, H) : null;
  const tamano = (titular.length > 34 ? 82 : titular.length > 22 ? 96 : 118) * (iconoSvg ? 0.85 : 1);
  const textoCinta = (cinta.length ? cinta : [seccion]).map((x) => x.toUpperCase()).join('   •   ');

  return (
    <AbsoluteFill style={{ fontFamily: SANS }}>
      <FondoNoticias t={t ?? 'rojo'} />
      {mapa && geo ? (
        <svg width={W} height={H} style={{ position: 'absolute', top: 260, left: 0, opacity: 0.55 }}>
          {PAISES.map((g, i) => <path key={i} d={mapa.ruta(g) || ''} fill="#140a0c" stroke={`${c.neon}40`} strokeWidth={1.2} />)}
          {geos.map((g, i) => <path key={i} d={mapa.ruta(g) || ''} fill={`${c.fuerte}66`} stroke={c.neon} strokeWidth={4} />)}
        </svg>
      ) : null}
      {/* radar detrás del titular */}
      {[0, 1, 2].map((k) => { const r = ((frame + k * 20) % 60) / 60; return <div key={k} style={{ position: 'absolute', left: 540 - (200 + r * 500), top: 860 - (200 + r * 500), width: (200 + r * 500) * 2, height: (200 + r * 500) * 2, borderRadius: '50%', border: `3px solid ${c.neon}`, opacity: (1 - r) * 0.25 }} />; })}

      {/* barra ÚLTIMA HORA */}
      <div style={{ position: 'absolute', top: 330, left: 0, width: 1080 * barra, height: 120, background: c.fuerte, boxShadow: `0 0 60px ${c.fuerte}`, overflow: 'hidden', display: 'flex', alignItems: 'center' }}>
        <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${brillo * 100}%`, width: 160, background: 'linear-gradient(90deg, transparent, #ffffff88, transparent)', transform: 'skewX(-20deg)' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 22, paddingLeft: 60, whiteSpace: 'nowrap' }}>
          <div style={{ width: 30, height: 30, borderRadius: '50%', background: '#fff', opacity: parpadeo }} />
          <div style={{ fontWeight: 900, fontSize: 76, letterSpacing: 4, color: '#fff' }}>{seccion.toUpperCase()}</div>
        </div>
      </div>

      {/* titular */}
      {iconoSvg ? (
        <div style={{ position: 'absolute', top: 700, left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: `scale(${golpe * (1 + 0.03 * Math.sin(frame / 6))}) rotate(${Math.sin(frame / 9) * 3}deg)` }}>
          <div style={{ position: 'relative' }}>
            <Icono svg={iconoSvg} tamano={360} style={{ filter: `drop-shadow(0 0 40px ${c.fuerte}) drop-shadow(0 20px 20px rgba(0,0,0,0.6))` }} />
            {insignia?.iconoSvg ? <div style={{ position: 'absolute', right: -40, bottom: -10, background: '#0b0b0b', borderRadius: '50%', padding: 14, border: `5px solid ${c.neon}`, boxShadow: `0 0 30px ${c.neon}` }}><Icono svg={insignia.iconoSvg} tamano={140} /></div> : null}
          </div>
        </div>
      ) : null}
      <div style={{ position: 'absolute', top: iconoSvg ? 480 : 500, left: 90, right: 90, display: 'flex', flexWrap: 'wrap', gap: '6px 22px', justifyContent: 'center', transform: `scale(${golpe})` }}>
        {palabras.map((p, i) => {
          return <span key={i} style={{ fontWeight: 900, fontSize: tamano, lineHeight: 1.02, color: '#fff', textTransform: 'uppercase', display: 'inline-block', textShadow: `0 6px 0 ${c.fondo}, 0 0 30px ${c.fuerte}aa` }}>{p}</span>;
        })}
      </div>

      {/* lugar y fecha */}
      {lugar || fecha ? (
        <div style={{ position: 'absolute', top: iconoSvg ? 1110 : 1060, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: pie, transform: `translateY(${(1 - pie) * 30}px)` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, padding: '12px 28px', borderRadius: 16, background: 'rgba(0,0,0,0.6)', border: `3px solid ${c.neon}` }}>
            <svg width={40} height={52} viewBox="-34 -100 68 100"><path d="M0 0 C -26 -34 -34 -48 -34 -64 A 34 34 0 1 1 34 -64 C 34 -48 26 -34 0 0 Z" fill={c.neon} /><circle cy={-64} r={13} fill="#000" /></svg>
            <div style={{ fontWeight: 800, fontSize: 44, color: '#fff', textTransform: 'uppercase', letterSpacing: 2 }}>{[lugar, fecha].filter(Boolean).join('  ·  ')}</div>
          </div>
        </div>
      ) : null}

      {/* cinta */}
      <div style={{ position: 'absolute', top: 1250, left: 0, right: 0, height: 88, background: '#000000cc', borderTop: `3px solid ${c.neon}`, borderBottom: `3px solid ${c.neon}`, overflow: 'hidden', opacity: barra }}>
        <div style={{ position: 'absolute', top: 14, left: 20 - frame * 9, whiteSpace: 'nowrap', fontFamily: MONO, fontWeight: 600, fontSize: 48, color: c.neon }}>
          {textoCinta}   •   {textoCinta}   •   {textoCinta}
        </div>
      </div>
    </AbsoluteFill>
  );
};
