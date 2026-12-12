// npm run retos -- <juego> [opciones]   (todo gratis, sin IA)
//   responde-mal  [--cantidad N] [--idioma es|en]
//   vasos         [--formato niveles|cincuenta|clasico] [--cantidad N] [--idioma es|en]
const juego = process.argv[2];
if (juego === 'vasos') await import('./vasos.js');
else if (juego === 'responde-mal' || !juego) await import('./responde-mal.js');
else { console.log('Juegos: responde-mal, vasos'); process.exit(1); }
