/* Modelos 3D gratis (CC0: Kenney y Quaternius), copiados por herramientas/copiar-modelos.js
 * a remotion-app/public/modelos/lowpoly/<nombre>.glb.
 *
 * ALTOS: qué tan alto (en metros del mundo) se dibuja cada modelo. Así todos quedan a escala
 * aunque vengan de autores distintos. Si un modelo no está aquí, mide 1.5.
 */
import { useState, useEffect } from 'react';
import { delayRender, continueRender, staticFile } from 'remotion';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as clonarConHuesos } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const porPrefijo: [RegExp, number][] = [
  [/^(blocky_|mini_)/, 1.8],
  [/^(adventurer|astronaut|soldier|worker|pirate|rogue|hooded_adventurer|zombie|skeleton|goblin|demon|imp|monarch)/, 1.8],
  [/^(orc_brute|ninja_brute|yeti|mushroom_king)/, 2.4],
  [/^skyscraper_/, 14],
  [/^building_/, 6],
  [/^tree_pine_tall/, 7],
  [/^tree_/, 4.5],
  [/^(sedan|suv|taxi|police_car|hatchback|race_car)/, 1.5],
  [/^(van|delivery_van|ambulance|delivery_flat)/, 2.3],
  [/^(truck|firetruck|garbage_truck|digger|tractor|tank)/, 3],
  [/^kart_/, 0.9],
  [/^(speeder_|racer_ship)/, 1.2],
  [/^blaster_/, 0.4],
  [/^slime_/, 0.8],
  [/^blob_/, 1.2],
];
const exactos: Record<string, number> = {
  cat: 0.5, pug: 0.5, shiba: 0.6, husky: 0.7, fox: 0.6, wolf: 0.9, wolf_cartoon: 0.9, deer: 1.4, stag: 1.7, frog: 0.3, crab: 0.3, fish: 0.4,
  bat: 0.5, bee: 0.4, armored_bee: 0.6, dino: 2.5, trex: 4.5, raptor: 1.6, triceratops: 2.5, dragon: 4, dragon_whelp: 1.5, wyvern: 3,
  ghost: 1.6, ghost_skull: 1, mech: 3.5, mech_heavy: 4, robot_large: 3, robot_walker: 2.5, robot_gunner: 2, robot_flyer: 1, robot_flyer_gun: 1,
  alien_big: 2.6, skull_hopper: 0.8, jelly_flyer: 1, fluffy_flyer: 0.8, pebble_flyer: 0.8, mushroom_imp: 1,
  rocket: 7, cargo_ship: 6, miner_ship: 2, rover: 1.5, satellite_dish: 3, hangar: 5, tent: 2.5, generator: 1.5, generator_large: 2.5, turret: 1.5, turret_double: 1.8,
  bush: 0.8, bush_large: 1.4, rock_large: 2, rock_small: 0.5, rock_tall: 3, cactus: 2, mushroom_red: 0.5, flower_red: 0.4, stump: 0.5, log: 0.5,
  crystal: 1.5, crystal_rock: 1.5, gem_pink: 0.5, meteor: 2, obelisk: 5, column: 4, column_broken: 2.5,
  barrel: 1, barrels: 1.2, crate: 0.9, chest: 0.8, coin: 0.5, fence: 1, campfire: 0.8, target: 1.5, pumpkin: 0.6,
  apple: 0.3, banana: 0.35, burger: 0.5, cake: 0.6, carrot: 0.45, cheese: 0.45, cookie: 0.3, cupcake: 0.4, donut: 0.4, fries: 0.5,
  hot_dog: 0.5, ice_cream: 0.6, pizza: 0.6, sushi: 0.3, taco: 0.4, watermelon: 0.6, axe: 1, sword: 1.2, greatsword: 1.6, grenade: 0.3,
};
// La comida y las cosas planas se miden por su lado más largo (una pizza es ancha, no alta)
const COMIDA = /^(apple|banana|burger|cake|carrot|cheese|cookie|cupcake|donut|fries|hot_dog|ice_cream|pizza|sushi|taco|watermelon)$/;
export const porLadoLargo = (nombre: string, tam: { x: number; y: number; z: number }) => COMIDA.test(nombre) || tam.y < 0.25 * Math.max(tam.x, tam.z);

export const altoDe = (nombre: string): number => exactos[nombre] ?? porPrefijo.find(([re]) => re.test(nombre))?.[1] ?? 1.5;

export const PERSONAJES_BLOQUE = 'abcdefghijklmnopqr'.split('').map((l) => `blocky_${l}`);

export type Acabado = 'lowpoly' | 'juguete' | 'plastilina' | 'caricatura';

