// Descomprime modelos .glb que vienen con EXT_meshopt_compression para que Blender los pueda abrir.
// Uso: node herramientas/descomprimir-glb.mjs entrada.glb salida.glb
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export const descomprimirGlb = async (entrada, salida) => {
const b = fs.readFileSync(entrada);
const largoJson = b.readUInt32LE(12);
const json = JSON.parse(b.subarray(20, 20 + largoJson).toString('utf8'));
const off = 20 + largoJson;
const bin = b.subarray(off + 8, off + 8 + b.readUInt32LE(off));

await MeshoptDecoder.ready;
const partes = [];
let cursor = 0;
for (const v of json.bufferViews) {
  const ext = v.extensions?.EXT_meshopt_compression;
  let datos;
  if (ext) {
    const fuente = new Uint8Array(bin.buffer, bin.byteOffset + (ext.byteOffset || 0), ext.byteLength);
    datos = new Uint8Array(ext.count * ext.byteStride);
    MeshoptDecoder.decodeGltfBuffer(datos, ext.count, ext.byteStride, fuente, ext.mode, ext.filter || 'NONE');
    delete v.extensions.EXT_meshopt_compression;
    if (!Object.keys(v.extensions).length) delete v.extensions;
  } else datos = new Uint8Array(bin.buffer, bin.byteOffset + (v.byteOffset || 0), v.byteLength);
  const relleno = (4 - (cursor % 4)) % 4;
  if (relleno) { partes.push(new Uint8Array(relleno)); cursor += relleno; }
  v.buffer = 0;
  v.byteOffset = cursor;
  v.byteLength = datos.length;
  partes.push(datos);
  cursor += datos.length;
}
const nuevoBin = Buffer.concat(partes.map((p) => Buffer.from(p.buffer, p.byteOffset, p.byteLength)));
json.buffers = [{ byteLength: nuevoBin.length }];
for (const k of ['extensionsUsed', 'extensionsRequired']) {
  if (json[k]) { json[k] = json[k].filter((e) => e !== 'EXT_meshopt_compression'); if (!json[k].length) delete json[k]; }
}
const pad = (buf, c) => Buffer.concat([buf, Buffer.alloc((4 - (buf.length % 4)) % 4, c)]);
const j = pad(Buffer.from(JSON.stringify(json)), 0x20);
const bb = pad(nuevoBin, 0);
const cab = Buffer.alloc(12); cab.writeUInt32LE(0x46546c67, 0); cab.writeUInt32LE(2, 4); cab.writeUInt32LE(12 + 8 + j.length + 8 + bb.length, 8);
const c1 = Buffer.alloc(8); c1.writeUInt32LE(j.length, 0); c1.writeUInt32LE(0x4e4f534a, 4);
const c2 = Buffer.alloc(8); c2.writeUInt32LE(bb.length, 0); c2.writeUInt32LE(0x004e4942, 4);
fs.writeFileSync(salida, Buffer.concat([cab, c1, j, c2, bb]));
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [entrada, salida] = process.argv.slice(2);
  await descomprimirGlb(entrada, salida);
  console.log(`✓ ${salida}`);
}
