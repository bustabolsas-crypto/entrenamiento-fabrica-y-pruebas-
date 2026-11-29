/* Mundo3D: un escenario 3D con modelos low poly (CC0) donde los personajes caminan, corren,
 * saludan o se caen, los objetos aparecen o caen del cielo y la cámara se mueve sola.
 *
 * Acabados: lowpoly (caras planas), juguete (plástico brillante), plastilina (textura de dedos
 * y movimiento cortado tipo stop motion), caricatura (sombras planas + contorno negro, se ve dibujado).
 * Encima se pueden poner personajes 2D (personajes2d) y globos de diálogo (dice).
 */
import { useMemo } from 'react';
import { AbsoluteFill, Easing, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useModelo, buscarClip, altoDe, type Acabado } from './modelos';
import { ponerCara, ponerPelo, texturaCara } from './caras';
import { InteriorEscena, decoradoInterior, INTERIORES, LIMITES_CUARTO, AcabadoCuarto, type Interior, type Pantalla } from './interiores3d';
import { AMBIENTES, alturaEn, decorado, extrasDe, Terreno, Agua, Espuma, Nubes, Calles, Parcelas, Sombrilla, type Escenario } from './escenarios3d';
import { Figura } from '../../personajes/Figura';
import { SANS } from '../../fuentes';
import { useIdioma } from '../../idioma';

export interface Elemento3D {
  modelo: string;
  x?: number;
  z?: number;
  hastaX?: number;
  hastaZ?: number;
  dura?: number; // segundos que tarda en llegar
  mira?: number; // grados; 0 = hacia la cámara
  alto?: number;
  escala?: number;
  aparece?: number; // segundo de la escena en que aparece
  anim?: string;
  cae?: boolean; // cae del cielo y rebota
  dice?: string; // globo de diálogo
  bucle?: { desde: number; hasta: number; vel: number; fase?: number }; // va y vuelve a empezar (tráfico, barcos)
  y?: number; // altura extra (ej. cosas sobre un estante)
  cara?: string; // personajes de bloques: normal, feliz, grito, miedo, preocupado, enojado... (ver caras.ts)
  caras?: { cara: string; en: number }[]; // cambios de cara en el tiempo (segundo de la escena)
  pelo?: string; // corto, largo, picos, coleta, chino, copete, gorra, flequillo, calvo
  colorPelo?: string;
  colorGorra?: string;
  color?: string; // animales: color del pelaje (perritos negros, cafés, cremita...)
}

type Camara = 'orbita' | 'acercar' | 'alejar' | 'lateral' | 'picada' | 'seguir' | 'fija' | 'panoramica' | 'dron' | 'cara' | 'hombro' | 'deslizar' | 'cenital' | 'detalle';

interface Props {
  escenario?: Escenario | Interior;
  pantalla?: Pantalla; // cuarto de elección: lo que muestra la pantalla gigante
  presiona?: { boton: 1 | 2; en: number }; // botón que se aprieta y cuándo
  foco?: number; // a qué personaje miran las cámaras cara / hombro / seguir
  acabado?: Acabado;
  personajes?: Elemento3D[];
  objetos?: Elemento3D[];
  camara?: Camara;
  camino?: boolean;
  titulo?: string;
  cielo?: string;
  suelo?: string;
  personajes2d?: ({ x: number; y?: number } & Record<string, unknown>)[];
  duracionFrames: number;
  cuenta?: string;
}

const FOV = 55;
const ANCHO = 1080;
const ALTO = 1920;

