/* Escenarios 3D completos: cada lugar trae su terreno (montañas, dunas, colinas), agua con olas,
 * calles con tráfico, nubes y su escenografía acomodada. Todo sale igual siempre (sin azar real).
 *
 * El centro (x de -6 a 6, z de -5 a 6) queda plano y libre para los personajes.
 */
import { useMemo } from 'react';
import * as THREE from 'three';
import type { Elemento3D } from './Mundo3D';

export type Escenario =
  | 'pueblo' | 'ciudad' | 'bosque' | 'desierto' | 'granja' | 'nieve' | 'espacio' | 'vacio'
  | 'playa' | 'montana' | 'isla' | 'lago';

export const AMBIENTES: Record<Escenario, { cielo: [string, string]; niebla: string; lejos: number }> = {
  pueblo: { cielo: ['#7ec8f5', '#d9f1ff'], niebla: '#d9f1ff', lejos: 70 },
  ciudad: { cielo: ['#7fb0e0', '#e8eef5'], niebla: '#dfe7f1', lejos: 85 },
  bosque: { cielo: ['#9ad1c4', '#e6f4e2'], niebla: '#cfe6d0', lejos: 55 },
  desierto: { cielo: ['#f7b267', '#fde6c4'], niebla: '#fbe0b4', lejos: 90 },
  granja: { cielo: ['#86c5f0', '#fff3d1'], niebla: '#f3f0d9', lejos: 80 },
  nieve: { cielo: ['#a9c6e8', '#f4f8ff'], niebla: '#eef3fa', lejos: 70 },
  espacio: { cielo: ['#05030f', '#1d1145'], niebla: '#1d1145', lejos: 120 },
  vacio: { cielo: ['#ffd6e7', '#fff4d6'], niebla: '#fff4d6', lejos: 80 },
  playa: { cielo: ['#4fb3f2', '#dff3ff'], niebla: '#d6eefa', lejos: 130 },
  montana: { cielo: ['#6aa9e0', '#e6f1fb'], niebla: '#dfeaf5', lejos: 140 },
  isla: { cielo: ['#45aef0', '#e2f5ff'], niebla: '#d6eefa', lejos: 140 },
  lago: { cielo: ['#7cc0ee', '#eaf6ff'], niebla: '#e1eef7', lejos: 110 },
};

const azar = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
// Ruido suave (suma de senos) para terrenos
const ruido = (x: number, z: number) => Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.09 - 0.7) + 0.5 * Math.sin(x * 0.23 + z * 0.19 + 2.1) + 0.25 * Math.sin(x * 0.51 - z * 0.47);
const monte = (x: number, z: number, cx: number, cz: number, alto: number, ancho: number) => alto * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (2 * ancho * ancho));
// 0 en el centro (zona libre) y sube a 1 hacia afuera
const lejosDelCentro = (x: number, z: number) => Math.min(1, Math.max(0, (Math.max(Math.abs(x) - 7, -z - 6, z - 7, 0)) / 8));

