/* EscenaPersonajes — De 1 a 3 personas en escena, con pose y cara; pueden caminar y una puede hablar con globo.
 * Sirve para historias, "¿qué pasaría si?", POVs, conversaciones. El look (vectorial, cartoon, kurzgesagt, comic) lo pone el estilo.
 */
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { type PersonaProps, type Trazo } from '../../personajes/Persona';
import { Figura } from '../../personajes/Figura';
import { FondoPersonas } from './fondos';
import { FondoLugar, Fuga, Puerta, PARED_LUGAR } from './lugares';
import { SANS, MANO } from '../../fuentes';

interface Piensa { icono?: string; iconoSvg?: string; revienta?: number }
interface Personaje extends PersonaProps { tipo?: 'persona' | 'peep' | 'avatar'; [otro: string]: unknown; x?: number; escala?: number; camina?: 'izq' | 'der'; nombre?: string; acostado?: boolean; cobija?: string; piensa?: Piensa }
interface Props {
  personajes: Personaje[];
  globo?: { de?: number; texto: string };
  titulo?: string;
  look?: Trazo;
  colorFondo?: string;
  lugar?: string;
  fondoIA?: string; // imagen de public/fondos-ia (ej. "cocina-1"): fondo con mucho detalle hecho con IA gratis (sd-turbo), con zoom lento. Ya viene desenfocado en el jpg: un blur de CSS hacía el render 4 veces más lento
  lejos?: { icono?: string; iconoSvg?: string };
  camino?: boolean;
  plano?: 'abierto' | 'normal';
  puerta?: { lado?: 'izq' | 'der'; abierta?: boolean; cierra?: boolean; color?: string };
  hora?: 'dia' | 'noche' | 'tarde';
  fuga?: { tipo?: 'tubo' | 'cerca' | 'via'; lado?: 'izq' | 'der' | 'centro'; color?: string; delante?: boolean; huecos?: boolean; torcida?: boolean; movil?: { icono?: string; iconoSvg?: string; en?: number; dura?: number } };
  duracionFrames: number;
}


/* Dónde se para cada quien, para que nadie se corte en la orilla ni se encime con otro:
 *  - lo que trae en la mano no se sale del cuadro (se recorre hacia dentro)
 *  - si lo que trae en la mano taparía a su vecino, voltea al otro lado
 *  - el que camina no atraviesa a los que están parados ni se sale de la pantalla
 *  (errores reales: pan cortado en la orilla, pan tapando la cara del vecino, panadero caminando encima de la vecina) */
