/* Interiores 3D: cuarto de elección (luces neón, piso de mármol, pantalla gigante y botones),
 * sala de una casa, salón de clases, tienda y lavandería (con caja para perritos).
 * Hechos con figuras simples + texturas dibujadas. Con acabado "caricatura" todo lleva contorno negro.
 */
import { createContext, useContext, useMemo } from 'react';
import * as THREE from 'three';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { SANS } from '../../fuentes';
import { tonosCaricatura, COLOR_CONTORNO, type Acabado } from './modelos';

export type Interior = 'sala' | 'casa' | 'escuela' | 'tienda' | 'lavanderia';
export const INTERIORES: Interior[] = ['sala', 'casa', 'escuela', 'tienda', 'lavanderia'];

/** Hasta dónde puede ir la cámara en cada cuarto (para que nunca se salga ni atraviese el techo). */
export const LIMITES_CUARTO: Record<Interior, { x: number; zMin: number; zMax: number; techo: number }> = {
  sala: { x: 7.8, zMin: -7.5, zMax: 11.5, techo: 6.5 },
  casa: { x: 7.8, zMin: -7.5, zMax: 11.5, techo: 5 },
  escuela: { x: 7.8, zMin: -7.5, zMax: 11.5, techo: 5 },
  tienda: { x: 7.8, zMin: -7.5, zMax: 11.5, techo: 5 },
  lavanderia: { x: 6.4, zMin: -5.6, zMax: 9, techo: 9.5 },
};

/** El acabado del Mundo3D llega aquí para que el cuarto también se dibuje en caricatura. */
export const AcabadoCuarto = createContext<Acabado>('lowpoly');

export interface Pantalla {
  titulo?: string; // por defecto "¿QUÉ PREFIERES...?" ("WOULD YOU RATHER...?" en inglés)
  idioma?: string;
  opcion1?: string;
  opcion2?: string;
  color?: 'verde' | 'rojo' | 'azul' | 'morado';
  elegida?: 1 | 2;
  elegidaEn?: number; // segundo en que se marca la elegida
  texto?: string; // en lugar de opciones: un texto grande (ej. "?")
}

const azar = (n: number) => { const x = Math.sin(n * 91.3 + 5.1) * 43758.5453; return x - Math.floor(x); };

const lienzo = (w: number, h: number, dibujo: (g: CanvasRenderingContext2D) => void, repetir?: [number, number]) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  dibujo(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repetir) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repetir); }
  return t;
};

// Piso de mármol oscuro con vetas
const marmol = () => lienzo(512, 512, (g) => {
  g.fillStyle = '#23233a';
  g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 40; k++) {
    g.strokeStyle = `rgba(${150 + azar(k) * 80},${120 + azar(k + 1) * 60},${200 + azar(k + 2) * 55},${0.15 + azar(k + 3) * 0.35})`;
    g.lineWidth = 1 + azar(k + 4) * 3;
    g.beginPath();
    let x = azar(k + 5) * 512, y = azar(k + 6) * 512;
    g.moveTo(x, y);
    for (let s = 0; s < 8; s++) { x += (azar(k * 9 + s) - 0.5) * 120; y += (azar(k * 7 + s) - 0.3) * 90; g.lineTo(x, y); }
    g.stroke();
  }
}, [4, 4]);

const madera = () => lienzo(256, 256, (g) => {
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? '#a0714a' : '#94673f';
    g.fillRect(0, i * 32, 256, 32);
    g.fillStyle = 'rgba(60,35,15,0.35)';
    g.fillRect(0, i * 32, 256, 2);
    g.fillRect(azar(i) * 256, i * 32, 2, 32);
  }
}, [6, 6]);

const COLORES = { verde: ['#22e05a', '#0f9f3a'], rojo: ['#e8262e', '#a5141a'], azul: ['#2f7cf6', '#1745a8'], morado: ['#a33cf2', '#6417a8'] } as const;

// Texto que se acomoda en varias líneas dentro de un ancho
const envolver = (g: CanvasRenderingContext2D, texto: string, ancho: number) => {
  const palabras = texto.toUpperCase().split(/\s+/);
  const lineas: string[] = [];
  let actual = '';
  for (const p of palabras) {
    const prueba = actual ? `${actual} ${p}` : p;
    if (g.measureText(prueba).width > ancho && actual) { lineas.push(actual); actual = p; } else actual = prueba;
  }
  if (actual) lineas.push(actual);
  return lineas;
};

