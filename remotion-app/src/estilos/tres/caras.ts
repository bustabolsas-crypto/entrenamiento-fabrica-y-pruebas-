/* Caras expresivas para los personajes de bloques: se dibujan en un lienzo y se pegan al frente de la
 * cabeza (encima de la cara que trae el modelo). El fondo toma el color de la piel del personaje.
 * Parpadean solas cada pocos segundos.
 */
import * as THREE from 'three';

export const CARAS = ['normal', 'feliz', 'sonrisa', 'risa', 'sorprendido', 'grito', 'miedo', 'preocupado', 'enojado', 'triste', 'llorando', 'serio', 'pensando', 'burlon', 'dormido', 'enamorado', 'mareado'] as const;
export type Cara = (typeof CARAS)[number];

const T = 256;
const TINTA = '#1a1a1a';

const ojo = (g: CanvasRenderingContext2D, x: number, y: number, rx = 14, ry = 20) => {
  g.fillStyle = TINTA;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
};
const ojoGrande = (g: CanvasRenderingContext2D, x: number, y: number, pupila = 10, dx = 0) => {
  g.fillStyle = '#ffffff';
  g.strokeStyle = TINTA;
  g.lineWidth = 6;
  g.beginPath();
  g.ellipse(x, y, 26, 30, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  ojo(g, x + dx, y + 4, pupila, pupila * 1.2);
};
const cerrado = (g: CanvasRenderingContext2D, x: number, y: number, feliz = false) => {
  g.strokeStyle = TINTA;
  g.lineWidth = 8;
  g.lineCap = 'round';
  g.beginPath();
  if (feliz) g.arc(x, y + 8, 16, Math.PI * 1.1, Math.PI * 1.9);
  else { g.moveTo(x - 16, y); g.lineTo(x + 16, y); }
  g.stroke();
};
const ceja = (g: CanvasRenderingContext2D, x: number, y: number, ang: number) => {
  g.save();
  g.translate(x, y);
  g.rotate(ang);
  g.fillStyle = TINTA;
  g.fillRect(-22, -5, 44, 10);
  g.restore();
};
const linea = (g: CanvasRenderingContext2D, puntos: [number, number][], ancho = 8) => {
  g.strokeStyle = TINTA;
  g.lineWidth = ancho;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  puntos.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
};
const bocaAbierta = (g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, dientes = false) => {
  g.fillStyle = '#c81e1e';
  g.strokeStyle = TINTA;
  g.lineWidth = 7;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  if (dientes) { g.fillStyle = '#fff'; g.fillRect(x - rx * 0.7, y - ry + 6, rx * 1.4, ry * 0.35); }
};
const sonrisaD = (g: CanvasRenderingContext2D, x: number, y: number, ancho: number) => {
  g.fillStyle = '#ffffff';
  g.strokeStyle = TINTA;
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(x - ancho, y);
  g.quadraticCurveTo(x, y + ancho * 1.3, x + ancho, y);
  g.closePath();
  g.fill();
  g.stroke();
};

/** Dibuja la cara en un lienzo de 256×256 (x de 0 a 256: izquierda a derecha de la cara vista de frente). */
const dibujar = (g: CanvasRenderingContext2D, cara: string, piel: string, parpadeo: boolean) => {
  g.fillStyle = piel;
  g.fillRect(0, 0, T, T);
  const [I, D, Y] = [88, 168, 104]; // ojo izq, ojo der, altura de ojos
  const ojosNormales = () => (parpadeo ? (cerrado(g, I, Y), cerrado(g, D, Y)) : (ojo(g, I, Y), ojo(g, D, Y)));
  switch (cara) {
    case 'feliz': cerrado(g, I, Y, true); cerrado(g, D, Y, true); sonrisaD(g, 128, 160, 44); break;
    case 'sonrisa': ojosNormales(); linea(g, [[86, 160], [128, 186], [170, 160]]); break;
    case 'risa': cerrado(g, I, Y, true); cerrado(g, D, Y, true); bocaAbierta(g, 128, 176, 40, 30, true); break;
    case 'sorprendido': parpadeo ? (cerrado(g, I, Y), cerrado(g, D, Y)) : (ojoGrande(g, I, Y), ojoGrande(g, D, Y)); ceja(g, I, 56, 0); ceja(g, D, 56, 0); bocaAbierta(g, 128, 182, 16, 20); break;
    case 'grito': ojoGrande(g, I, Y - 6, 7); ojoGrande(g, D, Y - 6, 7); ceja(g, I, 52, 0.25); ceja(g, D, 52, -0.25); bocaAbierta(g, 128, 186, 34, 46); break;
    case 'miedo': ojoGrande(g, I, Y, 6); ojoGrande(g, D, Y, 6); ceja(g, I, 58, 0.3); ceja(g, D, 58, -0.3); linea(g, [[92, 180], [104, 172], [116, 180], [128, 172], [140, 180], [152, 172], [164, 180]], 6); break;
    case 'preocupado': ojosNormales(); ceja(g, I, 70, 0.35); ceja(g, D, 70, -0.35); linea(g, [[96, 182], [116, 172], [140, 178], [160, 170]], 7); break;
    case 'enojado': ojosNormales(); ceja(g, I, 74, -0.45); ceja(g, D, 74, 0.45); linea(g, [[96, 186], [128, 172], [160, 186]]); break;
    case 'triste': ojosNormales(); ceja(g, I, 70, 0.3); ceja(g, D, 70, -0.3); linea(g, [[96, 188], [128, 172], [160, 188]]); break;
    case 'llorando': cerrado(g, I, Y); cerrado(g, D, Y); ceja(g, I, 70, 0.3); ceja(g, D, 70, -0.3);
      g.fillStyle = '#5ab4ff'; g.fillRect(I - 6, Y + 6, 12, 70); g.fillRect(D - 6, Y + 6, 12, 70); bocaAbierta(g, 128, 192, 22, 14); break;
    case 'serio': ojosNormales(); linea(g, [[100, 178], [156, 178]]); break;
    case 'pensando': ojo(g, I + 8, Y, 12, 18); ojo(g, D + 8, Y, 12, 18); ceja(g, D, 64, -0.2); linea(g, [[112, 180], [150, 174]]); break;
    case 'burlon': ojosNormales(); ceja(g, D, 62, -0.3); linea(g, [[98, 176], [140, 180], [166, 162]]); break;
    case 'dormido': cerrado(g, I, Y); cerrado(g, D, Y); bocaAbierta(g, 128, 178, 10, 12); break;
    case 'enamorado': {
      const corazon = (x: number, y: number) => { g.fillStyle = '#e11d48'; g.beginPath(); g.moveTo(x, y + 16); g.bezierCurveTo(x - 30, y - 6, x - 10, y - 26, x, y - 8); g.bezierCurveTo(x + 10, y - 26, x + 30, y - 6, x, y + 16); g.fill(); };
      corazon(I, Y); corazon(D, Y); linea(g, [[90, 162], [128, 186], [166, 162]]); break;
    }
    case 'mareado': linea(g, [[I - 14, Y - 14], [I + 14, Y + 14]]); linea(g, [[I + 14, Y - 14], [I - 14, Y + 14]]); linea(g, [[D - 14, Y - 14], [D + 14, Y + 14]]); linea(g, [[D + 14, Y - 14], [D - 14, Y + 14]]); linea(g, [[96, 180], [112, 170], [128, 182], [144, 170], [160, 180]], 6); break;
    default: ojosNormales(); linea(g, [[96, 166], [128, 180], [160, 166]]);
  }
};

const cache = new Map<string, THREE.CanvasTexture>();
export const texturaCara = (cara: string, piel: string, parpadeo: boolean) => {
  const clave = `${cara}|${piel}|${parpadeo}`;
  if (!cache.has(clave)) {
    const c = document.createElement('canvas');
    c.width = c.height = T;
    dibujar(c.getContext('2d')!, cara, piel, parpadeo);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    cache.set(clave, t);
  }
  return cache.get(clave)!;
};

/** Color de piel: lo saca de la textura del modelo, cerca de la esquina del frente de la cabeza. */
export const colorPiel = (cabeza: THREE.Mesh): string => {
  const mat = cabeza.material as THREE.MeshStandardMaterial;
  const img = mat.map?.image as (HTMLImageElement | ImageBitmap | undefined);
  const uv = cabeza.geometry.attributes.uv as THREE.BufferAttribute | undefined;
  const nor = cabeza.geometry.attributes.normal as THREE.BufferAttribute | undefined;
  if (!img || !uv || !nor) return '#f5c9a0';
  // vértices de la cara de enfrente (normal hacia +z)
  const us: number[] = [];
  const vs: number[] = [];
  for (let i = 0; i < nor.count; i++) if (nor.getZ(i) > 0.9) { us.push(uv.getX(i)); vs.push(uv.getY(i)); }
  if (!us.length) return '#f5c9a0';
  const u = Math.min(...us) + (Math.max(...us) - Math.min(...us)) * 0.1;
  const v = Math.min(...vs) + (Math.max(...vs) - Math.min(...vs)) * 0.1;
  const c = document.createElement('canvas');
  c.width = (img as HTMLImageElement).width;
  c.height = (img as HTMLImageElement).height;
  const g = c.getContext('2d')!;
  g.drawImage(img as CanvasImageSource, 0, 0);
  const flipY = mat.map?.flipY ?? false;
  const px = g.getImageData(Math.floor(u * c.width), Math.floor((flipY ? 1 - v : v) * c.height), 1, 1).data;
  return `rgb(${px[0]},${px[1]},${px[2]})`;
};

/** Pega un "parche" de cara al frente de la cabeza. Regresa el material para cambiarle la textura cada cuadro. */
export const ponerCara = (modelo: THREE.Object3D): { material: THREE.MeshStandardMaterial; piel: string } | null => {
  const nodo = modelo.getObjectByName('head');
  const cabeza = nodo?.children.find((c) => (c as THREE.Mesh).isMesh) as THREE.Mesh | undefined;
  if (!cabeza) return null;
  cabeza.geometry.computeBoundingBox();
  const b = cabeza.geometry.boundingBox!;
  const piel = colorPiel(cabeza);
  const material = new THREE.MeshStandardMaterial({ map: texturaCara('normal', piel, false), roughness: 0.85 });
  const ancho = (b.max.x - b.min.x) * 0.98;
  const alto = (b.max.y - b.min.y) * 0.98;
  const parche = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), material);
  parche.position.set((b.max.x + b.min.x) / 2, (b.max.y + b.min.y) / 2, b.max.z + (b.max.z - b.min.z) * 0.012);
  parche.name = 'cara';
  cabeza.add(parche);
  return { material, piel };
};