const acomodar = (lista: Personaje[], plano: 'abierto' | 'normal', puerta?: Props['puerta']) => {
  const n = lista.length;
  const datos = lista.map((p, i) => {
    // más grandes: llenan la pantalla (antes sobraba mucho piso abajo)
    const alto = 820 * (p.escala ?? (n === 1 ? 1.25 : n === 2 ? 1.05 : 0.88)) * (plano === 'abierto' ? 0.7 : 1);
    const u = alto / 400 / 1080; // una unidad del dibujo, en fracción del ancho de la pantalla
    const t = p.sostiene ? ((p.sostiene as { tamano?: number }).tamano ?? 110) : 0;
    const frente = (t ? (p.pose === 'levantar' || p.pose === 'celebrar' ? 92 + t : 122 + t * 0.9) : ['senalar', 'saludar', 'celebrar'].includes(String(p.pose)) ? 125 : 85) * u;
    const atras = 80 * u;
    const base = p.x ?? (n === 1 ? 0.5 : n === 2 ? 0.3 + i * 0.4 : 0.2 + i * 0.3);
    return { p, base, alto, u, t, frente, atras };
  });
  const res = datos.map((d, i) => {
    const { p } = d;
    let base = d.base;
    let mirando: 'izq' | 'der' = (p.mirando as 'izq' | 'der') ?? (p.camina ? p.camina : base < 0.5 ? 'der' : 'izq');
    // lo que trae en la mano no debe tapar al de enfrente
    if (d.t && !p.mirando && !p.camina) {
      const lado = mirando === 'der' ? 1 : -1;
      const espacio = (l: number) => Math.min(...datos.filter((o, j) => j !== i && (o.base - base) * l > 0).map((o) => Math.abs(o.base - base) - o.atras), l > 0 ? 0.98 - base : base - 0.02);
      // voltea hacia el lado con más espacio (si de los dos lados hay alguien, el que esté más lejos)
      if (espacio(lado) < d.frente + 0.02 && espacio(-lado) > espacio(lado)) mirando = mirando === 'der' ? 'izq' : 'der';
    }
    // que no se salga del cuadro (lo que trae en la mano incluido)
    const der = mirando === 'der' ? d.frente : d.atras;
    const izq = mirando === 'der' ? d.atras : d.frente;
    base = Math.max(0.02 + izq, Math.min(0.98 - der, base));
    // el que camina: va de un lado a otro sin atravesar a los demás ni salirse
    let x0 = base;
    let x1 = base;
    let caminaEnSuLugar = false;
    let lo = 0.02 + izq;
    let hi = 0.98 - der;
    if (p.camina) {
      for (const [j, o] of datos.entries()) {
        if (j === i || lista[j].camina) continue;
        // hasta dónde llegan los brazos (o lo que trae) del que está parado, hacia el que camina
        const oMira = (lista[j].mirando as string) ?? (o.base < 0.5 ? 'der' : 'izq');
        const haciaMi = (o.base > base) === (oMira === 'izq') ? o.frente : o.atras;
        const espacio = Math.max(0.2, haciaMi + d.frente * 0.5);
        if (o.base > base) hi = Math.min(hi, o.base - espacio); else lo = Math.max(lo, o.base + espacio);
      }
      const ida = p.camina === 'der' ? 1 : -1;
      x0 = Math.max(lo, Math.min(hi, base - 0.25 * ida));
      x1 = Math.max(lo, Math.min(hi, base + 0.25 * ida));
      // camina hacia la puerta: llega hasta adentro del marco (cruza la puerta)
      const ladoPuerta = puerta ? puerta.lado ?? 'der' : null;
      // hacia la puerta: sale del cuadro por ella; alejándose de la puerta: entra por ella
      // (llega al marco con la cara dentro del cuadro; error real: se salía por la orilla y la toma quedaba vacía)
      const enPuerta = ladoPuerta === 'der' ? 0.78 : 0.22;
      // si la puerta se cierra, sale del todo (y la puerta se cierra DETRÁS de él, no encima)
      if (ladoPuerta && p.camina === ladoPuerta) { x1 = puerta?.cierra ? (ladoPuerta === 'der' ? 1.15 : -0.15) : enPuerta; x0 = Math.max(lo, Math.min(hi, enPuerta - 0.4 * ida)); }
      else if (ladoPuerta && p.camina) { x0 = enPuerta; x1 = Math.max(lo, Math.min(hi, x0 + 0.4 * ida)); }
      if (Math.abs(x1 - x0) < 0.12) { x0 = x1 = Math.max(lo, Math.min(hi, base)); caminaEnSuLugar = true; }
      base = x0 + (x1 - x0) / 2;
    }
    return { p, base, x0, x1, alto: d.alto, mirando, caminaEnSuLugar, lo, hi, base0: d.base };
  });
  // Varios caminando al mismo lado: caminan en grupo, con la misma distancia entre ellos todo el tiempo.
  // (error real: 3 caminando a la derecha se juntaban al final y quedaban encimados)
  for (const dir of ['izq', 'der'] as const) {
    const grupo = res.filter((r) => r.p.camina === dir);
    if (grupo.length < 2 || puerta) continue;
    const ida = dir === 'der' ? 1 : -1;
    // cuánto se puede mover el grupo completo sin que nadie se salga ni atraviese a los que están parados
    let desde = Math.max(...grupo.map((r) => r.lo - r.base0));
    let hasta = Math.min(...grupo.map((r) => r.hi - r.base0));
    // casi sin espacio para avanzar (3 repartidos en toda la pantalla): se juntan a 0.25 entre sí y empiezan atrás,
    // así caminan de verdad en vez de caminar en su lugar (error real: tres "caminando" como en caminadora)
    if (hasta - desde < 0.2) {
      const orden = [...grupo].sort((a, b) => (a.base0 - b.base0) * ida);
      const sp = Math.min(0.25, Math.abs(orden[orden.length - 1].base0 - orden[0].base0) / Math.max(1, orden.length - 1));
      const atras = ida > 0 ? orden[0].lo : orden[0].hi;
      orden.forEach((r, k) => { r.base0 = atras + k * sp * ida; });
      desde = Math.max(...grupo.map((r) => r.lo - r.base0));
      hasta = Math.min(...grupo.map((r) => r.hi - r.base0));
    }
    const a0 = Math.max(desde, Math.min(hasta, -0.25 * ida));
    const a1 = Math.max(desde, Math.min(hasta, 0.25 * ida));
    for (const r of grupo) {
      if (Math.abs(a1 - a0) < 0.12) { r.x0 = r.x1 = r.base0; r.caminaEnSuLugar = true; } else { r.x0 = r.base0 + a0; r.x1 = r.base0 + a1; }
      r.base = r.x0 + (r.x1 - r.x0) / 2;
    }
  }
  return res;
};

