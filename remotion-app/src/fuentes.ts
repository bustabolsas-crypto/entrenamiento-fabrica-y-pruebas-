// Fuentes locales (remotion-app/public/fonts). Se cargan antes de renderizar, así el video se ve igual
// en tu compu, en otra PC o en GitHub Actions. Si alguna tarda más de 8 s, el render sigue sin esperarla.
import { staticFile } from 'remotion';

const FUENTES: [string, string, string, 'normal' | 'italic'][] = [
  ['Inter', 'inter-latin-400-normal.woff2', '400', 'normal'],
  ['Inter', 'inter-latin-600-normal.woff2', '600', 'normal'],
  ['Inter', 'inter-latin-700-normal.woff2', '700', 'normal'],
  ['Inter', 'inter-latin-800-normal.woff2', '800', 'normal'],
  ['Inter', 'inter-latin-900-normal.woff2', '900', 'normal'],
  ['Playfair Display', 'playfair-display-latin-400-italic.woff2', '400', 'italic'],
  ['Playfair Display', 'playfair-display-latin-500-italic.woff2', '500', 'italic'],
  ['Playfair Display', 'playfair-display-latin-600-italic.woff2', '600', 'italic'],
  ['JetBrains Mono', 'jetbrains-mono-latin-400-normal.woff2', '400', 'normal'],
  ['JetBrains Mono', 'jetbrains-mono-latin-600-normal.woff2', '600', 'normal'],
  ['Caveat', 'caveat-latin-500-normal.woff2', '500', 'normal'],
  ['Caveat', 'caveat-latin-700-normal.woff2', '700', 'normal'],
  ['Fredoka', 'fredoka-latin-600-normal.woff2', '600', 'normal'],
  ['Fredoka', 'fredoka-latin-700-normal.woff2', '700', 'normal'],
  ['Archivo', 'archivo-latin-500-normal.woff2', '500', 'normal'],
  ['Archivo', 'archivo-latin-700-normal.woff2', '700', 'normal'],
  ['Archivo', 'archivo-latin-800-normal.woff2', '800', 'normal'],
  ['Archivo', 'archivo-latin-900-normal.woff2', '900', 'normal'],
  ['Space Grotesk', 'space-grotesk-latin-500-normal.woff2', '500', 'normal'],
  ['Space Grotesk', 'space-grotesk-latin-700-normal.woff2', '700', 'normal'],
  ['Geist Mono', 'geist-mono-latin-400-normal.woff2', '400', 'normal'],
  ['Geist Mono', 'geist-mono-latin-500-normal.woff2', '500', 'normal'],
  ['Geist Mono', 'geist-mono-latin-600-normal.woff2', '600', 'normal'],
];

if (typeof document !== 'undefined' && !document.getElementById('fuentes-fabrica')) {
  const estilo = document.createElement('style');
  estilo.id = 'fuentes-fabrica';
  estilo.textContent = FUENTES.map(([family, archivo, weight, style]) =>
    `@font-face{font-family:"${family}";src:url("${staticFile(`fonts/${archivo}`)}") format("woff2");font-weight:${weight};font-style:${style};font-display:block;}`,
  ).join('\n');
  document.head.appendChild(estilo);

  // Precarga: el navegador empieza a bajar las fuentes desde el inicio.
  for (const [family, , weight, style] of FUENTES) document.fonts.load(`${style} ${weight} 40px "${family}"`).catch(() => null);
}

export const SANS = 'Inter, "Helvetica Neue", Arial, sans-serif';
export const SERIF = '"Playfair Display", Georgia, "DejaVu Serif", serif';
export const MANO = 'Caveat, "Comic Sans MS", cursive';
export const MONO = '"JetBrains Mono", "DejaVu Sans Mono", Menlo, monospace';
export const REDONDA = 'Fredoka, "Arial Rounded MT Bold", Inter, sans-serif';
