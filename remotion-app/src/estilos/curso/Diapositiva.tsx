/* Diapositiva — explicación de una idea en las lecciones del curso (horizontal 1920×1080).
 * Diseño editorial (papel, tinta, marcatexto), una idea por pantalla. Lo práctico va en <Pantalla>.
 * tipo: 'normal' | 'portada' (inicio de la lección) | 'cierre' (lo que aprendiste + lo que sigue)
 * "**texto**" = marcatexto amarillo; "__texto__" = cursiva serif.
 */
import { AbsoluteFill, Img, OffthreadVideo, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { C, MONO, Marco, Papel, SERIF, TITULO, Texto, entrada } from './diseno';
import { AppEjemplo, DatosApp } from './AppEjemplo';
import { useT } from '../../idioma';

interface Props {
  tipo?: 'normal' | 'portada' | 'cierre';
  leccion?: string;
  curso?: string;
  titulo: string;
  puntos?: string[];
  codigo?: string;
  grafica?: { tipo?: 'barras' | 'linea' | 'velas'; datos: { etiqueta: string; valor: number; texto?: string; o?: number; c?: number; h?: number; l?: number }[]; titulo?: string };
  imagen?: string;
  app?: { pantalla: string; datos?: DatosApp; toque?: string }; // celular con la app de ejemplo (AppEjemplo)
  video?: string;
  nota?: string;
  seccion?: string;
  siguiente?: string;
  requisitos?: string[]; // portada: lo que necesitas (salen como fichas, una por una)
  avance?: [number, number];
  duracionFrames: number;
}

export const Diapositiva = ({ tipo = 'normal', leccion, curso: cursoProp, titulo, puntos = [], codigo, grafica, app, imagen, video, nota, seccion, siguiente, requisitos = [], avance, duracionFrames: D }: Props) => {
  const T = useT();
  const curso = cursoProp ?? T.cursoFabrica;
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ent = entrada(frame, fps, 0);
  const marca = interpolate(frame, [14, 34], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const n = puntos.length + (nota ? 1 : 0);
  const cada = (D * 0.62) / Math.max(1, n);
  const aparece = (i: number) => entrada(frame, fps, 14 + i * cada);

  if (tipo === 'portada') {
    return (
      <AbsoluteFill>
        <Papel frame={frame} />
        <Marco curso={curso} avance={avance} frame={frame} duracion={D} />
        <div style={{ position: 'absolute', right: 110, bottom: 10, fontFamily: TITULO, fontWeight: 900, fontSize: 440, lineHeight: 0.8, letterSpacing: -24, color: C.acento, opacity: ent, transform: `translateY(${(1 - ent) * 60}px)` }}>{leccion === 'presentacion' ? '60s' : leccion}</div>
        <div style={{ position: 'absolute', left: 140, top: 230, right: 820, transform: `scale(${interpolate(frame, [0, D], [1, 1.04])})`, transformOrigin: '0% 30%' }}>
          <div style={{ fontFamily: SERIF, fontSize: 30, letterSpacing: 2, textTransform: 'uppercase', color: C.tinta, opacity: ent, transform: `translateY(${(1 - ent) * 20}px)` }}>{leccion === 'presentacion' ? T.presentacionCurso : `${T.leccion} ${leccion}`}</div>
          <div style={{ width: interpolate(ent, [0, 1], [0, 160]), height: 10, background: C.acento, margin: '30px 0 40px' }} />
          <div style={{ fontFamily: TITULO, fontWeight: 900, fontSize: 116, lineHeight: 1, letterSpacing: -2, color: C.tinta, maxWidth: 1250, width: 1400, opacity: ent, transform: `translateY(${(1 - ent) * 30}px)` }}>
            <Texto t={titulo} marcaProgreso={marca} />
          </div>
          <div style={{ marginTop: 54, display: 'flex', flexDirection: 'column', gap: 16 }}>
            {puntos.map((p, i) => {
              const s = entrada(frame, fps, i === 0 ? 26 : 26 + (D * 0.45 * i) / Math.max(1, puntos.length - 1));
              return <div key={i} style={{ fontFamily: TITULO, fontWeight: 500, fontSize: 40, color: i === 0 ? C.tinta : C.gris, opacity: s, transform: `translateY(${(1 - s) * 16}px)` }}><Texto t={p} suave /></div>;
            })}
          </div>
          {requisitos.length ? (
            <div style={{ marginTop: 50, display: 'flex', alignItems: 'center', gap: requisitos.length >= 3 ? 14 : 18, flexWrap: 'wrap' }}>
              <span style={{ fontFamily: SERIF, fontSize: requisitos.length >= 3 ? 34 : 40, color: C.gris, marginRight: 8, flexBasis: requisitos.length >= 3 ? '100%' : undefined, opacity: entrada(frame, fps, D * 0.4) }}>{T.necesitas}</span>
              {requisitos.map((r, i) => {
                const s = entrada(frame, fps, D * 0.45 + i * (D * 0.3) / requisitos.length);
                const muchos = requisitos.length >= 3;
                return <div key={r} style={{ fontFamily: TITULO, fontWeight: 700, fontSize: muchos ? 30 : 36, whiteSpace: 'nowrap', color: C.tinta, background: C.tarjeta, border: `2px solid ${C.tinta}`, borderRadius: 0, padding: muchos ? '10px 22px' : '12px 28px', opacity: s, transform: `translateY(${(1 - s) * 20}px) scale(${0.9 + 0.1 * s})` }}>{r}</div>;
              })}
            </div>
          ) : null}
        </div>
      </AbsoluteFill>
    );
  }

  if (tipo === 'cierre') {
    return (
      <AbsoluteFill>
        <Papel frame={frame} />
        <Marco leccion={leccion} curso={curso} seccion={T.resumen} avance={avance} frame={frame} duracion={D} />
        {/* centrado en el alto y con letra grande: antes el resumen dejaba media pantalla vacía abajo */}
        <div style={{ position: 'absolute', left: 140, top: 140, right: 140, bottom: 110, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ fontFamily: TITULO, fontWeight: 900, fontSize: 104, letterSpacing: -1.5, color: C.tinta, opacity: ent }}><Texto t={titulo} marcaProgreso={marca} /></div>
          <div style={{ marginTop: 56, display: 'flex', flexDirection: 'column', gap: 34 }}>
            {puntos.map((p, i) => {
              const s = aparece(i);
              return (
                <div key={i} style={{ display: 'flex', gap: 28, alignItems: 'center', opacity: s, transform: `translateX(${(1 - s) * -24}px)` }}>
                  <svg width={58} height={58} viewBox="0 0 48 48" style={{ flex: 'none' }}>
                    <rect x={2} y={2} width={44} height={44} fill={C.acento} />
                    <path d="M14 25 L21 32 L35 17" fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={40} strokeDashoffset={40 * (1 - s)} />
                  </svg>
                  <div style={{ fontFamily: TITULO, fontWeight: 500, fontSize: 54, lineHeight: 1.25, color: C.tinta }}><Texto t={p} suave /></div>
                </div>
              );
            })}
          </div>
          {siguiente ? (() => {
            const s = aparece(puntos.length + 0.3);
            return (
              <div style={{ marginTop: 72, alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 24, background: C.tinta, color: C.papel, padding: '26px 40px', opacity: s, transform: `translateY(${(1 - s) * 20}px)` }}>
                <span style={{ fontFamily: SERIF, fontSize: 38, color: C.acentoPill, textTransform: 'uppercase' }}>{T.siguiente} →</span>
                <span style={{ fontFamily: TITULO, fontWeight: 700, fontSize: 48 }}>{siguiente}</span>
              </div>
            );
          })() : null}
        </div>
      </AbsoluteFill>
    );
  }

  const visual = imagen || video || codigo || grafica || app;
  // Tamaños según cuánto texto hay: así nada se sale por abajo ni choca con el teléfono.
  // El resaltado (**así**) no se parte de renglón, por eso el título baja de tamaño si su pedazo resaltado es largo.
  const anchoCol = visual ? 0.46 * 1680 : 1040;
  const resaltadoLargo = Math.max(0, ...(titulo.match(/\*\*[^*]+\*\*/g) || []).map((m) => m.length - 4));
  const tituloBase = visual ? (titulo.length > 34 ? 72 : 88) : (titulo.length > 34 ? 84 : 100);
  const tamTitulo = Math.round(Math.min(tituloBase, resaltadoLargo ? anchoCol / (resaltadoLargo * 0.62) : tituloBase));
  const largoTexto = puntos.join(' ').length + (nota ? nota.length + 60 : 0);
  const tamPunto = visual ? 40 : largoTexto > 210 || puntos.length >= 4 ? 46 : largoTexto > 150 ? 52 : 58;
  return (
    <AbsoluteFill>
      <Papel frame={frame} />
      <Marco leccion={leccion} curso={curso} seccion={seccion} avance={avance} frame={frame} duracion={D} />
      {!visual && leccion ? (
        // sin imagen ni app: el número de la lección, enorme y en contorno, llena la derecha sin competir con el texto
        <div style={{ position: 'absolute', right: 100, bottom: 120, fontFamily: TITULO, fontWeight: 900, fontSize: 380, lineHeight: 0.8, letterSpacing: -16, color: 'transparent', WebkitTextStroke: `7px ${C.acento}`, opacity: 0.42 * ent, transform: `translateY(${(1 - ent) * 40 + interpolate(frame, [0, D], [0, -14])}px)` }}>{leccion}</div>
      ) : null}
      <div style={{ position: 'absolute', left: 120, right: 120, top: 150, bottom: 110, display: 'flex', gap: 80, alignItems: 'center' }}>
        {/* minWidth 0: un título largo ya no ensancha la columna ni empuja el teléfono a la derecha */}
        <div style={{ flex: visual ? '0 0 46%' : '0 0 1040px', minWidth: 0, position: 'relative', zIndex: 1 }}>
          <div style={{ fontFamily: TITULO, fontWeight: 900, fontSize: tamTitulo, lineHeight: 1.02, letterSpacing: -1.5, color: C.tinta, opacity: ent, transform: `translateY(${(1 - ent) * 24}px)` }}>
            <Texto t={titulo} marcaProgreso={marca} />
          </div>
          <div style={{ marginTop: 54, display: 'flex', flexDirection: 'column', gap: visual ? 30 : tamPunto > 50 ? 38 : 28 }}>
            {puntos.map((p, i) => {
              const s = aparece(i);
              return (
                <div key={i} style={{ display: 'flex', gap: 24, alignItems: 'baseline', opacity: s, transform: `translateY(${(1 - s) * 18}px)` }}>
                  <div style={{ fontFamily: SERIF, fontWeight: 600, fontSize: visual ? 40 : Math.min(54, tamPunto), color: C.acento, width: visual ? 64 : 90, flex: 'none' }}>{String(i + 1).padStart(2, '0')}</div>
                  <div style={{ fontFamily: TITULO, fontWeight: 500, fontSize: tamPunto, lineHeight: 1.28, color: C.tinta }}><Texto t={p} suave /></div>
                </div>
              );
            })}
          </div>
          {nota ? (() => {
            const s = aparece(puntos.length);
            return (
              <div style={{ marginTop: 40, background: C.tarjeta, padding: '22px 28px', borderLeft: `8px solid ${C.acento}`, fontFamily: TITULO, fontWeight: 600, fontSize: 40, lineHeight: 1.3, color: C.tinta, opacity: s, transform: `translateY(${(1 - s) * 16}px)` }}>
                <b style={{ color: C.acento, fontFamily: SERIF }}>{T.ojo} · </b><Texto t={nota} suave />
              </div>
            );
          })() : null}
        </div>
        {visual ? (() => {
          const s = entrada(frame, fps, 10);
          const kb = interpolate(frame, [0, D], [1, 1.05]);
          return (
            <div style={{ flex: 1, minWidth: 0, height: '100%', display: 'grid', placeItems: 'center', opacity: s, transform: `translateY(${(1 - s) * 40}px) rotate(${(1 - s) * 2}deg)` }}>
              {app ? <AppEjemplo pantalla={app.pantalla} datos={app.datos} toque={app.toque} /> : grafica ? <Grafica g={grafica} frame={frame} fps={fps} /> : codigo ? (
                <div style={{ width: '100%', background: C.term, borderRadius: 12, boxShadow: '0 24px 50px #00000026', overflow: 'hidden' }}>
                  <div style={{ height: 56, background: C.termBarra, display: 'flex', alignItems: 'center', gap: 10, padding: '0 22px' }}>
                    {['#FF5F57', '#FEBC2E', '#28C840'].map((c) => <div key={c} style={{ width: 15, height: 15, borderRadius: 8, background: c }} />)}
                  </div>
                  <div style={{ padding: '30px 34px', fontFamily: MONO, fontVariantLigatures: 'none', fontSize: 32, lineHeight: 1.55, color: C.termTexto, whiteSpace: 'pre-wrap' }}>
                    {codigo.split('\n').map((l, i) => <div key={i} style={{ color: l.trim().startsWith('#') ? C.termGris : undefined }}>{!l.trim().startsWith('#') && !/^\s*[{\["}]/.test(l) ? <span style={{ color: C.termVerde }}>$ </span> : null}{l}</div>)}
                  </div>
                </div>
              ) : (
                <div style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {imagen ? <Img src={staticFile(imagen)} style={{ maxWidth: '100%', maxHeight: '100%', borderRadius: 4, boxShadow: '0 24px 50px #00000026', transform: `scale(${kb})` }} /> : null}
                  {video ? <OffthreadVideo src={staticFile(video)} muted style={{ maxWidth: '100%', maxHeight: '100%', borderRadius: 4, boxShadow: '0 24px 50px #00000026' }} /> : null}
                </div>
              )}
            </div>
          );
        })() : null}
      </div>
    </AbsoluteFill>
  );
};

/* Gráfica para lecciones de números (bolsa, cripto, interés compuesto). "barras" crecen una por una; "linea" se dibuja.
 * La última barra (o el último punto) va en el color de acento: es la que importa. */
const Grafica = ({ g, frame, fps }: { g: NonNullable<Props['grafica']>; frame: number; fps: number }) => {
  const datos = g.datos.slice(0, 8);
  if (g.tipo === 'velas') return <Velas g={g} frame={frame} />;
  const max = Math.max(...datos.map((d) => d.valor), 1);
  // las barras empiezan en cero; la línea empieza un poco abajo de su mínimo para que se vea cómo cambia
  const min = g.tipo === 'linea' ? Math.min(...datos.map((d) => d.valor)) * 0.85 : Math.min(0, ...datos.map((d) => d.valor));
  const W = 820;
  const H = 560;
  const base = H - 70;
  const alto = (v: number) => ((v - min) / (max - min || 1)) * (base - 70);
  const paso = W / datos.length;
  const aparece = (i: number) => interpolate(frame, [18 + i * 9, 34 + i * 9], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: (x) => 1 - Math.pow(1 - x, 3) });
  const valor = (d: { valor: number; texto?: string }) => d.texto ?? d.valor.toLocaleString('en-US');
  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      {g.titulo ? <div style={{ fontFamily: MONO, fontSize: 26, letterSpacing: 2, textTransform: 'uppercase', color: C.tinta, opacity: 0.82, marginBottom: 18, alignSelf: 'flex-start' }}>{g.titulo}</div> : null}
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ overflow: 'visible' }}>
        <line x1={0} x2={W} y1={base} y2={base} stroke={C.tinta} strokeWidth={3} />
        {g.tipo === 'linea' ? (() => {
          const pts = datos.map((d, i) => [paso * i + paso / 2, base - alto(d.valor)]);
          const largo = pts.reduce((acc, p, i) => (i ? acc + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);
          const t = interpolate(frame, [16, 16 + datos.length * 10], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
          return (
            <>
              <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={C.acento} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={largo} strokeDashoffset={largo * (1 - t)} />
              {pts.map((p, i) => {
                const a = aparece(i);
                return (
                  <g key={i} opacity={a}>
                    <circle cx={p[0]} cy={p[1]} r={i === pts.length - 1 ? 14 : 9} fill={i === pts.length - 1 ? C.acento : C.tinta} />
                    <text x={p[0]} y={p[1] - 26} textAnchor="middle" fontFamily={TITULO} fontWeight={800} fontSize={i === pts.length - 1 ? 38 : 30} fill={i === pts.length - 1 ? C.acento : C.tinta}>{valor(datos[i])}</text>
                    <text x={p[0]} y={base + 46} textAnchor="middle" fontFamily={MONO} fontSize={26} fill={C.tinta} opacity={0.7}>{datos[i].etiqueta}</text>
                  </g>
                );
              })}
            </>
          );
        })() : datos.map((d, i) => {
          const a = aparece(i);
          const h = alto(d.valor) * a;
          const ultima = i === datos.length - 1;
          const x = paso * i + paso * 0.16;
          const w = paso * 0.68;
          return (
            <g key={i}>
              <rect x={x} y={base - h} width={w} height={h} fill={ultima ? C.acento : C.tinta} opacity={ultima ? 1 : 0.85} />
              <text x={x + w / 2} y={base - h - 18} textAnchor="middle" fontFamily={TITULO} fontWeight={800} fontSize={ultima ? 38 : 30} fill={ultima ? C.acento : C.tinta} opacity={a}>{valor(d)}</text>
              <text x={x + w / 2} y={base + 40} textAnchor="middle" fontFamily={MONO} fontSize={22} fill={C.tinta} opacity={0.7 * a}>
                {d.etiqueta.split(' · ').map((parte, k) => <tspan key={k} x={x + w / 2} dy={k ? 26 : 0}>{parte}</tspan>)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

/* Velas japonesas: cuerpo de apertura a cierre (verde si cerró arriba, rojo si abajo) y mecha de máximo a mínimo. Aparecen una por una. */
const Velas = ({ g, frame }: { g: NonNullable<Props['grafica']>; frame: number }) => {
  const datos = g.datos.slice(0, 14);
  const hi = Math.max(...datos.map((d) => d.h ?? d.valor));
  const lo = Math.min(...datos.map((d) => d.l ?? d.valor));
  const W = 820;
  const H = 560;
  const y = (v: number) => 40 + ((hi - v) / (hi - lo || 1)) * (H - 120);
  const paso = W / datos.length;
  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      {g.titulo ? <div style={{ fontFamily: MONO, fontSize: 26, letterSpacing: 2, textTransform: 'uppercase', color: C.tinta, opacity: 0.82, marginBottom: 18, alignSelf: 'flex-start' }}>{g.titulo}</div> : null}
      <svg width="100%" viewBox={`0 0 ${W} ${H}`}>
        {datos.map((d, i) => {
          const a = interpolate(frame, [14 + i * 5, 24 + i * 5], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
          const sube = (d.c ?? 0) >= (d.o ?? 0);
          const color = sube ? '#12A150' : '#D93A3A';
          const x = paso * i + paso / 2;
          const top = y(Math.max(d.o ?? 0, d.c ?? 0));
          const bot = y(Math.min(d.o ?? 0, d.c ?? 0));
          return (
            <g key={i} opacity={a}>
              <line x1={x} x2={x} y1={y(d.h ?? d.valor)} y2={y(d.l ?? d.valor)} stroke={color} strokeWidth={4} />
              <rect x={x - paso * 0.3} y={top} width={paso * 0.6} height={Math.max(4, bot - top)} fill={color} />
              <text x={x} y={H - 20} textAnchor="middle" fontFamily={MONO} fontSize={22} fill={C.tinta} opacity={0.6}>{d.etiqueta}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
