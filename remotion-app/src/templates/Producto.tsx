/* Producto — anuncio de un producto real con su foto recortada (sin fondo).
 * La foto la prepara herramientas/producto.js (quita el fondo y la deja en public/productos/<id>/).
 * Modos:
 *  - 'heroe'      : el producto cae, rebota y gira poquito; sombra en el piso; nombre arriba; sello opcional.
 *  - 'beneficios' : el producto al centro y flechas que salen a puntos de la foto con cada beneficio.
 *  - 'detalle'    : acercamiento lento a una parte de la foto (punto x,y de 0 a 1) con una etiqueta.
 *  - 'comparar'   : pantalla partida: "sin" (problema, gris) contra "con" (el producto).
 *  - 'precio'     : precio de antes tachado → precio nuevo, y botón de llamada a la acción.
 * Todo sale de useCurrentFrame/spring/interpolate. Nada de reseñas ni testimonios inventados.
 */
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { getTema } from '../temas';
import { ProductoAmbiente, TipoAmbiente } from './ProductoAmbiente';
import { useT } from '../idioma';

type Punto = { x: number; y: number }; // 0..1 sobre la foto
type Beneficio = { texto: string; x?: number; y?: number; icono?: string };

interface ProductoProps {
  modo?: 'heroe' | 'beneficios' | 'detalle' | 'comparar' | 'precio';
  imagen: string; // ruta en public/, PNG sin fondo
  proporcion?: number; // ancho/alto de la foto (lo pone herramientas/producto.js)
  nombre?: string;
  frase?: string; // texto corto arriba (heroe / detalle)
  sello?: string; // heroe: 'NUEVO', '2x1'...
  beneficios?: Beneficio[];
  punto?: Punto; // detalle
  etiqueta?: string; // detalle
  sin?: string; // comparar: el problema
  con?: string; // comparar: con el producto
  precio?: string;
  precioAntes?: string;
  cta?: string;
  fondo?: string;
  acento?: string;
  oscuro?: boolean; // fondo oscuro de cine con luz encima del producto
  ambiente?: TipoAmbiente; // cosas flotando: dulces, chile, hielo, gotas, chispas
  giro3d?: boolean; // el producto se mece en 3D (por defecto sí)
  duracionFrames: number;
  cuenta?: string;
}

const FUENTE = 'Archivo, Inter, sans-serif';
const ARRIBA = 300; // zona del producto: de ARRIBA a ABAJO (deja libre la franja de subtítulos ~1430)
const ABAJO = 1330;