/** Altura del piso en (x, z). Los objetos y personajes se paran ahí. */
export const alturaEn = (esc: Escenario, x: number, z: number): number => {
  const k = lejosDelCentro(x, z);
  switch (esc) {
    case 'montana': {
      const montes = monte(x, z, -22, -42, 26, 13) + monte(x, z, 12, -50, 34, 15) + monte(x, z, 36, -36, 20, 11) + monte(x, z, -42, -28, 18, 10) + monte(x, z, 0, -70, 30, 18);
      const lago = x < -4 && x > -15 && z < -4 && z > -13 ? -1.2 * Math.sin(((x + 15) / 11) * Math.PI) * Math.sin(((z + 13) / 9) * Math.PI) : 0;
      return k * (montes + ruido(x, z) * 1.6 + 1.2) + lago;
    }
    case 'playa': {
      if (z < -6) return -(-6 - z) * 0.12 + (x > 16 ? monte(x, z, 26, -6, 5, 6) : 0);
      return k * (x > 14 ? monte(x, z, 24, 0, 6, 6) + ruido(x, z) * 0.6 : ruido(x, z) * 0.3);
    }
    case 'isla': {
      const r = Math.hypot(x, z + 2);
      return r < 15 ? 0.15 * (1 - r / 15) + k * monte(x, z, -6, -10, 4, 4) : -(r - 15) * 0.18;
    }
    case 'lago': {
      const enLago = x > -14 && x < 14 && z < -7 && z > -30;
      return enLago ? -1.5 : k * (monte(x, z, -30, -40, 12, 12) + monte(x, z, 28, -42, 15, 12) + ruido(x, z) * 1.2);
    }
    case 'desierto':
      return k * (1.6 * Math.sin(x * 0.12 + z * 0.05) * Math.sin(z * 0.08) + 1.4 + monte(x, z, 20, -45, 8, 10));
    case 'nieve':
    case 'bosque':
      return k * (ruido(x, z) * 1.8 + 1.2 + monte(x, z, -25, -45, 14, 14) + monte(x, z, 25, -50, 12, 12));
    case 'pueblo':
    case 'granja':
      return k * (ruido(x, z) * 0.9 + 0.6 + monte(x, z, -30, -50, 10, 15));
    case 'espacio': {
      const crater = (cx: number, cz: number, r: number) => { const d = Math.hypot(x - cx, z - cz); return d < r ? -1.5 * Math.cos((d / r) * Math.PI / 2) : d < r * 1.3 ? 0.6 * Math.sin(((d - r) / (r * 0.3)) * Math.PI) : 0; };
      return k * (crater(-12, -18, 5) + crater(14, -26, 7) + crater(-4, -40, 9) + ruido(x, z) * 0.8);
    }
    default:
      return 0;
  }
};

// Colores del terreno según altura
const colorTerreno = (esc: Escenario, h: number, x: number, z: number): string => {
  const v = azar(Math.floor(x * 3) * 31 + Math.floor(z * 3));
  switch (esc) {
    case 'montana': return h > 17 ? '#f4f7fb' : h > 9 ? (v > 0.5 ? '#8a8f98' : '#7a7f88') : h < -0.3 ? '#6d8f5a' : v > 0.5 ? '#6fae4f' : '#64a046';
    case 'playa': return h < -0.25 ? '#d9c08a' : h > 1.2 ? '#7d9c5a' : v > 0.5 ? '#f2dca4' : '#ecd497';
    case 'isla': return h < 0.05 ? '#eed9a0' : '#79b955';
    case 'lago': return h < -0.8 ? '#5b7a4a' : h > 6 ? '#8a8f98' : v > 0.5 ? '#78b858' : '#6cab4e';
    case 'desierto': return v > 0.5 ? '#e8c27a' : '#e0b86c';
    case 'nieve': return h > 3 ? '#ffffff' : v > 0.5 ? '#e6eef7' : '#d5e1ee';
    case 'bosque': return v > 0.5 ? '#4f8f45' : '#467f3d';
    case 'granja': return v > 0.5 ? '#94c95b' : '#88bd50';
    case 'ciudad': return '#8e969f';
    case 'espacio': return v > 0.5 ? '#6d6a85' : '#625f7a';
    case 'vacio': return '#ffffff';
    default: return v > 0.5 ? '#7cc46a' : '#72b961';
  }
};

/** Piso con relieve y colores por altura (caras planas, estilo low poly). */
export const Terreno = ({ esc, suelo }: { esc: Escenario; suelo?: string }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(220, 220, 110, 110);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const colores: number[] = [];
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = alturaEn(esc, x, z);
      pos.setY(i, h);
      c.set(suelo ?? colorTerreno(esc, h, x, z));
      colores.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colores, 3));
    const plana = g.toNonIndexed();
    plana.computeVertexNormals();
    return plana;
  }, [esc, suelo]);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial vertexColors flatShading roughness={1} />
    </mesh>
  );
};