// Un solo archivo por modelo aunque salga muchas veces en el video
const cache = new Map<string, Promise<GLTF>>();
const cargar = (nombre: string) => {
  if (!cache.has(nombre)) cache.set(nombre, new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(staticFile(`modelos/lowpoly/${nombre}.glb`)));
  return cache.get(nombre)!;
};

// Textura de "huellas de dedo" para la plastilina (sale igual siempre: ruido con semilla)
let texturaPlastilina: THREE.Texture | null = null;
const huellas = () => {
  if (texturaPlastilina) return texturaPlastilina;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#808080';
  g.fillRect(0, 0, 256, 256);
  let s = 7;
  const azar = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 900; i++) {
    const v = Math.floor(100 + azar() * 60);
    g.fillStyle = `rgba(${v},${v},${v},0.35)`;
    g.beginPath();
    g.ellipse(azar() * 256, azar() * 256, 4 + azar() * 14, 2 + azar() * 6, azar() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  texturaPlastilina = new THREE.CanvasTexture(c);
  texturaPlastilina.wrapS = texturaPlastilina.wrapT = THREE.RepeatWrapping;
  texturaPlastilina.repeat.set(3, 3);
  return texturaPlastilina;
};

// ---- Caricatura: sombras en 3 tonos planos + contorno negro (se ve dibujado a mano, pero es 3D) ----
let gradiente: THREE.DataTexture | null = null;
/** Los 3 tonos de la sombra caricatura (sombra, medio, luz). */
export const tonosCaricatura = () => {
  if (gradiente) return gradiente;
  gradiente = new THREE.DataTexture(new Uint8Array([150, 150, 150, 255, 205, 205, 205, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
  gradiente.minFilter = gradiente.magFilter = THREE.NearestFilter;
  gradiente.generateMipmaps = false;
  gradiente.needsUpdate = true;
  return gradiente;
};

export const COLOR_CONTORNO = '#2b2119';

/** Material del contorno: dibuja la malla por dentro, un poquito inflada (grosor en pixeles, igual de cerca o de lejos). */
export const materialContorno = (px = 3.2, color = COLOR_CONTORNO) => {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.grosor = { value: px };
    s.vertexShader = 'uniform float grosor;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      #ifdef USE_SKINNING
        vec3 nBase = objectNormal;
      #else
        vec3 nBase = normal;
      #endif
      vec4 nClip = projectionMatrix * vec4(normalize(normalMatrix * nBase), 0.0);
      gl_Position.xy += nClip.xy / max(length(nClip.xy), 1e-4) * vec2(grosor / 540.0, grosor / 960.0) * gl_Position.w;`);
  };
  m.customProgramCacheKey = () => `contorno-${px}`;
  return m;
};

/** Le pone contorno a todas las mallas de un modelo (con normales suaves para que la línea no se corte en las esquinas). */
export const ponerContorno = (objeto: THREE.Object3D, px = 3.2) => {
  const mallas: THREE.Mesh[] = [];
  objeto.traverse((o) => { if ((o as THREE.Mesh).isMesh && !o.userData.esContorno) mallas.push(o as THREE.Mesh); });
  const mat = materialContorno(px);
  for (const malla of mallas) {
    let g = malla.geometry.clone();
    for (const n of Object.keys(g.attributes)) if (!['position', 'skinIndex', 'skinWeight'].includes(n)) g.deleteAttribute(n);
    g = mergeVertices(g, 1e-4);
    g.computeVertexNormals();
    const piel = malla as THREE.SkinnedMesh;
    let linea: THREE.Mesh;
    if (piel.isSkinnedMesh) {
      const p = new THREE.SkinnedMesh(g, mat);
      p.bind(piel.skeleton, piel.bindMatrix);
      p.bindMode = piel.bindMode;
      linea = p;
    } else linea = new THREE.Mesh(g, mat);
    linea.userData.esContorno = true;
    linea.frustumCulled = false;
    linea.position.copy(malla.position);
    linea.quaternion.copy(malla.quaternion);
    linea.scale.copy(malla.scale);
    malla.parent?.add(linea);
  }
};

const cambiarMaterial = (m: THREE.Material, acabado: Acabado): THREE.Material => {
  const viejo = m as THREE.MeshStandardMaterial;
  const base = { name: viejo.name, color: viejo.color?.clone() ?? new THREE.Color('#ffffff'), map: viejo.map ?? null, transparent: viejo.transparent, opacity: viejo.opacity };
  if (acabado === 'caricatura') return new THREE.MeshToonMaterial({ ...base, gradientMap: tonosCaricatura() });
  if (acabado === 'juguete') return new THREE.MeshPhysicalMaterial({ ...base, roughness: 0.3, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.15 });
  if (acabado === 'plastilina') return new THREE.MeshStandardMaterial({ ...base, roughness: 1, metalness: 0, bumpMap: huellas(), bumpScale: 2.5 });
  return new THREE.MeshStandardMaterial({ ...base, roughness: 0.85, metalness: 0, flatShading: true });
};

export interface Modelo {
  objeto: THREE.Object3D;
  animaciones: THREE.AnimationClip[];
  escala: number; // para que mida "alto"
  base: THREE.Vector3; // cuánto moverlo para que quede parado en el piso y centrado
}

/** Carga un modelo (detiene el render hasta tenerlo) y regresa una copia propia lista para usar. */
export const useModelo = (nombre: string, acabado: Acabado, alto?: number): Modelo | null => {
  const [espera] = useState(() => delayRender(`modelo 3D ${nombre}`, { timeoutInMilliseconds: 60000 }));
  const [modelo, setModelo] = useState<Modelo | null>(null);
  useEffect(() => {
    let vivo = true;
    cargar(nombre)
      .then((gltf) => {
        if (!vivo) return;
        const objeto = clonarConHuesos(gltf.scene);
        // Algunos modelos traen sus propias luces: las quito para que manden las de la escena
        const luces: THREE.Object3D[] = [];
        objeto.traverse((o) => { if ((o as THREE.Light).isLight) luces.push(o); });
        luces.forEach((l) => l.removeFromParent());
        objeto.traverse((o) => {
          const malla = o as THREE.Mesh;
          if (!malla.isMesh) return;
          malla.material = Array.isArray(malla.material) ? malla.material.map((m) => cambiarMaterial(m, acabado)) : cambiarMaterial(malla.material, acabado);
        });
        if (acabado === 'caricatura') ponerContorno(objeto);
        const caja = new THREE.Box3().setFromObject(gltf.scene);
        const tam = caja.getSize(new THREE.Vector3());
        const centro = caja.getCenter(new THREE.Vector3());
        const medida = porLadoLargo(nombre, tam) ? Math.max(tam.x, tam.y, tam.z) : tam.y;
        const escala = (alto ?? altoDe(nombre)) / Math.max(medida, 0.001);
        setModelo({ objeto, animaciones: gltf.animations, escala, base: new THREE.Vector3(-centro.x, -caja.min.y, -centro.z) });
      })
      .catch((e) => {
        console.error(`No encontré el modelo 3D "${nombre}"`, e);
        continueRender(espera);
      });
    return () => { vivo = false; };
  }, [nombre, acabado, alto, espera]);
  // Ya que el modelo está en la escena: dibujo un cuadro y hasta entonces dejo seguir el render
  const { advance } = useThree();
  useEffect(() => {
    if (!modelo) return;
    advance(performance.now());
    const id = requestAnimationFrame(() => continueRender(espera));
    return () => cancelAnimationFrame(id);
  }, [modelo, advance, espera]);
  return modelo;
};

// Nombres de animación en español → nombres que traen los modelos (Kenney o Quaternius)
const ANIMS: Record<string, string[]> = {
  quieto: ['idle', 'idle_neutral'],
  caminar: ['walk'],
  correr: ['sprint', 'run'],
  saludar: ['wave', 'emote-yes', 'interact'],
  si: ['emote-yes', 'yes'],
  no: ['emote-no', 'no'],
  sentado: ['sit', 'sitting'],
  caer: ['die', 'death'],
  acostado: ['death', 'die'], // se usa la última pose de "caer": queda echado (perros, gatos)
  comer: ['eating', 'eat'],
  galopar: ['gallop'],
  patear: ['attack-kick-right', 'kick_right'],
  golpear: ['attack-melee-right', 'punch_right', 'sword_slash'],
  agarrar: ['pick-up', 'interact-right', 'interact'],
  manejar: ['drive'],
  disparar: ['holding-right-shoot', 'gun_shoot'],
};
export const NOMBRES_ANIM = Object.keys(ANIMS);

export const buscarClip = (clips: THREE.AnimationClip[], anim: string) => {
  const limpio = (n: string) => n.toLowerCase().split('|').pop()!;
  const quiero = ANIMS[anim] ?? [anim];
  for (const q of quiero) {
    const c = clips.find((x) => limpio(x.name) === q);
    if (c) return c;
  }
  for (const q of quiero) {
    const c = clips.find((x) => limpio(x.name).includes(q));
    if (c) return c;
  }
  return clips.find((x) => /idle/i.test(x.name)) ?? null;
};