const cachePantalla = new Map<string, THREE.CanvasTexture>();
export const texturaPantalla = (p: Pantalla, marcada: 0 | 1 | 2) => {
  const clave = JSON.stringify([p, marcada]);
  if (cachePantalla.has(clave)) return cachePantalla.get(clave)!;
  const [claro, oscuro] = COLORES[p.color ?? 'verde'];
  const t = lienzo(1024, 640, (g) => {
    g.fillStyle = claro;
    g.fillRect(0, 0, 1024, 640);
    g.fillStyle = '#ffffff';
    g.textBaseline = 'middle';
    if (p.texto) {
      g.fillStyle = '#0b0b10';
      g.fillRect(0, 0, 1024, 640);
      g.fillStyle = '#ffffff';
      g.font = `900 300px ${SANS}`;
      g.textAlign = 'center';
      g.fillText(p.texto, 512, 330);
      return;
    }
    g.font = `900 64px ${SANS}`;
    g.textAlign = 'left';
    g.fillText(p.titulo ?? (p.idioma === 'en' ? 'WOULD YOU RATHER...?' : '¿QUÉ PREFIERES...?'), 50, 70);
    const caja = (n: 1 | 2, texto: string, y: number) => {
      const elegida = marcada === n;
      const apagada = marcada && marcada !== n;
      g.fillStyle = elegida ? '#ffffff' : oscuro;
      g.globalAlpha = apagada ? 0.45 : 1;
      g.beginPath();
      g.roundRect(40, y, 944, 190, 26);
      g.fill();
      g.lineWidth = 8;
      g.strokeStyle = '#ffffff';
      g.stroke();
      g.fillStyle = elegida ? oscuro : '#ffffff';
      g.font = `900 92px ${SANS}`;
      g.textAlign = 'left';
      g.fillText(String(n), 80, y + 98);
      g.font = `900 62px ${SANS}`;
      g.textAlign = 'center';
      const lineas = envolver(g, texto, 760);
      lineas.slice(0, 2).forEach((l, i) => g.fillText(l, 560, y + 95 + (i - (Math.min(2, lineas.length) - 1) / 2) * 66));
      g.globalAlpha = 1;
    };
    caja(1, p.opcion1 ?? '', 130);
    g.fillStyle = '#ffffff';
    g.font = `900 56px ${SANS}`;
    g.textAlign = 'center';
    g.fillText(p.idioma === 'en' ? 'OR' : 'O', 512, 362);
    caja(2, p.opcion2 ?? '', 400);
  });
  cachePantalla.set(clave, t);
  return t;
};

// Líneas gruesas de contorno (en pixeles) para las figuras del cuarto en modo caricatura
const materialLinea = new Map<number, LineMaterial>();
const lineaDe = (px: number) => {
  if (!materialLinea.has(px)) materialLinea.set(px, new LineMaterial({ color: new THREE.Color(COLOR_CONTORNO).getHex(), linewidth: px, resolution: new THREE.Vector2(1080, 1920) }));
  return materialLinea.get(px)!;
};
export const Bordes = ({ geometria, px = 3, angulo = 30 }: { geometria: THREE.BufferGeometry; px?: number; angulo?: number }) => {
  const obj = useMemo(() => new LineSegments2(new LineSegmentsGeometry().fromEdgesGeometry(new THREE.EdgesGeometry(geometria, angulo)), lineaDe(px)), [geometria, px, angulo]);
  return <primitive object={obj} />;
};

/** Material que cambia según el acabado (caricatura = tonos planos). */
const Material = ({ color, mapa, emisivo, lado }: { color: string; mapa?: THREE.Texture | null; emisivo?: number; lado?: THREE.Side }) => {
  const acabado = useContext(AcabadoCuarto);
  if (acabado === 'caricatura' && !emisivo) return <meshToonMaterial color={color} map={mapa ?? null} gradientMap={tonosCaricatura()} side={lado ?? THREE.FrontSide} />;
  return <meshStandardMaterial color={color} map={mapa ?? null} emissive={emisivo ? color : '#000000'} emissiveIntensity={emisivo ?? 0} flatShading roughness={0.8} side={lado ?? THREE.FrontSide} />;
};