const azar = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const estadoCamara = (camara: Camara, p: number, foco: THREE.Vector3, focoGiro = 0, focoAlto = 1.8, mira2?: THREE.Vector3) => {
  const e = Easing.inOut(Easing.cubic)(p);
  const L = (a: number, b: number) => a + (b - a) * e;
  switch (camara) {
    case 'orbita': {
      const a = L(-0.45, 0.45);
      return { pos: new THREE.Vector3(Math.sin(a) * 13, 5.5, Math.cos(a) * 13), mira: new THREE.Vector3(0, 1.4, 0) };
    }
    case 'acercar': return { pos: new THREE.Vector3(0, L(7, 3.2), L(17, 8)), mira: new THREE.Vector3(0, L(1.8, 1.4), 0) };
    case 'alejar': return { pos: new THREE.Vector3(0, L(3.2, 8), L(8, 18)), mira: new THREE.Vector3(0, 1.5, 0) };
    case 'lateral': return { pos: new THREE.Vector3(L(-4, 4), 4.5, 12), mira: new THREE.Vector3(L(-2, 2), 1.4, 0) };
    case 'picada': return { pos: new THREE.Vector3(0, L(20, 6), L(6, 13)), mira: new THREE.Vector3(0, 0.8, 0) };
    case 'panoramica': return { pos: new THREE.Vector3(L(-10, 10), 9, 24), mira: new THREE.Vector3(L(-6, 6), 3, -10) };
    case 'dron': return { pos: new THREE.Vector3(L(-4, 0), L(20, 6), L(42, 14)), mira: new THREE.Vector3(0, L(3, 1.4), L(-15, 0)) };
    case 'cara': {
      // primer plano a la cara, con un acercamiento lento
      const d = L(3.2, 2.4);
      const h = focoAlto * 0.86;
      return { pos: foco.clone().add(new THREE.Vector3(Math.sin(focoGiro) * d, h + 0.1, Math.cos(focoGiro) * d)), mira: foco.clone().add(new THREE.Vector3(0, h, 0)) };
    }
    case 'hombro': {
      // detrás del personaje, mirando lo que él mira
      const atras = new THREE.Vector3(-Math.sin(focoGiro) * 2.6 + Math.cos(focoGiro) * 0.9, focoAlto * 1.05, -Math.cos(focoGiro) * 2.6 - Math.sin(focoGiro) * 0.9);
      return { pos: foco.clone().add(atras), mira: mira2 ?? foco.clone().add(new THREE.Vector3(Math.sin(focoGiro) * 8, focoAlto * 0.9, Math.cos(focoGiro) * 8)) };
    }
    case 'deslizar': // pasa de lado, despacito y cerca, como un riel de cine
      return { pos: new THREE.Vector3(L(-2.6, 2.4), L(3.3, 3.0), L(4.2, 3.8)), mira: new THREE.Vector3(L(-1.0, 0.9), 0.3, -0.2) };
    case 'cenital': { // desde arriba, girando tantito
      const a = L(-0.12, 0.12);
      return { pos: new THREE.Vector3(Math.sin(a) * 1.5, L(7.4, 6.2), Math.cos(a) * 1.5), mira: new THREE.Vector3(0, 0, -0.1) };
    }
    case 'detalle': { // muy cerca de algo chiquito (el personaje "foco"), acercándose lento
      const d = L(5, 3.4) * Math.max(0.35, focoAlto); // la distancia depende de qué tan chiquito es
      const g = focoGiro + 0.8;
      return { pos: foco.clone().add(new THREE.Vector3(Math.sin(g) * d, focoAlto * 1.2 + d * 0.75, Math.cos(g) * d)), mira: foco.clone().add(new THREE.Vector3(0, Math.min(0.4, focoAlto * 0.5), 0)) };
    }
    case 'seguir': return { pos: foco.clone().add(new THREE.Vector3(0, 3.2, 8)), mira: foco.clone().add(new THREE.Vector3(0, 1.2, 0)) };
    default: return { pos: new THREE.Vector3(0, 5, 13), mira: new THREE.Vector3(0, 1.4, 0) };
  }
};

// Dónde está un elemento en el segundo t (desde que aparece)
const posicion = (el: Elemento3D, t: number, segundosEscena: number) => {
  if (el.bucle) {
    const { desde, hasta, vel, fase = 0 } = el.bucle;
    const largo = Math.abs(hasta - desde);
    const d = (((t * vel + fase * largo) % largo) + largo) % largo;
    const dir = Math.sign(hasta - desde) || 1;
    return { x: desde + dir * d, z: el.z ?? 0, seMueve: true, giro: dir > 0 ? Math.PI / 2 : -Math.PI / 2 };
  }
  const x0 = el.x ?? 0;
  const z0 = el.z ?? 0;
  const x1 = el.hastaX ?? x0;
  const z1 = el.hastaZ ?? z0;
  const dura = el.dura ?? Math.max(0.5, segundosEscena - Math.max(0, el.aparece ?? 0));
  const p = Math.min(1, Math.max(0, t / dura));
  const seMueve = x1 !== x0 || z1 !== z0;
  return { x: x0 + (x1 - x0) * p, z: z0 + (z1 - z0) * p, seMueve: seMueve && p < 1, giro: seMueve ? Math.atan2(x1 - x0, z1 - z0) : ((el.mira ?? 0) * Math.PI) / 180 };
};