// ── Peinados 3D para los personajes de bloques ───────────────────────────────
export const PEINADOS = ['corto', 'largo', 'picos', 'coleta', 'chino', 'copete', 'gorra', 'flequillo', 'calvo'] as const;

/** Arma un peinado con bloques encima de la cabeza (sin tapar la cara). */
export const ponerPelo = (modelo: THREE.Object3D, estilo: string, color = '#3b2416', color2 = '#e11d48') => {
  const nodo = modelo.getObjectByName('head');
  const cabeza = nodo?.children.find((c) => (c as THREE.Mesh).isMesh) as THREE.Mesh | undefined;
  if (!cabeza || estilo === 'calvo') return;
  cabeza.geometry.computeBoundingBox();
  const b = cabeza.geometry.boundingBox!;
  const w = b.max.x - b.min.x, h = b.max.y - b.min.y, d = b.max.z - b.min.z;
  const cx = (b.max.x + b.min.x) / 2, cz = (b.max.z + b.min.z) / 2;
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true });
  const grupo = new THREE.Group();
  grupo.name = 'pelo';
  const caja = (sx: number, sy: number, sz: number, x: number, y: number, z: number, m: THREE.Material = mat, rot = 0) => {
    const k = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m);
    k.position.set(x, y, z);
    k.rotation.z = rot;
    grupo.add(k);
    return k;
  };
  const arriba = b.max.y;
  const gorroBase = () => caja(w * 1.08, h * 0.2, d * 1.08, cx, arriba + h * 0.06, cz);
  const nuca = (largo: number) => caja(w * 1.08, h * largo, d * 0.14, cx, arriba - (h * largo) / 2 + h * 0.1, b.min.z - d * 0.02);
  const lados = (largo: number) => {
    caja(w * 0.1, h * largo, d * 1.06, b.min.x - w * 0.02, arriba - (h * largo) / 2 + h * 0.1, cz - d * 0.04);
    caja(w * 0.1, h * largo, d * 1.06, b.max.x + w * 0.02, arriba - (h * largo) / 2 + h * 0.1, cz - d * 0.04);
  };
  const fleco = (alto = 0.16) => caja(w * 1.08, h * alto, d * 0.1, cx, arriba - h * alto / 2 + h * 0.02, b.max.z + d * 0.035);

  switch (estilo) {
    case 'largo': gorroBase(); nuca(1.15); lados(0.95); fleco(0.14); break;
    case 'picos': {
      gorroBase(); nuca(0.45); lados(0.35);
      for (let i = 0; i < 5; i++) {
        const pico = new THREE.Mesh(new THREE.ConeGeometry(w * 0.16, h * 0.42, 4), mat);
        pico.position.set(b.min.x + w * (0.1 + i * 0.2), arriba + h * 0.32, cz - d * 0.1 + (i % 2) * d * 0.15);
        pico.rotation.z = (i - 2) * 0.22;
        pico.rotation.x = -0.25;
        grupo.add(pico);
      }
      break;
    }
    case 'coleta': gorroBase(); nuca(0.5); lados(0.4); fleco(); caja(w * 0.3, h * 0.6, d * 0.3, cx, arriba - h * 0.25, b.min.z - d * 0.22, mat, 0); break;
    case 'chino': {
      const bola = new THREE.Mesh(new THREE.IcosahedronGeometry(w * 0.72, 1), mat);
      bola.position.set(cx, arriba + h * 0.05, cz - d * 0.12);
      bola.scale.set(1.05, 0.75, 0.95);
      grupo.add(bola);
      break;
    }
    case 'copete': gorroBase(); nuca(0.45); lados(0.35); caja(w * 0.9, h * 0.32, d * 0.5, cx, arriba + h * 0.26, b.max.z - d * 0.12, mat).rotation.x = -0.35; break;
    case 'gorra': {
      const m2 = new THREE.MeshStandardMaterial({ color: color2, roughness: 0.7, flatShading: true });
      caja(w * 1.1, h * 0.3, d * 1.1, cx, arriba + h * 0.1, cz, m2);
      caja(w * 0.9, h * 0.06, d * 0.55, cx, arriba - h * 0.02, b.max.z + d * 0.25, m2);
      nuca(0.3);
      break;
    }
    case 'flequillo': gorroBase(); nuca(0.6); lados(0.5); fleco(0.24); break;
    default: gorroBase(); nuca(0.5); lados(0.4); fleco(0.1); // corto
  }
  cabeza.add(grupo);
};