const Caja = ({ p, s, color, r = [0, 0, 0], emisivo, mapa, sinBorde }: { p: [number, number, number]; s: [number, number, number]; color: string; r?: [number, number, number]; emisivo?: number; mapa?: THREE.Texture; sinBorde?: boolean }) => {
  const acabado = useContext(AcabadoCuarto);
  const geo = useMemo(() => new THREE.BoxGeometry(...s), [s[0], s[1], s[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <mesh position={p} rotation={r} geometry={geo}>
      <Material color={color} mapa={mapa} emisivo={emisivo} />
      {acabado === 'caricatura' && !sinBorde ? <Bordes geometria={geo} /> : null}
    </mesh>
  );
};

/** Cilindro (tazones, botes, lámparas) con contorno en caricatura. */
const Cilindro = ({ p, r1, r2, h, color, lados = 28, rot = [0, 0, 0], abierto, emisivo, sinBorde }: { p: [number, number, number]; r1: number; r2: number; h: number; color: string; lados?: number; rot?: [number, number, number]; abierto?: boolean; emisivo?: number; sinBorde?: boolean }) => {
  const acabado = useContext(AcabadoCuarto);
  const geo = useMemo(() => new THREE.CylinderGeometry(r1, r2, h, lados, 1, !!abierto), [r1, r2, h, lados, abierto]);
  return (
    <mesh position={p} rotation={rot} geometry={geo}>
      <Material color={color} emisivo={emisivo} lado={abierto ? THREE.DoubleSide : undefined} />
      {acabado === 'caricatura' && !sinBorde ? <Bordes geometria={geo} angulo={40} /> : null}
    </mesh>
  );
};

// ---- Texturas de la lavandería ----
const pisoMotas = () => lienzo(512, 512, (g) => {
  g.fillStyle = '#eceef0';
  g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 900; k++) {
    g.fillStyle = `rgba(120,130,150,${0.12 + azar(k) * 0.25})`;
    g.beginPath();
    g.arc(azar(k + 1) * 512, azar(k + 2) * 512, 0.8 + azar(k + 3) * 2.2, 0, Math.PI * 2);
    g.fill();
  }
}, [6, 6]);

const tapeteHuellas = () => lienzo(512, 512, (g) => {
  g.fillStyle = '#9cc4ec';
  g.fillRect(0, 0, 512, 512);
  g.fillStyle = 'rgba(255,255,255,0.9)';
  for (let k = 0; k < 14; k++) {
    const x = azar(k * 3) * 512, y = azar(k * 3 + 1) * 512, a = azar(k * 3 + 2) * Math.PI;
    g.save(); g.translate(x, y); g.rotate(a);
    g.beginPath(); g.ellipse(0, 6, 11, 9, 0, 0, Math.PI * 2); g.fill();
    for (const [dx, dy] of [[-12, -9], [-4, -15], [5, -15], [13, -9]]) { g.beginPath(); g.ellipse(dx, dy, 4.2, 5.2, 0, 0, Math.PI * 2); g.fill(); }
    g.restore();
  }
}, [2, 2]);

const tablas = (claro: string, oscuro: string) => lienzo(256, 256, (g) => {
  g.fillStyle = claro;
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = oscuro;
  for (let i = 0; i < 4; i++) {
    g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, i * 64 + 1); g.lineTo(256, i * 64 + 1); g.stroke();
    g.lineWidth = 1;
    g.globalAlpha = 0.35;
    for (let k = 0; k < 3; k++) { const y = i * 64 + 12 + azar(i * 5 + k) * 44; g.beginPath(); g.moveTo(azar(i + k) * 120, y); g.bezierCurveTo(90, y + 4, 170, y - 4, 256, y + 2); g.stroke(); }
    g.globalAlpha = 1;
  }
}, [2, 1]);