/** Agua con olas que se mueven (se recalcula cada cuadro, sale igual siempre). */
export const Agua = ({ f, nivel = -0.3, centro = [0, -60] as [number, number], tam = [220, 120] as [number, number], color = '#2f9fd8', cerca = '#5fd3e6' }: { f: number; nivel?: number; centro?: [number, number]; tam?: [number, number]; color?: string; cerca?: string }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(tam[0], tam[1], 70, 40);
    g.rotateX(-Math.PI / 2);
    return g;
  }, [tam]);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const t = f / 30;
  const colores: number[] = [];
  const cA = new THREE.Color(cerca);
  const cB = new THREE.Color(color);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, Math.sin(x * 0.35 + t * 1.6) * 0.12 + Math.sin(z * 0.5 + t * 1.1 + x * 0.1) * 0.15);
    const lejos = Math.min(1, Math.max(0, (tam[1] / 2 - z) / tam[1]));
    c.copy(cA).lerp(cB, lejos);
    colores.push(c.r, c.g, c.b);
  }
  pos.needsUpdate = true;
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colores, 3));
  geo.computeVertexNormals();
  return (
    <mesh geometry={geo} position={[centro[0], nivel, centro[1]]}>
      <meshStandardMaterial vertexColors flatShading roughness={0.25} metalness={0.1} transparent opacity={0.92} />
    </mesh>
  );
};

/** Espuma de la orilla que va y viene. */
export const Espuma = ({ f, z = -8.5 }: { f: number; z?: number }) => {
  const ida = Math.sin(f / 30) * 0.5;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.22, z + ida]}>
      <planeGeometry args={[220, 0.7]} />
      <meshBasicMaterial color="#ffffff" transparent opacity={0.75} />
    </mesh>
  );
};

/** Nubes bajitas de caras planas que cruzan el cielo despacio. */
export const Nubes = ({ f, cantidad = 7 }: { f: number; cantidad?: number }) => (
  <group>
    {Array.from({ length: cantidad }, (_, i) => {
      const x = ((azar(i) * 220 + f * (0.04 + azar(i + 3) * 0.05)) % 220) - 110;
      const y = 30 + azar(i + 5) * 14;
      const z = -70 - azar(i + 7) * 60;
      const s = 3.5 + azar(i + 9) * 3;
      return (
        <group key={i} position={[x, y, z]} scale={s}>
          {[[0, 0, 0, 1.2], [1.3, -0.2, 0.2, 0.9], [-1.2, -0.25, -0.1, 0.85], [0.5, 0.5, -0.2, 0.8]].map(([a, b, c, r], k) => (
            <mesh key={k} position={[a, b, c]}>
              <icosahedronGeometry args={[r, 0]} />
              <meshStandardMaterial color="#ffffff" flatShading roughness={1} />
            </mesh>
          ))}
        </group>
      );
    })}
  </group>
);

/** Calles de ciudad: avenida, cruces, banquetas, rayas, plaza y postes de luz. */
export const Calles = ({ tipo = 'ciudad' }: { tipo?: 'ciudad' | 'pueblo' }) => {
  if (tipo === 'pueblo')
    return (
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -6.5]}>
        <planeGeometry args={[200, 3.6]} />
        <meshStandardMaterial color="#b08a5a" roughness={1} />
      </mesh>
    );
  const rayas = Array.from({ length: 40 }, (_, i) => -100 + i * 5);
  return (
    <group>
      {/* plaza */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 1]}>
        <planeGeometry args={[18, 10]} />
        <meshStandardMaterial color="#c9c2b6" roughness={1} />
      </mesh>
      {/* avenida y cruces */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, -7]}><planeGeometry args={[220, 4.4]} /><meshStandardMaterial color="#3d4148" roughness={1} /></mesh>
      {[-12, 12].map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.035, -40]}><planeGeometry args={[4.4, 120]} /><meshStandardMaterial color="#3d4148" roughness={1} /></mesh>
      ))}
      {rayas.map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.06, -7]}><planeGeometry args={[2, 0.18]} /><meshBasicMaterial color="#f5f5f5" /></mesh>
      ))}
      {/* banquetas */}
      {[-4.4, -9.6].map((z) => (
        <mesh key={z} position={[0, 0.1, z]}><boxGeometry args={[220, 0.2, 1]} /><meshStandardMaterial color="#d6d3cc" roughness={1} /></mesh>
      ))}
      {/* paso de cebra */}
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-1.5 + i * 0.6, 0.06, -7]}><planeGeometry args={[0.35, 3.8]} /><meshBasicMaterial color="#ffffff" /></mesh>
      ))}
      {/* postes de luz */}
      {[-9, -3, 3, 9].map((x) => (
        <group key={x} position={[x, 0, -4.2]}>
          <mesh position={[0, 1.6, 0]}><cylinderGeometry args={[0.06, 0.08, 3.2, 6]} /><meshStandardMaterial color="#2e3238" /></mesh>
          <mesh position={[0.35, 3.15, 0]}><boxGeometry args={[0.8, 0.12, 0.25]} /><meshStandardMaterial color="#2e3238" /></mesh>
          <mesh position={[0.65, 3.05, 0]}><sphereGeometry args={[0.13, 8, 6]} /><meshStandardMaterial color="#fff6c8" emissive="#ffe9a0" emissiveIntensity={0.6} /></mesh>
        </group>
      ))}
    </group>
  );
};