export const EscenaPersonajes = ({ personajes, globo, titulo, look = 'vectorial', colorFondo, lugar, fondoIA, lejos, camino, fuga, puerta, hora, plano = 'normal', duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const salida = 1; // sin desvanecer: los cortes los hace la transición (antes se oscurecía cada toma al final)
  const lista = (personajes ?? []).slice(0, 3);
  const n = lista.length;
  const globoIn = spring({ frame: frame - 10, fps, config: { damping: 12, stiffness: 180 } });
  const avance = interpolate(frame, [0, duracionFrames], [0, 1], { extrapolateRight: 'clamp' });
  const quien = globo ? Math.min(n - 1, globo.de ?? 0) : -1;
  const acomodos = acomodar(lista, plano, puerta);

  return (
    <AbsoluteFill style={{ opacity: salida, overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: plano === 'abierto' ? 'translateY(-460px)' : undefined }}>
        {fondoIA ? (
          <AbsoluteFill>
            <Img src={staticFile(`fondos-ia/${fondoIA}.jpg`)} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.04 + avance * 0.06})`, filter: undefined }} />
            <AbsoluteFill style={{ background: 'linear-gradient(transparent 62%, rgba(0,0,0,0.35))' }} />
          </AbsoluteFill>
        ) : lugar ? <FondoLugar lugar={lugar} lejosSvg={lejos?.iconoSvg} camino={camino} hora={hora} /> : <FondoPersonas look={look} color={colorFondo} />}
        {fuga && !fuga.delante ? <Fuga {...fuga} /> : null}
      </AbsoluteFill>
      {puerta ? <Puerta {...puerta} pared={(lugar === 'recamara' && hora === 'dia' ? '#a8c5e6' : PARED_LUGAR[lugar ?? '']) ?? '#f2e6d0'} capa="atras" duracionFrames={duracionFrames} /> : null}
      {titulo ? (
        <div style={{ position: 'absolute', top: 190, left: 60, right: 60, textAlign: 'center', fontFamily: SANS, fontWeight: 900, fontSize: 92, textTransform: 'uppercase', lineHeight: 0.95,
          color: look === 'comic' || look === 'cartoon' ? '#fff' : '#fff', WebkitTextStroke: look === 'comic' || look === 'cartoon' ? '10px #141414' : '0', paintOrder: 'stroke fill',
          textShadow: look === 'vectorial' ? '0 0 30px #ff4d6d88' : '6px 6px 0 #141414' }}>{titulo}</div>
      ) : null}
      {acomodos.map(({ p, base, x0, x1, alto, mirando, caminaEnSuLugar }, i) => {
        // arranca y frena suave (nada se mueve lineal: principios de animación)
        const fin = puerta?.cierra && p.camina === (puerta.lado ?? 'der') ? 0.58 : 1;
        const dx = p.camina ? interpolate(avance, [0, fin], [x0 - base, x1 - base], { easing: Easing.bezier(0.45, 0, 0.55, 1), extrapolateRight: 'clamp' }) : 0;
        const entra = spring({ frame: frame - i * 4, fps, config: { damping: 14, stiffness: 140 } });
        if (p.acostado) {
          // acostado en la cama (lugar "recamara"): la persona se recuesta con la cabeza en la almohada y una cobija encima
          return (
            <div key={i} style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: 1920 }}>
              {/* como en las caricaturas: la cabeza derechita en la almohada y la cobija hasta el cuello */}
              <div style={{ position: 'absolute', left: 300, top: 1000, width: 260, height: 100, borderRadius: 44, background: '#fff', border: '6px solid #1b1b1b' }} />
              <div style={{ position: 'absolute', left: 430 - 140, top: 1080 - 300 + Math.sin(frame / 20) * 3, width: 280, height: 300, overflow: 'hidden' }}>
                <Figura {...({ ...p, gorra: false, casco: false, sostiene: undefined, accion: undefined, pose: 'normal', mandil: false } as never)} zetas={false} trazo={look} alto={560} mirando="der" caminando={false} hablando={false} semilla={i + 1} />
              </div>
              {p.expresion === 'dormido' ? [0, 1, 2].map((k) => { const v = ((frame + k * 20) % 60) / 60; return <div key={k} style={{ position: 'absolute', left: 560 + v * 60 + k * 14, top: 800 - v * 160, fontFamily: SANS, fontWeight: 900, fontSize: 50 + v * 30, color: '#fff', WebkitTextStroke: '6px #1b1b1b', paintOrder: 'stroke fill', opacity: 1 - v * 0.8 }}>Z</div>; }) : null}
              <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
                <path d={`M 330 ${1062 - Math.sin(frame / 20) * 3} Q 560 ${1000 - Math.sin(frame / 20) * 8} 760 1040 Q 900 1010 1010 1060 L 1010 1200 L 330 1200 Z`} fill={(p.cobija as string) ?? '#3a86ff'} stroke="#1b1b1b" strokeWidth={7} strokeLinejoin="round" />
                <path d={`M 340 ${1090 - Math.sin(frame / 20) * 3} Q 560 ${1050 - Math.sin(frame / 20) * 6} 1000 1090`} fill="none" stroke="#ffffff66" strokeWidth={14} strokeLinecap="round" />
              </svg>
            </div>
          );
        }
        return (
          <div key={i} style={{ position: 'absolute', left: `${(base + dx) * 100}%`, bottom: plano === 'abierto' ? 820 : 470, transform: `translateX(-50%) translateY(${(1 - entra) * 40}px)` }}> {/* entrada cortita: antes subían 300 px y en cada corte se veían desacomodados */}
            <Figura {...({ ...p, ...(p.accion === 'hornear' ? { accion: undefined, pose: 'sostener', sostiene: frame < 22 ? p.sostiene : undefined } : {}) } as never)} trazo={look} alto={alto} mirando={p.accion === 'hornear' ? 'izq' : mirando} caminando={!!p.camina || p.caminando || caminaEnSuLugar} hablando={p.hablando ?? i === quien} semilla={i + 1} />
            {p.nombre ? <div style={{ textAlign: 'center', marginTop: -20, fontFamily: SANS, fontWeight: 800, fontSize: 30, color: '#fff', textShadow: '0 2px 8px #000' }}>{p.nombre}</div> : null}
          </div>
        );
      })}
      {/* hornear: la puerta del horno se abre, lo que traía en la mano entra volando, se cierra y el horno brilla */}
      {lugar === 'cocina' && acomodos.some((a) => a.p.accion === 'hornear') ? (() => {
        const a = acomodos.find((x) => x.p.accion === 'hornear')!;
        const sv = (a.p.sostiene as { iconoSvg?: string } | undefined)?.iconoSvg;
        const abre = interpolate(frame, [8, 18, 34, 42], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        const vuela = interpolate(frame, [20, 32], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        const hx = a.base * 1080 - 200;
        const brillo = frame > 42 ? 0.5 + Math.sin(frame / 4) * 0.3 : 0;
        return (
          <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
            {/* hueco oscuro del horno y su puerta que baja (el horno está en x 60-380, y 980-1280) */}
            <rect x={95} y={1045} width={250} height={150} rx={10} fill="#2b2b2b" opacity={abre} />
            <g transform={`translate(95 1195) scale(1 ${Math.cos(abre * 1.35)}) translate(-95 -1195)`}>
              <rect x={95} y={1045} width={250} height={150} rx={10} fill={`rgb(255, ${150 + brillo * 60}, 60)`} stroke="#1b1b1b" strokeWidth={5} />
            </g>
            {sv && frame >= 20 && vuela < 1 ? <image href={`data:image/svg+xml;utf8,${encodeURIComponent(sv)}`} x={hx + (220 - hx) * vuela - 60 * (1 - vuela * 0.5)} y={1100 - Math.sin(vuela * Math.PI) * 180 - 60} width={120 * (1 - vuela * 0.5)} height={120 * (1 - vuela * 0.5)} /> : null}
            {brillo ? <circle cx={220} cy={1120} r={150} fill="#ffb703" opacity={brillo * 0.35} /> : null}
          </svg>
        );
      })() : null}
      {fuga?.delante ? <AbsoluteFill style={{ transform: plano === 'abierto' ? 'translateY(-460px)' : undefined }}><Fuga {...fuga} /></AbsoluteFill> : null}
      {/* burbuja de pensamiento: lo que tiene en la cabeza (una idea, un recuerdo). Con "revienta" se rompe y queda un "?" */}
      {acomodos.map(({ p, base, x0, x1, alto, mirando }, i) => {
        const pi = p.piensa;
        if (!pi || p.acostado) return null;
        const dx = p.camina ? interpolate(avance, [0, 1], [x0 - base, x1 - base], { easing: Easing.bezier(0.45, 0, 0.55, 1) }) : 0;
        // casi encima de la cabeza (muy a un lado se salía del cuadro en los acercamientos)
        const cx = Math.max(190, Math.min(890, (base + dx) * 1080 + (mirando === 'der' ? 70 : -70)));
        const cabeza = 1920 - (plano === 'abierto' ? 820 : 470) - alto * 0.98;
        const cy = Math.max(230, cabeza - 175);
        const fr = pi.revienta !== undefined ? Math.round(pi.revienta * fps) : null;
        const entra = spring({ frame, fps, config: { damping: 12, stiffness: 160 } }); // desde el primer cuadro (sirve de portada)
        const rota = fr !== null ? interpolate(frame, [fr, fr + 6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 0;
        const pregunta = fr !== null && frame >= fr ? spring({ frame: frame - fr - 4, fps, config: { damping: 9 } }) : !pi.icono ? entra : 0;
        const hx = (base + dx) * 1080 + (mirando === 'der' ? 40 : -40);
        return (
          <svg key={`p${i}`} width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
            {rota < 1 ? (
              <g opacity={1 - rota} transform={`translate(${cx} ${cy}) scale(${entra * (1 + rota * 0.5)}) translate(${-cx} ${-cy})`}>
                {[0, 1].map((k) => <circle key={k} cx={hx + (cx - hx) * (0.3 + k * 0.28)} cy={cabeza + 30 - k * 70} r={14 + k * 8} fill="#fff" stroke="#141414" strokeWidth={6} />)}
                {[[-95, -10, 75], [-35, -60, 85], [45, -55, 85], [100, 0, 72], [40, 55, 80], [-50, 50, 80]].map(([ox, oy, r], k) => <circle key={k} cx={cx + ox} cy={cy + oy} r={r} fill="#fff" stroke="#141414" strokeWidth={7} />)}
                <ellipse cx={cx} cy={cy} rx={150} ry={95} fill="#fff" />
                {pi.iconoSvg ? <image href={`data:image/svg+xml;utf8,${encodeURIComponent(pi.iconoSvg)}`} x={cx - 85} y={cy - 85 + Math.sin(frame / 8) * 4} width={170} height={170} /> : null}
              </g>
            ) : null}
            {rota > 0 ? [0, 1, 2, 3, 4, 5].map((k) => { const a = (k / 6) * Math.PI * 2; return <circle key={`c${k}`} cx={cx + Math.cos(a) * (60 + rota * 120)} cy={cy + Math.sin(a) * (40 + rota * 90)} r={18 * (1 - rota) + 2} fill="#fff" stroke="#141414" strokeWidth={4} opacity={1 - rota} />; }) : null}
            {pregunta > 0 ? <text x={cx} y={cy + 70} textAnchor="middle" fontSize={230 * pregunta} fontWeight={900} fontFamily="sans-serif" fill="#ffd23f" stroke="#141414" strokeWidth={12} paintOrder="stroke">?</text> : null}
          </svg>
        );
      })}
      {globo && quien >= 0 ? (() => {
        const bx = acomodos[quien].base * 1080;
        return (
          <div style={{ position: 'absolute', left: Math.max(100, Math.min(1080 - 700, bx - 330)), top: titulo ? 420 : 300, width: 600, transform: `scale(${globoIn})`, transformOrigin: '50% 100%' }}>
            <div style={{ position: 'relative', background: '#fff', border: '6px solid #141414', borderRadius: 36, padding: '26px 34px', fontFamily: look === 'comic' ? MANO : SANS, fontWeight: 800, fontSize: look === 'comic' ? 64 : 58 /* mínimo 52 px para leerse en el cel (antes 46) */, color: '#141414', textAlign: 'center', lineHeight: 1.15 }}>
              {globo.texto}
              <div style={{ position: 'absolute', left: Math.max(30, Math.min(530, bx - Math.max(100, Math.min(1080 - 700, bx - 330)) - 30)), bottom: -40, width: 0, height: 0, borderLeft: '24px solid transparent', borderRight: '24px solid transparent', borderTop: '40px solid #141414' }} />
            </div>
          </div>
        );
      })() : null}
    </AbsoluteFill>
  );
};