/** Lavadora: caja blanca con puerta redonda de vidrio y tablero. */
const Lavadora = ({ x, z }: { x: number; z: number }) => (
  <group position={[x, 0, z]}>
    <Caja p={[0, 1.1, 0]} s={[2, 2.2, 1.8]} color="#f4f5f7" />
    <Caja p={[0, 2.05, 0.92]} s={[2, 0.3, 0.04]} color="#dde1e6" />
    <Cilindro p={[0.6, 2.05, 0.95]} r1={0.09} r2={0.09} h={0.06} rot={[Math.PI / 2, 0, 0]} color="#9aa3ad" lados={16} />
    <Cilindro p={[0, 1.05, 0.92]} r1={0.68} r2={0.68} h={0.08} rot={[Math.PI / 2, 0, 0]} color="#c9cfd6" lados={36} />
    <Cilindro p={[0, 1.05, 0.96]} r1={0.5} r2={0.5} h={0.06} rot={[Math.PI / 2, 0, 0]} color="#7fa9c9" lados={36} />
  </group>
);

/** Caja para perritos de tablas de madera, con tapete azul de huellitas y una "puerta" baja al frente. */
const CajaPerritos = ({ ancho = 4.2, fondo = 3.1, alto = 0.72 }: { ancho?: number; fondo?: number; alto?: number }) => {
  const madera = useMemo(() => tablas('#e2bd8a', '#a8794a'), []);
  const tapete = useMemo(() => tapeteHuellas(), []);
  const g = 0.14;
  return (
    <group>
      <Caja p={[0, 0.04, 0]} s={[ancho, 0.08, fondo]} color="#d9b47f" mapa={madera} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.085, 0]}>
        <planeGeometry args={[ancho - 2 * g, fondo - 2 * g]} />
        <Material color="#ffffff" mapa={tapete} />
      </mesh>
      <Caja p={[0, alto / 2, -fondo / 2]} s={[ancho, alto, g]} color="#e8c595" mapa={madera} />
      <Caja p={[-ancho / 2, alto / 2, 0]} s={[g, alto, fondo]} color="#e8c595" mapa={madera} />
      <Caja p={[ancho / 2, alto / 2, 0]} s={[g, alto, fondo]} color="#e8c595" mapa={madera} />
      {/* frente con entrada más baja en medio, para que la mamá salga */}
      <Caja p={[-(ancho + 1.3) / 4, alto / 2, fondo / 2]} s={[(ancho - 1.3) / 2, alto, g]} color="#e8c595" mapa={madera} />
      <Caja p={[(ancho + 1.3) / 4, alto / 2, fondo / 2]} s={[(ancho - 1.3) / 2, alto, g]} color="#e8c595" mapa={madera} />
      <Caja p={[0, alto * 0.22, fondo / 2]} s={[1.3, alto * 0.44, g]} color="#e8c595" mapa={madera} />
      {/* riel contra aplastamientos (el palo por dentro) */}
      <Caja p={[0, alto * 0.45, -fondo / 2 + 0.28]} s={[ancho - 0.4, 0.08, 0.08]} color="#c9965e" />
      <Caja p={[-ancho / 2 + 0.28, alto * 0.45, 0]} s={[0.08, 0.08, fondo - 0.4]} color="#c9965e" />
      <Caja p={[ancho / 2 - 0.28, alto * 0.45, 0]} s={[0.08, 0.08, fondo - 0.4]} color="#c9965e" />
    </group>
  );
};

const Paredes = ({ color, piso, alto = 6.5, ancho = 18, fondo = 9 }: { color: string; piso: THREE.Texture | string; alto?: number; ancho?: number; fondo?: number }) => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
      <planeGeometry args={[ancho, 30]} />
      {typeof piso === 'string' ? <Material color={piso} /> : <Material color="#ffffff" mapa={piso} />}
    </mesh>
    <Caja p={[0, alto / 2, -fondo]} s={[ancho, alto, 0.3]} color={color} />
    <Caja p={[-ancho / 2, alto / 2, 3]} s={[0.3, alto, 26]} color={color} />
    <Caja p={[ancho / 2, alto / 2, 3]} s={[0.3, alto, 26]} color={color} />
    <Caja p={[0, alto, 3]} s={[ancho, 0.3, 26]} color={color} />
  </group>
);