/** Sombrilla de playa hecha con figuras simples. */
export const Sombrilla = ({ x, z, color = '#ef4444' }: { x: number; z: number; color?: string }) => (
  <group position={[x, alturaEn('playa', x, z), z]} rotation={[0.08, 0, 0.12]}>
    <mesh position={[0, 1.1, 0]}><cylinderGeometry args={[0.04, 0.04, 2.2, 6]} /><meshStandardMaterial color="#f5f5f5" /></mesh>
    <mesh position={[0, 2.15, 0]}><coneGeometry args={[1.4, 0.6, 8, 1, true]} /><meshStandardMaterial color={color} flatShading side={THREE.DoubleSide} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0.4]} position={[0.9, 0.03, 0.6]}><planeGeometry args={[0.9, 1.8]} /><meshStandardMaterial color="#38bdf8" /></mesh>
  </group>
);

/** Parcelas de cultivo de granja. */
export const Parcelas = () => (
  <group>
    {Array.from({ length: 10 }, (_, i) => (
      <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[(i - 4.5) * 3.2, alturaEn('granja', (i - 4.5) * 3.2, -18) + 0.05, -18]}>
        <planeGeometry args={[2.8, 16]} />
        <meshStandardMaterial color={i % 3 === 0 ? '#8a5a32' : i % 3 === 1 ? '#c9b24a' : '#5e9e3a'} roughness={1} />
      </mesh>
    ))}
  </group>
);

// ── Escenografía de cada lugar ───────────────────────────────────────────────
const fila = (modelos: string[], x0: number, x1: number, z: number, extra: Partial<Elemento3D> = {}, semilla = 0): Elemento3D[] =>
  modelos.map((modelo, i) => ({ modelo, x: x0 + ((x1 - x0) * (i + 0.5)) / modelos.length + (azar(i + semilla) - 0.5) * 1.2, z: z + (azar(i + semilla + 40) - 0.5) * 1.5, mira: (azar(i + semilla + 9) - 0.5) * 40, aparece: -1, ...extra }));

const regados = (modelos: string[], n: number, zona: { x: [number, number]; z: [number, number] }, semilla: number, evitarCentro = true): Elemento3D[] => {
  const out: Elemento3D[] = [];
  for (let i = 0; out.length < n && i < n * 6; i++) {
    const x = zona.x[0] + azar(i * 3 + semilla) * (zona.x[1] - zona.x[0]);
    const z = zona.z[0] + azar(i * 3 + semilla + 1) * (zona.z[1] - zona.z[0]);
    if (evitarCentro && Math.abs(x) < 7 && z > -6) continue;
    out.push({ modelo: modelos[i % modelos.length], x, z, mira: azar(i + semilla) * 360, escala: 0.8 + azar(i + semilla + 2) * 0.5, aparece: -1 });
  }
  return out;
};

const carros = ['taxi', 'sedan', 'police_car', 'van', 'suv', 'delivery_van', 'hatchback_sports', 'sedan_sports'];