const facil = (f: number, a: number, b: number) =>
  interpolate(f, [a, b], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

export const Producto = (p: ProductoProps) => {
  const T = useT();
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const tema = getTema(p.cuenta);
  const modo = p.modo ?? 'heroe';
  const acento = p.acento ?? tema.colorPrimario ?? '#FF4D2E';
  const oscuro = !!p.oscuro;
  const fondo = p.fondo ?? (oscuro ? '#0F0E12' : '#F4F1EA');
  const tinta = oscuro ? '#FFFFFF' : '#111111';
  const cajaFondo = oscuro ? '#FFFFFF' : '#111111';
  const cajaTinta = oscuro ? '#111111' : '#FFFFFF';
  const Atras = p.ambiente ? <ProductoAmbiente tipo={p.ambiente} capa="atras" /> : null;
  const Frente = p.ambiente ? <ProductoAmbiente tipo={p.ambiente} capa="frente" /> : null;
  const Polvo = p.ambiente === 'dulces' ? <ProductoAmbiente tipo="chile" capa="atras" /> : null;
  const src = staticFile(p.imagen);
  const prop = p.proporcion ?? 0.6;

  const entra = spring({ frame, fps, config: { damping: 11, stiffness: 140, mass: 0.9 } });
  // brillo que cruza el producto cada ~2.5 s (en %, de -40 a 140)
  const brillo = -40 + ((frame + 10) % 75) / 75 * 180;
  const flota = Math.sin(frame / 22) * 10;

  const Fondo = (
    <AbsoluteFill style={{ background: fondo }}>
      <AbsoluteFill
        style={{
          background: oscuro
            ? `radial-gradient(ellipse 60% 45% at 50% 48%, ${acento}55 0%, ${acento}1a 45%, transparent 75%), radial-gradient(ellipse 90% 70% at 50% 50%, transparent 50%, rgba(0,0,0,.75) 100%)`
            : `radial-gradient(circle at 50% 46%, ${acento}2e 0%, ${acento}10 30%, transparent 58%)`,
        }}
      />
      {oscuro ? (
        <AbsoluteFill style={{ background: `linear-gradient(${100 + Math.sin(frame / 50) * 8}deg, transparent 35%, rgba(255,255,255,.06) 50%, transparent 65%)` }} />
      ) : null}
      {Polvo}
      {Atras}
    </AbsoluteFill>
  );

  // Foto del producto con sombra en el piso. alto = px de alto de la foto.
  const Foto = ({ alto, cx, base, giro = 0, escala = 1, opacidad = 1, gris = false }: {
    alto: number; cx: number; base: number; giro?: number; escala?: number; opacidad?: number; gris?: boolean;
  }) => (
    <>
      <div
        style={{
          position: 'absolute', left: cx - alto * 0.28, top: base - 22, width: alto * 0.56, height: 44,
          borderRadius: '50%', background: 'rgba(0,0,0,0.28)', filter: 'blur(18px)',
          opacity: opacidad * (0.55 + 0.45 * escala), transform: `scaleX(${0.7 + 0.3 * escala})`,
        }}
      />
      <div
        style={{
          position: 'absolute', height: alto, width: alto * prop, left: cx, top: base - alto,
          transform: `translateX(-50%) perspective(1600px) rotateY(${p.giro3d === false || gris ? 0 : Math.sin(frame / 28) * 14}deg) rotate(${giro}deg) scale(${escala})`,
          transformOrigin: '50% 100%', opacity: opacidad,
          filter: gris ? 'grayscale(1) contrast(.9) brightness(1.05)' : oscuro ? `drop-shadow(0 0 60px ${acento}66) drop-shadow(0 40px 50px rgba(0,0,0,.6))` : 'drop-shadow(0 30px 40px rgba(0,0,0,.18))',
        }}
      >
        <Img src={src} style={{ width: '100%', height: '100%' }} />
        {gris ? null : (
          <div
            style={{
              position: 'absolute', inset: 0,
              background: `linear-gradient(115deg, transparent ${brillo - 18}%, rgba(255,255,255,.55) ${brillo}%, transparent ${brillo + 18}%)`,
              WebkitMaskImage: `url(${src})`, WebkitMaskSize: '100% 100%', maskImage: `url(${src})`, maskSize: '100% 100%',
              mixBlendMode: 'screen',
            }}
          />
        )}
      </div>
    </>
  );

  const Titulo = ({ texto, y = 150, tam = 88, desde = 0 }: { texto?: string; y?: number; tam?: number; desde?: number }) => {
    if (!texto) return null;
    const t = spring({ frame: frame - desde, fps, config: { damping: 14, stiffness: 160 } });
    return (
      <div
        style={{
          position: 'absolute', top: y, left: 70, right: 70, textAlign: 'center', fontFamily: FUENTE,
          fontWeight: 900, fontSize: tam, lineHeight: 1.02, color: tinta, letterSpacing: -1.5,
          opacity: t, transform: `translateY(${(1 - t) * 40}px)`,
        }}
      >
        {texto}
      </div>
    );
  };

  if (modo === 'heroe') {
    const cae = interpolate(entra, [0, 1], [-900, 0]);
    const giro = interpolate(entra, [0, 1], [-14, 0]) + Math.sin(frame / 30) * 1.5;
    const sello = spring({ frame: frame - 18, fps, config: { damping: 8, stiffness: 200 } });
    const golpe = frame >= 9 && frame < 20 ? (20 - frame) / 11 : 0; // cuando aterriza
    const temblor = golpe * Math.sin(frame * 2.7) * 14;
    const destello = interpolate(frame, [8, 10, 18], [0, 0.55, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    return (
      <AbsoluteFill>
        {Fondo}
        <Titulo texto={p.frase ?? p.nombre} desde={6} />
        <div style={{ position: 'absolute', inset: 0, transform: `translate(${temblor}px, ${cae + flota}px)` }}>
          <Foto alto={880} cx={width / 2} base={ABAJO} giro={giro} escala={1 + Math.sin(frame / 40) * 0.01} />
        </div>
        {p.sello ? (
          <div
            style={{
              position: 'absolute', left: 90, top: 400, width: 220, height: 220, borderRadius: '50%',
              background: acento, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
              textAlign: 'center', fontFamily: FUENTE, fontWeight: 900, fontSize: p.sello.length > 6 ? 44 : 60,
              lineHeight: 1, transform: `scale(${sello}) rotate(${-12 + sello * 4}deg)`, boxShadow: '0 16px 40px rgba(0,0,0,.2)',
              padding: 20,
            }}
          >
            {p.sello}
          </div>
        ) : null}
        <AbsoluteFill style={{ background: '#fff', opacity: destello, pointerEvents: 'none' }} />
      {Frente}
      </AbsoluteFill>
    );
  }

  if (modo === 'beneficios') {
    // ordenados de arriba a abajo: así las flechas no se cruzan
    const lista = (p.beneficios ?? []).slice(0, 4).map((b, i) => ({ ...b, y: b.y ?? 0.2 + i * 0.2 })).sort((a, b) => a.y - b.y);
    const alto = 900;
    const base = ABAJO;
    const izq = width / 2 - (alto * prop) / 2;
    // altura de cada caja = altura de su punto en la foto, sin encimarse con la del mismo lado
    const alturas: number[] = [];
    lista.forEach((b, i) => {
      let y = base - alto + b.y * alto;
      y = Math.min(Math.max(y, 420), 1240);
      const previa = alturas[i - 2];
      if (previa !== undefined && y < previa + 190) y = previa + 190;
      alturas.push(y);
    });
    const anchoCaja = Math.max(300, Math.min(440, (width - alto * prop) / 2 - 50));
    const cada = Math.max(18, Math.floor((p.duracionFrames - 30) / Math.max(1, lista.length)));
    return (
      <AbsoluteFill>
        {Fondo}
        <Titulo texto={p.nombre} y={140} tam={72} />
        <div style={{ position: 'absolute', inset: 0, transform: `translateY(${(1 - entra) * 200 + flota * 0.5}px)`, opacity: entra }}>
          <Foto alto={alto} cx={width / 2} base={base} />
        </div>
        <svg width={width} height={1920} style={{ position: 'absolute', inset: 0 }}>
          {lista.map((b, i) => {
            const t = facil(frame, 14 + i * cada, 26 + i * cada);
            const px = izq + (b.x ?? 0.5) * alto * prop;
            const py = base - alto + b.y * alto;
            const lado = i % 2 === 0 ? -1 : 1;
            const ex = lado < 0 ? 40 + anchoCaja : width - 40 - anchoCaja;
            const ey = alturas[i];
            return (
              <g key={i} opacity={t}>
                <line x1={px} y1={py} x2={px + (ex - px) * t} y2={py + (ey - py) * t} stroke={tinta} strokeWidth={5} />
                <circle cx={px} cy={py} r={16 * t} fill={acento} stroke={oscuro ? '#111' : '#fff'} strokeWidth={5} />
              </g>
            );
          })}
        </svg>
        {lista.map((b, i) => {
          const t = spring({ frame: frame - (22 + i * cada), fps, config: { damping: 12, stiffness: 180 } });
          const lado = i % 2 === 0 ? -1 : 1;
          const ey = alturas[i];
          return (
            <div
              key={i}
              style={{
                position: 'absolute', top: ey - 56, width: anchoCaja,
                ...(lado < 0 ? { left: 40 } : { right: 40 }),
                background: cajaFondo, color: cajaTinta, borderRadius: 22, padding: '22px 28px', fontFamily: FUENTE,
                fontWeight: 800, fontSize: anchoCaja < 360 ? 42 : 48, lineHeight: 1.08, transform: `scale(${t})`,
                transformOrigin: lado < 0 ? '100% 50%' : '0% 50%', boxShadow: '0 12px 30px rgba(0,0,0,.18)',
                borderLeft: lado < 0 ? 'none' : `12px solid ${acento}`, borderRight: lado < 0 ? `12px solid ${acento}` : 'none',
              }}
            >
              {b.texto}
            </div>
          );
        })}
      {Frente}
      </AbsoluteFill>
    );
  }

  if (modo === 'detalle') {
    const pt = p.punto ?? { x: 0.5, y: 0.3 };
    const z = interpolate(frame, [0, p.duracionFrames], [1.05, 2.1], { extrapolateRight: 'clamp' });
    const alto = 1000;
    const cx = width / 2;
    const top = (ARRIBA + ABAJO) / 2 - alto / 2;
    const ox = cx + (pt.x - 0.5) * alto * prop;
    const oy = top + pt.y * alto;
    const mueve = interpolate(frame, [0, Math.min(40, p.duracionFrames)], [0, 1], { extrapolateRight: 'clamp', easing: (x) => 1 - Math.pow(1 - x, 3) });
    const et = spring({ frame: frame - 14, fps, config: { damping: 12, stiffness: 170 } });
    return (
      <AbsoluteFill>
        {Fondo}
        <AbsoluteFill style={{ transform: `translate(${(cx - ox) * mueve}px, ${(760 - oy) * mueve}px) scale(${z})`, transformOrigin: `${ox}px ${oy}px` }}>
          <Img src={src} style={{ position: 'absolute', height: alto, left: cx, top, transform: 'translateX(-50%)' }} />
        </AbsoluteFill>
        {oscuro ? <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 360, background: `linear-gradient(${fondo}, ${fondo}cc 55%, transparent)` }} /> : null}
        <Titulo texto={p.frase} y={120} tam={76} />
        {p.etiqueta ? (
          <div
            style={{
              position: 'absolute', left: 70, right: 70, top: 1180, textAlign: 'center', transform: `scale(${et})`,
            }}
          >
            <span
              style={{
                background: acento, color: '#fff', fontFamily: FUENTE, fontWeight: 900, fontSize: 60,
                padding: '18px 34px', borderRadius: 20, boxDecorationBreak: 'clone', lineHeight: 1.5,
              }}
            >
              {p.etiqueta}
            </span>
          </div>
        ) : null}
      {Frente}
      </AbsoluteFill>
    );
  }

  if (modo === 'comparar') {
    const corte = facil(frame, 0, 14);
    const con = spring({ frame: frame - 16, fps, config: { damping: 11, stiffness: 150 } });
    const mitad = width / 2;
    const Etiqueta = ({ txt, lado, color, t }: { txt?: string; lado: 0 | 1; color: string; t: number }) => (
      <div
        style={{
          position: 'absolute', top: 260, left: lado * mitad + 30, width: mitad - 60, textAlign: 'center',
          fontFamily: FUENTE, fontWeight: 900, fontSize: 76, lineHeight: 1.02, color, opacity: t,
          transform: `translateY(${(1 - t) * 30}px)`,
        }}
      >
        {txt}
      </div>
    );
    return (
      <AbsoluteFill style={{ background: fondo }}>
        <div style={{ position: 'absolute', left: 0, top: 0, width: mitad, height: 1380, background: oscuro ? '#2A2A30' : '#D9D6D0' }} />
        <div style={{ position: 'absolute', left: mitad, top: 0, width: mitad, height: 1380, background: fondo }}>
          <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle at 50% 55%, ${acento}33, transparent 60%)` }} />
        </div>
        <div style={{ position: 'absolute', left: mitad - 4, top: 0, width: 8, height: 1380 * corte, background: tinta }} />
        <div style={{ position: 'absolute', top: 120, left: 0, width: mitad, textAlign: 'center', fontFamily: FUENTE, fontWeight: 900, fontSize: 64, color: '#7a7670' }}>{T.sin}</div>
        <div style={{ position: 'absolute', top: 120, left: mitad, width: mitad, textAlign: 'center', fontFamily: FUENTE, fontWeight: 900, fontSize: 64, color: acento }}>{T.con}</div>
        <Etiqueta txt={p.sin} lado={0} color={oscuro ? '#9a98a0' : '#55524d'} t={facil(frame, 4, 16)} />
        <Etiqueta txt={p.con} lado={1} color={tinta} t={con} />
        <svg width={mitad} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
          <g transform={`translate(${mitad / 2} 860) scale(${facil(frame, 6, 18)})`} stroke="#8d8982" strokeWidth={34} strokeLinecap="round">
            <line x1={-130} y1={-130} x2={130} y2={130} />
            <line x1={130} y1={-130} x2={-130} y2={130} />
          </g>
        </svg>
        <div style={{ position: 'absolute', inset: 0, transform: `translateY(${(1 - con) * 500}px)` }}>
          <Foto alto={720} cx={mitad + mitad / 2} base={ABAJO} escala={0.98 + con * 0.02} opacidad={Math.min(1, con * 1.4)} />
        </div>
      {Frente}
      </AbsoluteFill>
    );
  }

  // precio
  const tacha = facil(frame, 16, 26);
  const nuevo = spring({ frame: frame - 26, fps, config: { damping: 7, stiffness: 190, mass: 0.8 } });
  const boton = spring({ frame: frame - 40, fps, config: { damping: 10, stiffness: 180 } });
  const late = 1 + Math.max(0, Math.sin((frame - 50) / 6)) * 0.04 * (frame > 50 ? 1 : 0);
  return (
    <AbsoluteFill>
      {Fondo}
      <Titulo texto={p.nombre} y={110} tam={70} />
      <div style={{ position: 'absolute', inset: 0, transform: `translateY(${(1 - entra) * 160 + flota * 0.4}px)`, opacity: entra }}>
        <Foto alto={560} cx={width / 2} base={820} />
      </div>
      {p.precioAntes ? (
        <div
          style={{
            position: 'absolute', top: 840, left: 0, right: 0, textAlign: 'center', fontFamily: FUENTE, fontWeight: 800,
            fontSize: 110, color: '#8a867f', opacity: facil(frame, 6, 14),
          }}
        >
          <span style={{ position: 'relative', display: 'inline-block' }}>
            {p.precioAntes}
            <span
              style={{
                position: 'absolute', left: -10, top: '52%', height: 10, width: `calc(${tacha * 100}% + 20px)`,
                background: acento, transform: 'rotate(-8deg)', borderRadius: 5,
              }}
            />
          </span>
        </div>
      ) : null}
      <div
        style={{
          position: 'absolute', top: 970, left: 0, right: 0, textAlign: 'center', fontFamily: FUENTE, fontWeight: 900,
          fontSize: 210, letterSpacing: -6, color: tinta, lineHeight: 1, transform: `scale(${nuevo})`,
        }}
      >
        {p.precio}
      </div>
      {p.cta ? (
        <div style={{ position: 'absolute', top: 1215, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
          <div
            style={{
              background: acento, color: '#fff', fontFamily: FUENTE, fontWeight: 900, fontSize: 66, padding: '32px 70px',
              borderRadius: 100, transform: `scale(${boton * late})`, boxShadow: `0 16px 40px ${acento}66`,
            }}
          >
            {p.cta} →
          </div>
        </div>
      ) : null}
      {Frente}
    </AbsoluteFill>
  );
};
