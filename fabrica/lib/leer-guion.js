import { tx } from './kit-idioma.js';
// Lee un guion y, si está mal escrito, explica el error en español (sin la pila de errores de Node).
import fs from 'fs';

export const leerGuion = (archivo) => {
  if (!fs.existsSync(archivo)) {
    console.error(tx(`\n✗ No existe el archivo: ${archivo}\n  Revisa el nombre y la carpeta (con "ls" ves lo que hay).\n`, `\n✗ File not found: ${archivo}\n  Check the name and the folder ("ls" shows what's there).\n`));
    process.exit(1);
  }
  const texto = fs.readFileSync(archivo, 'utf8');
  try {
    return JSON.parse(texto);
  } catch (e) {
    const m = String(e.message).match(/line (\d+) column (\d+)/) || [];
    let linea = m[1] ? Number(m[1]) : null;
    if (!linea) {
      const pos = Number((String(e.message).match(/position (\d+)/) || [])[1]);
      if (Number.isFinite(pos)) linea = texto.slice(0, pos).split('\n').length;
    }
    const lineas = texto.split('\n');
    console.error(tx(`\n✗ El guion tiene un error de escritura${linea ? ` cerca de la línea ${linea}` : ''}.`, `\n✗ The script has a typo${linea ? ` near line ${linea}` : ''}.`));
    if (linea) for (let i = Math.max(1, linea - 2); i <= Math.min(lineas.length, linea); i++) console.error(`  ${String(i).padStart(4)} │ ${lineas[i - 1]}`);
    console.error(tx('  Casi siempre es una coma que falta al final de la línea de arriba, una que sobra antes de } o ],', '  It\'s almost always a missing comma at the end of the line above, an extra one before } or ],'));
    console.error(tx('  o unas comillas sin cerrar. Si no lo ves, pídele a Claude: "arregla el JSON de este guion".\n', '  or an unclosed quote. If you can\'t spot it, ask Claude: "fix the JSON in this script".\n'));
    process.exit(1);
  }
};