export const decorado = (esc: Escenario): Elemento3D[] => {
  switch (esc) {
    case 'ciudad':
      return [
        ...fila(['building_a', 'building_e', 'building_b', 'building_f', 'building_c', 'building_g', 'building_d', 'building_h'], -26, 26, -14, {}, 1),
        ...fila(['skyscraper_a', 'building_e', 'skyscraper_b', 'skyscraper_c', 'building_f', 'skyscraper_a', 'skyscraper_b'], -30, 30, -24, {}, 2),
        ...fila(['skyscraper_c', 'skyscraper_a', 'skyscraper_b', 'skyscraper_c', 'skyscraper_a', 'skyscraper_b'], -40, 40, -38, { escala: 1.3 }, 3),
        ...fila(['building_b', 'building_d', 'building_h'], 15, 30, 2, { mira: -90 }, 4),
        ...fila(['building_c', 'building_a', 'building_g'], -30, -15, 2, { mira: 90 }, 5),
        ...fila(['tree_oak', 'tree_oak', 'tree_oak', 'tree_oak'], -10, 10, -3.6, { escala: 0.55 }, 6),
        ...carros.map((modelo, i) => ({ modelo, z: i % 2 ? -8 : -6, mira: i % 2 ? -90 : 90, bucle: { desde: i % 2 ? 45 : -45, hasta: i % 2 ? -45 : 45, vel: 5 + azar(i) * 4, fase: azar(i + 7) }, aparece: -1 } as Elemento3D)),
      ];
    case 'playa':
      return [
        ...fila(['tree_palm', 'tree_palm', 'tree_palm'], -14, -6, -3, { escala: 1.1 }, 1),
        ...fila(['tree_palm', 'tree_palm'], 7, 13, -2, { escala: 1.2 }, 2),
        ...regados(['rock_tall', 'rock_small', 'rock_tall'], 6, { x: [16, 30], z: [-10, 4] }, 3, false),
        { modelo: 'crab', x: 3.5, z: 2.5, mira: -30, aparece: -1 },
        { modelo: 'cargo_ship', x: -20, z: -70, mira: 90, bucle: { desde: -70, hasta: 70, vel: 0.8, fase: 0.3 }, aparece: -1 },
        { modelo: 'speeder_a', x: 10, z: -24, mira: -90, bucle: { desde: 40, hasta: -40, vel: 6, fase: 0.5 }, aparece: -1 },
      ];
    case 'isla':
      return [
        ...fila(['tree_palm', 'tree_palm', 'tree_palm', 'tree_palm'], -11, 11, -8, { escala: 1.2 }, 1),
        ...regados(['bush', 'rock_small', 'bush_large'], 6, { x: [-12, 12], z: [-14, 4] }, 2),
        { modelo: 'chest', x: 3, z: 1.5, mira: -20, aparece: -1 },
        { modelo: 'cargo_ship', x: 30, z: -60, mira: -90, bucle: { desde: 70, hasta: -70, vel: 0.7, fase: 0.6 }, aparece: -1 },
      ];
    case 'montana':
      return [
        ...regados(['tree_pine', 'tree_pine_tall', 'tree_pine', 'rock_tall'], 26, { x: [-40, 40], z: [-40, -6] }, 1),
        ...regados(['tree_pine', 'tree_pine_tall', 'rock_small'], 10, { x: [-30, 30], z: [-8, 8] }, 2),
        { modelo: 'tent', x: 6, z: -3, mira: -30, aparece: -1 },
        { modelo: 'campfire', x: 4, z: -1, aparece: -1 },
        { modelo: 'log', x: 3, z: 0.4, mira: 20, aparece: -1 },
      ];
    case 'lago':
      return [
        ...regados(['tree_pine', 'tree_oak', 'tree_pine_tall', 'bush'], 22, { x: [-40, 40], z: [-45, 6] }, 4).filter((e) => !((e.x ?? 0) > -15 && (e.x ?? 0) < 15 && (e.z ?? 0) < -6 && (e.z ?? 0) > -31)),
        { modelo: 'cargo_ship', x: 0, z: -20, mira: 90, escala: 0.35, bucle: { desde: -11, hasta: 11, vel: 0.6, fase: 0.2 }, aparece: -1 },
        { modelo: 'fence', x: -5, z: -5, aparece: -1 },
        { modelo: 'fence', x: 5, z: -5, aparece: -1 },
      ];
    case 'pueblo':
      return [
        ...fila(['building_a', 'tree_oak', 'building_b', 'building_c', 'tree_fat', 'building_d', 'building_a'], -26, 26, -12, {}, 1),
        ...fila(['building_b', 'tree_oak', 'building_d', 'tree_fat', 'building_c', 'tree_oak'], -34, 34, -22, {}, 2),
        ...fila(['fence', 'fence', 'fence', 'fence', 'fence', 'fence'], -18, 18, -9, { mira: 0 }, 3),
        ...regados(['tree_oak', 'tree_fat', 'bush_large', 'flower_red'], 10, { x: [-30, 30], z: [-35, 6] }, 4),
        { modelo: 'sedan', z: -6.5, mira: 90, bucle: { desde: -40, hasta: 40, vel: 4, fase: 0.2 }, aparece: -1 },
      ];
    case 'granja':
      return [
        ...fila(['fence', 'fence', 'fence', 'fence', 'fence', 'fence', 'fence', 'fence'], -20, 20, -8, {}, 1),
        { modelo: 'hangar', x: -18, z: -14, mira: 30, aparece: -1 },
        { modelo: 'tractor', z: -16, mira: 90, bucle: { desde: -16, hasta: 16, vel: 2.5, fase: 0.4 }, aparece: -1 },
        ...regados(['tree_oak', 'tree_fat', 'pumpkin', 'barrels'], 12, { x: [-35, 35], z: [-40, 6] }, 2),
      ];
    case 'bosque':
      return regados(['tree_pine', 'tree_pine_tall', 'tree_oak', 'tree_dark', 'bush', 'rock_tall', 'mushroom_red', 'stump', 'log', 'bush_large'], 40, { x: [-35, 35], z: [-40, 8] }, 1);
    case 'desierto':
      return [
        ...regados(['cactus', 'rock_tall', 'rock_tall', 'cactus', 'rock_small'], 18, { x: [-40, 40], z: [-45, 6] }, 1),
        { modelo: 'obelisk', x: -14, z: -26, aparece: -1 },
        { modelo: 'column_broken', x: 10, z: -14, aparece: -1 },
        { modelo: 'column', x: 13, z: -16, aparece: -1 },
      ];
    case 'nieve':
      return regados(['tree_pine', 'tree_pine_tall', 'rock_tall', 'rock_small', 'tree_pine'], 26, { x: [-35, 35], z: [-40, 6] }, 1);
    case 'espacio':
      return [
        ...regados(['meteor', 'crystal', 'rock_tall', 'crystal_rock', 'rock_tall'], 14, { x: [-35, 35], z: [-45, 6] }, 1),
        { modelo: 'satellite_dish', x: -10, z: -12, mira: 30, aparece: -1 },
        { modelo: 'hangar', x: 14, z: -18, mira: -30, aparece: -1 },
        { modelo: 'rover', x: 8, z: -6, mira: -60, aparece: -1 },
        { modelo: 'rocket', x: -18, z: -28, aparece: -1 },
      ];
    default:
      return [];
  }
};

/** Qué extras trae cada lugar. */
export const extrasDe = (esc: Escenario) => ({
  agua: esc === 'playa' ? { nivel: -0.3, centro: [0, -68] as [number, number], tam: [240, 120] as [number, number] }
    : esc === 'isla' ? { nivel: -0.25, centro: [0, -2] as [number, number], tam: [260, 260] as [number, number] }
    : esc === 'lago' ? { nivel: -0.5, centro: [0, -18.5] as [number, number], tam: [28, 23] as [number, number] }
    : esc === 'montana' ? { nivel: -0.45, centro: [-9.5, -8.5] as [number, number], tam: [11, 9] as [number, number] }
    : null,
  espuma: esc === 'playa',
  calles: esc === 'ciudad' ? ('ciudad' as const) : esc === 'pueblo' ? ('pueblo' as const) : null,
  nubes: esc !== 'espacio' && esc !== 'vacio',
  parcelas: esc === 'granja',
  sombrillas: esc === 'playa',
});