const CamaraAnimada = ({ estado }: { estado: { pos: THREE.Vector3; mira: THREE.Vector3 } }) => {
  const { camera } = useThree();
  camera.position.copy(estado.pos);
  camera.lookAt(estado.mira);
  camera.updateMatrixWorld();
  return null;
};

const Pieza3D = ({ el, acabado, f, fps, segundos, esc, i }: { el: Elemento3D; acabado: Acabado; f: number; fps: number; segundos: number; esc: Escenario; i: number }) => {
  const m = useModelo(el.modelo, acabado, el.alto);
  // Caras expresivas (solo si el guion pide una cara)
  const quiereCara = !!(el.cara || el.caras?.length);
  const cara = useMemo(() => (m && quiereCara ? ponerCara(m.objeto) : null), [m, quiereCara]);
  useMemo(() => { if (m && el.pelo) ponerPelo(m.objeto, el.pelo, el.colorPelo, el.colorGorra); }, [m, el.pelo, el.colorPelo, el.colorGorra]);
  if (cara) {
    const seg = f / fps;
    const actual = [...(el.caras ?? [])].filter((c) => c.en <= seg).sort((a, b) => a.en - b.en).pop()?.cara ?? el.cara ?? 'normal';
    const parpadeo = (f + i * 37) % 96 < 4;
    cara.material.map = texturaCara(actual, cara.piel, parpadeo);
  }
  const t = f / fps - (el.aparece ?? 0);
  const pos = posicion(el, Math.max(0, t), segundos);
  const anim = el.anim ?? (pos.seMueve ? 'caminar' : 'quieto');
  const mezclador = useMemo(() => {
    if (!m || m.animaciones.length === 0) return null;
    const mix = new THREE.AnimationMixer(m.objeto);
    const clip = buscarClip(m.animaciones, anim);
    if (clip) {
      const accion = mix.clipAction(clip);
      if (anim === 'caer' || anim === 'acostado') {
        accion.setLoop(THREE.LoopOnce, 1);
        accion.clampWhenFinished = true;
      }
      accion.play();
    }
    return { mix, dura: clip?.duration ?? 1 };
  }, [m, anim]);
  // Color del pelaje: cambia el material principal y aclara el secundario
  useMemo(() => {
    if (!m || !el.color) return;
    const c = new THREE.Color(el.color);
    m.objeto.traverse((o) => {
      const malla = o as THREE.Mesh;
      if (!malla.isMesh || o.userData.esContorno) return;
      for (const mat of Array.isArray(malla.material) ? malla.material : [malla.material]) {
        const mm = mat as THREE.MeshStandardMaterial;
        if (/^main$|^material$/i.test(mm.name)) mm.color.copy(c);
        else if (/light|\.001/i.test(mm.name)) mm.color.copy(c.clone().lerp(new THREE.Color('#ffffff'), 0.55));
      }
    });
  }, [m, el.color]);
  if (!m || t < 0) return null;
  // "acostado" se queda en la última pose de caer (echado); el resto corre normal
  mezclador?.mix.setTime(anim === 'acostado' ? mezclador.dura : Math.max(0, t));

  const entra = el.aparece !== undefined && el.aparece < 0 ? 1 : spring({ frame: t * fps, fps, config: { damping: 11, stiffness: 160 } });
  const alto = el.alto ?? altoDe(el.modelo);
  // Caer del cielo: baja con gravedad y rebota un poco
  const y = el.cae ? Math.max(0, 12 - 0.5 * 30 * t * t) + (t > 0.9 && t < 1.3 ? Math.sin(((t - 0.9) / 0.4) * Math.PI) * 0.6 : 0) : 0;
  const escala = (el.escala ?? 1) * (el.cae ? 1 : entra);
  return (
    <group position={[pos.x, y + (el.y ?? 0) + alturaEn(esc, pos.x, pos.z), pos.z]} rotation={[0, pos.giro, 0]} scale={escala}>
      <group scale={m.escala}>
        <primitive object={m.objeto} position={[m.base.x, m.base.y, m.base.z]} />
      </group>
      {/* sombra falsa: un círculo oscuro en el piso */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02 - y, 0]}>
        <circleGeometry args={[Math.min(3, Math.max(0.3, alto * 0.32)), 24]} />
        <meshBasicMaterial color="#000000" transparent opacity={acabado === 'caricatura' ? 0.12 : 0.22} depthWrite={false} />
      </mesh>
    </group>
  );
};