/** Botón de pedestal que se hunde y brilla cuando lo presionan. */
const Boton = ({ x, z, color, presion }: { x: number; z: number; color: string; presion: number }) => (
  <group position={[x, 0, z]}>
    <mesh position={[0, 0.55, 0]}><cylinderGeometry args={[0.55, 0.65, 1.1, 20]} /><meshStandardMaterial color="#2b2d3a" roughness={0.6} /></mesh>
    <mesh position={[0, 1.16 - presion * 0.1, 0]}><cylinderGeometry args={[0.42, 0.42, 0.16, 20]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.25 + presion * 1.2} /></mesh>
  </group>
);

export const InteriorEscena = ({ tipo, f, fps, pantalla, presiona }: { tipo: Interior; f: number; fps: number; pantalla?: Pantalla; presiona?: { boton: 1 | 2; en: number } }) => {
  const piso = useMemo(() => (tipo === 'sala' ? marmol() : tipo === 'casa' ? madera() : null), [tipo]);
  const t = f / fps;
  const marcada: 0 | 1 | 2 = pantalla?.elegida && t >= (pantalla.elegidaEn ?? 1.5) ? pantalla.elegida : 0;
  const texPantalla = useMemo(() => (pantalla ? texturaPantalla(pantalla, marcada) : null), [pantalla, marcada]);
  const presion = (n: 1 | 2) => (presiona && presiona.boton === n ? Math.max(0, Math.min(1, (t - presiona.en) * 6)) * (t - presiona.en < 1.2 ? 1 : 0.6) : 0);

  if (tipo === 'lavanderia') return <Lavanderia f={f} fps={fps} />;
  if (tipo === 'sala')
    return (
      <group>
        <Paredes color="#1b1d2b" piso={piso!} />
        {/* barras de luz neón en las esquinas y el techo */}
        {[-8.6, -6.2, 6.2, 8.6].map((x, i) => <Caja key={i} p={[x, 3.2, -8.7]} s={[0.12, 6.2, 0.12]} color="#e8f4ff" emisivo={2.5} />)}
        {[-8.7, 8.7].map((x, i) => <Caja key={`l${i}`} p={[x, 3.2, -2]} s={[0.12, 6.2, 0.12]} color="#e8f4ff" emisivo={2.5} />)}
        <Caja p={[0, 6.3, -4]} s={[0.15, 0.1, 10]} color="#e8f4ff" emisivo={2} />
        {/* pantalla */}
        <Caja p={[0, 3.3, -8.75]} s={[8.4, 5.1, 0.2]} color="#0b0b10" />
        {texPantalla ? (
          <mesh position={[0, 3.3, -8.6]}>
            <planeGeometry args={[8, 5]} />
            <meshBasicMaterial map={texPantalla} toneMapped={false} />
          </mesh>
        ) : null}
        <Boton x={-1.8} z={-0.6} color="#22e05a" presion={presion(1)} />
        <Boton x={1.8} z={-0.6} color="#e8262e" presion={presion(2)} />
        <pointLight position={[0, 4, 2]} intensity={22} color="#c9d4ff" distance={16} />
        <pointLight position={[0, 4, -6]} intensity={30} color={pantalla ? COLORES[pantalla.color ?? 'verde'][0] : '#6f7cff'} distance={14} />
      </group>
    );
  if (tipo === 'casa')
    return (
      <group>
        <Paredes color="#e9dcc6" piso={piso!} alto={5} />
        {/* ventana con cielo */}
        <Caja p={[-3.5, 2.8, -8.8]} s={[3.6, 2.4, 0.1]} color="#9fd6ff" emisivo={0.6} />
        <Caja p={[-3.5, 2.8, -8.7]} s={[0.12, 2.4, 0.12]} color="#ffffff" />
        <Caja p={[-3.5, 2.8, -8.7]} s={[3.6, 0.12, 0.12]} color="#ffffff" />
        {/* sillón */}
        <Caja p={[3.5, 0.45, -7.4]} s={[4.2, 0.9, 1.4]} color="#3b6ea8" />
        <Caja p={[3.5, 1.2, -8.0]} s={[4.2, 1.2, 0.4]} color="#335f92" />
        <Caja p={[1.5, 0.8, -7.4]} s={[0.4, 0.8, 1.4]} color="#335f92" />
        <Caja p={[5.5, 0.8, -7.4]} s={[0.4, 0.8, 1.4]} color="#335f92" />
        {/* tele y mueble */}
        <Caja p={[7.6, 0.5, -3]} s={[1, 1, 3.4]} color="#5b3c22" />
        <Caja p={[7.5, 1.9, -3]} s={[0.15, 1.6, 2.8]} color="#111111" />
        <Caja p={[7.42, 1.9, -3]} s={[0.02, 1.4, 2.6]} color="#4aa3ff" emisivo={0.8} />
        {/* tapete, lámpara y cuadro */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.5, 0.02, -3]}><circleGeometry args={[3, 24]} /><meshStandardMaterial color="#c2553a" roughness={1} /></mesh>
        <Caja p={[-7, 1.4, -7.6]} s={[0.12, 2.8, 0.12]} color="#333333" />
        <mesh position={[-7, 2.9, -7.6]}><coneGeometry args={[0.6, 0.7, 12, 1, true]} /><meshStandardMaterial color="#fff1c4" emissive="#fff1c4" emissiveIntensity={0.6} side={THREE.DoubleSide} /></mesh>
        <Caja p={[3.5, 3.4, -8.8]} s={[2.4, 1.4, 0.08]} color="#f3b23b" />
        <pointLight position={[0, 4.4, -3]} intensity={25} color="#fff1d6" distance={16} />
      </group>
    );
  if (tipo === 'escuela')
    return (
      <group>
        <Paredes color="#d9e6dc" piso="#b9a789" alto={5} />
        <Caja p={[0, 2.8, -8.8]} s={[9, 2.8, 0.1]} color="#2f5d3a" />
        <Caja p={[0, 1.35, -8.7]} s={[9.2, 0.12, 0.3]} color="#8b6a44" />
        {/* pupitres */}
        {[-3.2, 0, 3.2].flatMap((x) => [-1.5, -4.5].map((z) => (
          <group key={`${x}${z}`} position={[x, 0, z]}>
            <Caja p={[0, 0.9, 0]} s={[1.6, 0.1, 1]} color="#c99a5b" />
            {[[-0.7, -0.4], [0.7, -0.4], [-0.7, 0.4], [0.7, 0.4]].map(([a, b], k) => <Caja key={k} p={[a, 0.45, b]} s={[0.08, 0.9, 0.08]} color="#555555" />)}
          </group>
        )))}
        <Caja p={[-6, 0.6, -7]} s={[2.4, 1.2, 1.2]} color="#7a5634" />
        <pointLight position={[0, 4.4, -3]} intensity={25} color="#ffffff" distance={16} />
      </group>
    );
  // tienda
  return (
    <group>
      <Paredes color="#f1efe8" piso="#d8d4ca" alto={5} />
      {[-5.5, 0, 5.5].map((x) => (
        <group key={x} position={[x, 0, -7.6]}>
          <Caja p={[0, 1.6, 0]} s={[4, 3.2, 1]} color="#d0d4da" />
          {[0.6, 1.5, 2.4].map((y) => <Caja key={y} p={[0, y, 0.45]} s={[3.9, 0.08, 0.3]} color="#9aa3ad" />)}
        </group>
      ))}
      <Caja p={[6, 0.6, -1]} s={[1.2, 1.2, 4]} color="#2f7cf6" />
      <Caja p={[6, 1.45, -1.5]} s={[0.6, 0.5, 0.6]} color="#333333" />
      <pointLight position={[0, 3.6, 2]} intensity={18} color="#ffffff" distance={18} />
    </group>
  );
};

