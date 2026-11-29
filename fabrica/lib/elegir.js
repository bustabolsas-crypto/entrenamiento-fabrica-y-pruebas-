// Paso 13: la fábrica elige sola el estilo y las piezas de cada video.
//
// Cada cuenta tiene en config/cuentas.json algo como:
//   "estilos": { "lowpoly3d": 3, "pizarron": 2, "kurzgesagt": 1 }
// El número es el "peso": de cada 6 videos, ~3 salen en lowpoly3d, ~2 en pizarrón y ~1 en kurzgesagt.
// Se reparte en orden (no al azar) para que nunca salgan muchos seguidos del mismo estilo.
// Si la cuenta solo tiene "estilo": "x" (formato viejo), siempre usa ese.
import fs from 'fs';
import path from 'path';
import { RUTAS } from './rutas.js';

// Piezas que sirven en cualquier estilo (se agregan a la lista de cada estilo).
// Son las que MUESTRAN la historia (lugares por dentro, mapas, mundos 3D, objetos): sin ellas la IA
// termina llenando el video de texto (error real: video de Derinkuyu, 2026-11-24).
export const PIEZAS_UNIVERSALES = ['Objetos', 'MundoCorte', 'CorteTierra', 'Recorrido', 'Mundo3D', 'MundoIso', 'FichaEspecie', 'QuePrefieres', 'EscenaPersonajes'];

// ESTILOS_EXCLUIR=cine3d,... : la compu no hace esos estilos (ej. una Chromebook sin Blender). Si la cuenta solo
// tiene estilos excluidos, se queda con los suyos (mejor un video que ninguno).
export const estilosDeCuenta = (cuenta) => {
  const todos = cuenta.estilos && Object.keys(cuenta.estilos).length ? cuenta.estilos : { [cuenta.estilo || 'basico']: 1 };
  const fuera = (process.env.ESTILOS_EXCLUIR || '').split(',').map((s) => s.trim()).filter(Boolean);
  const quedan = Object.fromEntries(Object.entries(todos).filter(([id]) => !fuera.includes(id)));
  return Object.keys(quedan).length ? quedan : todos;
};

export const cargarEstiloJSON = (id) => {
  const f = path.join(RUTAS.raiz, 'estilos', id, 'estilo.json');
  if (!fs.existsSync(f)) throw new Error(`El estilo "${id}" no existe (falta estilos/${id}/estilo.json).`);
  return JSON.parse(fs.readFileSync(f, 'utf8'));
};

export const leerReceta = (id) => {
  const f = path.join(RUTAS.raiz, 'estilos', id, 'RECETA.md');
  return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
};

/** Piezas que la IA puede usar con este estilo (las del estilo + universales). Vacío = todas. */
export const piezasDeEstilo = (id) => {
  const lista = cargarEstiloJSON(id).piezas || [];
  return lista.length ? [...new Set([...lista, ...PIEZAS_UNIVERSALES])] : [];
};

/**
 * Elige el estilo de los próximos n videos.
 * usados = { estilo: cuántos videos de la cuenta ya salieron en ese estilo }
 * Reparto justo: siempre toma el estilo que más "debe" según su peso (como repartir turnos).
 */
export const elegirEstilos = (cuenta, n, usados = {}) => {
  const pesos = estilosDeCuenta(cuenta);
  const total = Object.values(pesos).reduce((a, b) => a + b, 0);
  const cuenta_ = { ...usados };
  let hechos = Object.values(cuenta_).reduce((a, b) => a + b, 0);
  const salida = [];
  let anterior = null;
  for (let i = 0; i < n; i++) {
    hechos += 1;
    const ordenados = Object.keys(pesos)
      .map((id) => ({ id, deuda: (pesos[id] / total) * hechos - (cuenta_[id] || 0) }))
      .sort((a, b) => b.deuda - a.deuda);
    // Evita dos seguidos del mismo estilo si hay más opciones
    const elegido = ordenados.length > 1 && ordenados[0].id === anterior ? ordenados[1] : ordenados[0];
    salida.push(elegido.id);
    cuenta_[elegido.id] = (cuenta_[elegido.id] || 0) + 1;
    anterior = elegido.id;
  }
  return salida;
};

/** Revisa que los estilos de todas las cuentas existan. Regresa lista de errores. */
export const revisarEstilosCuentas = (cfg) => {
  const errores = [];
  for (const [id, c] of Object.entries(cfg.cuentas))
    for (const e of Object.keys(estilosDeCuenta(c)))
      if (!fs.existsSync(path.join(RUTAS.raiz, 'estilos', e, 'estilo.json'))) errores.push(`${id}: el estilo "${e}" no existe`);
  return errores;
};
