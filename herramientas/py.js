#!/usr/bin/env node
// Corre un script de Python con el Python que haya en la compu (python3 en Mac/Linux, python o py en Windows).
//   node herramientas/py.js herramientas/generar-musica.py      ·   node herramientas/py.js -m pip install -r requirements.txt
import { spawnSync } from 'child_process';

const candidatos = process.env.PYTHON ? [process.env.PYTHON] : process.platform === 'win32' ? ['python', 'py', 'python3'] : ['python3', 'python'];
const py = candidatos.find((c) => spawnSync(c, ['--version'], { stdio: 'ignore', shell: process.platform === 'win32' }).status === 0);
if (!py) {
  console.error('No encontré Python. Instálalo desde python.org (en Windows marca "Add python.exe to PATH") y abre una terminal nueva.');
  process.exit(1);
}
const args = process.argv.slice(2);
let r = spawnSync(py, args, { stdio: 'inherit', shell: process.platform === 'win32' });
// pip en Linux nuevo pide --break-system-packages; si falló sin él, se reintenta con él
if (r.status !== 0 && args[0] === '-m' && args[1] === 'pip' && args[2] === 'install' && !args.includes('--break-system-packages')) {
  r = spawnSync(py, [...args.slice(0, 3), '--break-system-packages', ...args.slice(3)], { stdio: 'inherit', shell: process.platform === 'win32' });
}
process.exit(r.status ?? 1);