/** Cosas (modelos) acomodadas en cada interior. */
export const decoradoInterior = (tipo: Interior) => {
  if (tipo === 'tienda') {
    const comida = ['apple', 'banana', 'burger', 'cake', 'carrot', 'cheese', 'cupcake', 'donut', 'fries', 'pizza', 'taco', 'watermelon', 'ice_cream', 'hot_dog', 'cookie'];
    const out = [];
    let k = 0;
    for (const x of [-5.5, 0, 5.5]) for (const y of [0.64, 1.54, 2.44]) for (const dx of [-1.3, 0, 1.3]) out.push({ modelo: comida[k++ % comida.length], x: x + dx, z: -7.3, y, escala: 1.8, aparece: -1 });
    return out;
  }
  if (tipo === 'casa') return [{ modelo: 'cat', x: 2.6, z: -7.2, y: 0.9, mira: 20, aparece: -1 }, { modelo: 'bush', x: -6.8, z: -5, escala: 0.6, aparece: -1 }];
  if (tipo === 'escuela') return [{ modelo: 'apple', x: -6, z: -7, y: 1.2, aparece: -1 }];
  return [];
};


/** Lavandería con la caja de los perritos al centro (0, 0, 0). La mamá y los perritos se ponen como personajes. */
const Lavanderia = ({ f, fps }: { f: number; fps: number }) => {
  const piso = useMemo(() => pisoMotas(), []);
  const balanceo = Math.sin((f / fps) * 1.3) * 0.04; // la lámpara colgada se mece tantito
  return (
    <group>
      <Paredes color="#d6e6f2" piso={piso} alto={10} ancho={14} fondo={6.2} />
      {/* zoclo azul */}
      <Caja p={[0, 0.15, -6.0]} s={[14, 0.3, 0.1]} color="#3c5fa8" />
      <Lavadora x={-4.6} z={-5.0} />
      <Lavadora x={-2.5} z={-5.0} />
      {/* repisa con detergentes */}
      <Caja p={[-3.6, 3.6, -5.8]} s={[4.4, 0.1, 0.6]} color="#f4f5f7" />
      {[['#4f8fe0', -5.2, 0.7], ['#f2a33a', -4.5, 0.5], ['#5ac18e', -3.9, 0.6], ['#e85d75', -3.1, 0.45], ['#a77be0', -2.4, 0.55]].map(([c, x, h], i) => (
        <Cilindro key={i} p={[x as number, 3.65 + (h as number) / 2, -5.75]} r1={0.2} r2={0.22} h={h as number} color={c as string} lados={16} />
      ))}
      {/* ventana */}
      <Caja p={[3.6, 4.2, -6.05]} s={[2.8, 2.2, 0.05]} color="#bfe3ff" sinBorde />
      <Caja p={[3.6, 4.2, -6.0]} s={[3.0, 0.14, 0.12]} color="#ffffff" />
      <Caja p={[3.6, 4.2, -6.0]} s={[0.14, 2.4, 0.12]} color="#ffffff" />
      <Caja p={[3.6, 3.0, -5.95]} s={[3.2, 0.14, 0.3]} color="#ffffff" />
      {/* lámpara de calor colgada sobre la caja */}
      <group position={[2.6, 0, -2.6]} rotation={[0, 0, balanceo]}>
        <Cilindro p={[0, 7.4, 0]} r1={0.02} r2={0.02} h={5.2} color="#333333" lados={6} sinBorde />
        <Cilindro p={[0, 4.6, 0]} r1={0.12} r2={0.75} h={0.6} color="#7cc47a" abierto />
        <mesh position={[0, 4.42, 0]}><sphereGeometry args={[0.22, 16, 12]} /><meshBasicMaterial color="#fff3c4" /></mesh>
      </group>
      <CajaPerritos />
      {/* tazones de comida y agua sobre un tapete rojo, afuera de la caja */}
      <Caja p={[3.9, 0.02, 2.4]} s={[2.4, 0.04, 1.3]} r={[0, 0.35, 0]} color="#d8333b" />
      <group position={[3.4, 0, 2.55]}>
        <Cilindro p={[0, 0.14, 0]} r1={0.42} r2={0.32} h={0.26} color="#f2f2f2" />
        <Cilindro p={[0, 0.25, 0]} r1={0.36} r2={0.36} h={0.03} color="#8a5a35" sinBorde />
      </group>
      <group position={[4.5, 0, 2.2]}>
        <Cilindro p={[0, 0.14, 0]} r1={0.42} r2={0.32} h={0.26} color="#f2f2f2" />
        <Cilindro p={[0, 0.25, 0]} r1={0.36} r2={0.36} h={0.03} color="#9fd2f5" sinBorde />
      </group>
      <pointLight position={[2.6, 4.3, -2.6]} intensity={6} color="#ffe2a8" distance={7} />
    </group>
  );
};
