import fs from 'fs';
import { RUTAS } from './rutas.js';

export const cargarConfig = () => JSON.parse(fs.readFileSync(RUTAS.config, 'utf8'));

export const cargarCuenta = (id) => {
  const cfg = cargarConfig();
  const cuenta = cfg.cuentas[id];
  if (!cuenta) {
    throw new Error(`No existe la cuenta "${id}". Cuentas disponibles: ${Object.keys(cfg.cuentas).join(', ')}`);
  }
  return { id, ...cuenta, reglasGlobales: cfg.reglasGlobales || [], reglasGlobalesEn: cfg.reglasGlobalesEn || [] };
};