export const Mundo3D = ({
  escenario: escPedido = 'pueblo', acabado = 'lowpoly', personajes = [], objetos = [], camara = 'orbita', camino = false,
  titulo, cielo, suelo, personajes2d = [], duracionFrames, pantalla, presiona, foco: indiceFoco = 0,
}: Props) => {
  const idioma = useIdioma();
  const interior = INTERIORES.includes(escPedido as Interior) ? (escPedido as Interior) : null;
  const escenario = (interior ? 'vacio' : escPedido) as Escenario;
  const frameReal = useCurrentFrame();
  const { fps } = useVideoConfig();
  // Plastilina: se mueve a "saltitos" como stop motion (12 cuadros por segundo)
  const f = acabado === 'plastilina' ? Math.floor(frameReal / 2.5) * 2.5 : frameReal;
  const segundos = duracionFrames / fps;
  const amb = interior ? { cielo: ['#0d0e16', '#1b1d2b'] as [string, string], niebla: '#14151f', lejos: 200 } : AMBIENTES[escenario] ?? AMBIENTES.pueblo;
  const extras = interior ? { agua: null, espuma: false, calles: null, nubes: false, parcelas: false, sombrillas: false } : extrasDe(escenario);

  const todos = useMemo(() => [...(interior ? (decoradoInterior(interior) as Elemento3D[]) : decorado(escenario)), ...objetos.map((o, i) => ({ aparece: 0.2 + i * 0.25, ...o })), ...personajes.map((p, i) => ({ aparece: 0.1 + i * 0.3, ...p }))], [escenario, interior, objetos, personajes]);

  const enFoco = personajes[indiceFoco] ?? personajes[0];
  const pf = enFoco ? posicion(enFoco, Math.max(0, f / fps - (enFoco.aparece ?? 0.1 + indiceFoco * 0.3)), segundos) : null;
  const foco = pf ? new THREE.Vector3(pf.x, 0, pf.z) : new THREE.Vector3();
  // en el cuarto de elección, la toma "hombro" mira a la pantalla
  const mira2 = interior === 'sala' ? new THREE.Vector3(0, 3.2, -8.6) : undefined;
  const cam = estadoCamara(camara, Math.min(1, f / duracionFrames), foco, pf?.giro ?? 0, enFoco ? enFoco.alto ?? altoDe(enFoco.modelo) : 1.8, mira2);
  // En interiores la cámara no puede salirse del cuarto ni pasar el techo
  if (interior) {
    const lim = LIMITES_CUARTO[interior];
    cam.pos.set(Math.max(-lim.x, Math.min(lim.x, cam.pos.x)), Math.max(0.6, Math.min(lim.techo - 0.7, cam.pos.y)), Math.max(lim.zMin, Math.min(lim.zMax, cam.pos.z)));
  }
  // Pequeño temblor de mano en plastilina
  if (acabado === 'plastilina') cam.pos.add(new THREE.Vector3(Math.sin(f * 1.7) * 0.03, Math.cos(f * 1.3) * 0.03, 0));

  // Para poner globos de diálogo encima del personaje, calculo dónde cae en la pantalla
  const proyectar = (v: THREE.Vector3) => {
    const c = new THREE.PerspectiveCamera(FOV, ANCHO / ALTO, 0.1, 500);
    c.position.copy(cam.pos);
    c.lookAt(cam.mira);
    c.updateMatrixWorld();
    const p = v.clone().project(c);
    return { x: ((p.x + 1) / 2) * ANCHO, y: ((1 - p.y) / 2) * ALTO };
  };

  const fondoCielo = cielo ? cielo : `linear-gradient(180deg, ${amb.cielo[0]} 0%, ${amb.cielo[1]} 60%)`;
  const luzFuerte = acabado === 'juguete' ? 2.6 : acabado === 'plastilina' ? 1.8 : 2.2;

  return (
    <AbsoluteFill style={{ background: fondoCielo }}>
      {escenario === 'espacio' ? (
        <svg width={ANCHO} height={ALTO} style={{ position: 'absolute' }}>
          {Array.from({ length: 140 }, (_, i) => (
            <circle key={i} cx={azar(i) * ANCHO} cy={azar(i + 300) * 1200} r={1 + azar(i + 600) * 2.5} fill="#fff" opacity={0.4 + 0.6 * Math.abs(Math.sin(frameReal / 20 + i))} />
          ))}
        </svg>
      ) : null}
      <ThreeCanvas width={ANCHO} height={ALTO} camera={{ fov: FOV, near: 0.1, far: 500, position: [0, 5, 13] }} gl={{ alpha: true, antialias: true }}>
        <AcabadoCuarto.Provider value={acabado}>
        <CamaraAnimada estado={cam} />
        <fog attach="fog" args={[amb.niebla, 40 + (camara === 'dron' ? 25 : 0), amb.lejos + 60]} />
        <hemisphereLight args={[acabado === 'plastilina' ? '#fff1dc' : '#ffffff', interior ? '#d8cfc0' : '#8aa070', acabado === 'caricatura' ? 1.6 : 1.3]} />
        <directionalLight position={[6, 12, 8]} intensity={luzFuerte} color={acabado === 'plastilina' ? '#ffe4c4' : '#ffffff'} />
        <directionalLight position={[-8, 5, -4]} intensity={0.5} color="#bcd7ff" />
        {interior ? <InteriorEscena tipo={interior} f={f} fps={fps} pantalla={pantalla && { idioma, ...pantalla }} presiona={presiona} /> : <Terreno esc={escenario} suelo={suelo} />}
        {extras.agua ? <Agua f={f} {...extras.agua} /> : null}
        {extras.espuma ? <Espuma f={f} /> : null}
        {extras.calles ? <Calles tipo={extras.calles} /> : null}
        {extras.parcelas ? <Parcelas /> : null}
        {extras.nubes ? <Nubes f={f} /> : null}
        {extras.sombrillas ? (<><Sombrilla x={-3.5} z={-2.5} /><Sombrilla x={4.5} z={-3.2} color="#f59e0b" /></>) : null}
        {camino && !extras.calles ? (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
            <planeGeometry args={[80, 3.4]} />
            <meshStandardMaterial color="#3d4148" roughness={1} />
          </mesh>
        ) : null}
        {todos.map((el, i) => (
          <Pieza3D key={`${el.modelo}-${i}`} el={el} acabado={acabado} f={f} fps={fps} segundos={segundos} esc={escenario as Escenario} i={i} />
        ))}
        </AcabadoCuarto.Provider>
      </ThreeCanvas>

      {/* Globos de diálogo */}
      {personajes.map((p, i) => {
        if (!p.dice) return null;
        const t = f / fps - (p.aparece ?? 0.1 + i * 0.3) - 0.3;
        if (t < 0) return null;
        const pos = posicion(p, t + 0.3, segundos);
        const s = proyectar(new THREE.Vector3(pos.x, (p.alto ?? altoDe(p.modelo)) + 0.5, pos.z));
        const entra = spring({ frame: t * fps, fps, config: { damping: 12 } });
        return (
          <div key={i} style={{ position: 'absolute', left: Math.min(860, Math.max(220, s.x)), top: Math.max(260, s.y), transform: `translate(-50%, -100%) scale(${entra})`, transformOrigin: '50% 100%' }}>
            <div style={{ background: '#fff', color: '#111', fontFamily: SANS, fontWeight: 800, fontSize: 46, padding: '18px 28px', borderRadius: 30, border: '5px solid #111', maxWidth: 560, textAlign: 'center', lineHeight: 1.1, whiteSpace: p.dice.length <= 18 ? 'nowrap' : 'normal' }}>{p.dice}</div>
            <div style={{ width: 0, height: 0, margin: '-3px auto 0', borderLeft: '18px solid transparent', borderRight: '18px solid transparent', borderTop: '26px solid #111' }} />
          </div>
        );
      })}

      {/* Personajes 2D parados en el mundo 3D */}
      {personajes2d.map(({ x, y = 1400, ...resto }, i) => (
        <div key={`p2d-${i}`} style={{ position: 'absolute', left: x, top: y, transform: 'translate(-50%, -100%)' }}>
          <Figura trazo="cartoon" alto={460} {...(resto as never)} />
        </div>
      ))}

      {titulo ? (
        <div style={{ position: 'absolute', top: 150, left: 60, right: 60, textAlign: 'center', fontFamily: SANS, fontWeight: 900, fontSize: 84, lineHeight: 1, color: '#fff', WebkitTextStroke: '14px #111', paintOrder: 'stroke fill',
          transform: `scale(${spring({ frame: frameReal, fps, config: { damping: 12 } })})` }}>
          {titulo}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

