# Biblioteca de recursos (gratis, se baja con `npm install`)

No se guarda en git: npm la baja (~60 MB) y la fábrica toma solo lo que usa cada video.

## Íconos — `"icono": "..."` en Objetos, stickers o cualquier lista `items` (56,833 en total)
Sin prefijo busca primero en los de color y al final en los de línea. Agregados el 5 dic 2026 (MIT/Apache, sin atribución): `emoji:` fluent-emoji 3,174 (color con degradado) · `fx:` fxemoji 1,034 · `notov1:` 2,162 · `color:` flat-color-icons 329 · `park:` icon-park 2,658 · `mdi:` 7,638 · `ph:` Phosphor 9,161 · `ms:` material-symbols 16,530.

| Prefijo | Colección | Cuántos | Licencia | Cómo se ve |
|---|---|---|---|---|
| (ninguno) o `fluent:` | Fluent Emoji Flat | 3,174 | MIT | a color, plano (el default) |
| `noto:` | Noto Emoji (Google) | 3,819 | Apache 2.0 | a color, con volumen |
| `tabler:` | Tabler | 6,612 | MIT | de línea, toma el color del tema |
| `bandera:` | Flag | 270+ | MIT | `bandera:mx`, `bandera:us`, `bandera:jp`... |

- Puedes escribir en español: `iconos-es.json` traduce ~260 palabras comunes (dinero, cohete, pizza, cerebro...).
- Los nombres en inglés de cada colección están en `iconos-<colección>.txt` (busca ahí con Ctrl+F).
- Si un ícono no existe, queda en `piezas-faltantes/iconos.md`: búscalo con otro nombre o dibújalo.

## Personitas dibujadas — `tipo: "peep"` (Open Peeps, CC0)
- pose: parado, caminando, senalar, brazosCruzados, bailar, relajado, saco, camisa, doctor, lunares
- expresion: feliz, neutral, sorprendido, enojado, triste, miedo, pensando, risa, enamorado, cansado, serio, preocupado, emocionado, explicando
- cabello: Afro, Bald, Bangs, Bun, BunCurly, Buns, FlatTop, Long, LongAfro, LongCurly, Medium, MediumBangs, Mohawk, Pomp, Short, ShortCurly, ShortMessy, ShortWavy, BantuKnots, Beanie, CornRows, GrayBun, GrayShort, Hijab, Turban, Twists, HatHip...
- barba: None, Chin, Full, Goatee, Handlebars, MoustacheThin, Yosemite...
- lentes: None, GlassRound, GlassAviator, SunglassWayfarer, SunglassClubmaster, Eyepatch...

## Caras — `tipo: "avatar"` o `avatar: {...}` (DiceBear)
Solo estilos libres para uso comercial: avataaars (con `expresion`), lorelei, notionists, openPeeps (CC0), bottts, pixelArt, thumbs.
`semilla` decide la cara: misma semilla = misma persona en todo el video.

## Modelos 3D — ver `catalogo/tres/Mundo3D.json` (222 modelos CC0).

## Audio

### Voces (`config/voces.json`, prueba todas con `npm run voces`)
24 voces gratis de Edge con variantes de velocidad y tono: dalia, dalia-rapida, jorge, jorge-grave, jorge-rapido,
paloma, alonso, alonso-narrador, salome, gonzalo, camila, alex, paola, sebastian, tomas, elena, alvaro, ximena,
nino (voz aguda), robot, y 4 multilingües muy naturales para probar (andrew, ava, brian, emma).
En `config/cuentas.json` cada cuenta pone sus nombres en `"voces"`.

### Voz de respaldo (sin internet)
Si Microsoft falla, la fábrica cambia sola a Kokoro (licencia Apache 2.0) que corre en tu compu:
ef_dora (mujer) o em_alex (hombre). Se baja una vez con `npm run voz-respaldo` (~120 MB).
Las de Microsoft siempre van primero. Para probar la de respaldo: `--voz-local`.

### Música (hecha con código, `npm run musica`, ~12 min la primera vez)
15 tipos × 7 canciones: alegre, energetica, lofi, epica, cinematica, suspenso, misterio, terror, corporativa,
noticias, tecno, infantil, emotiva, divertida, documental. Son nuestras: sin derechos de nadie.
No se suben a git (cada compu las genera igual, misma semilla = misma canción).
En la cuenta: `"musica": ["lofi", "documental"]` (elige una al azar por video).

### Efectos de sonido (66)
Hechos con código (`npm run sfx`): whoosh, whoosh-corto, pop, click, golpe, impacto, ding, exito, error, tecleo,
subida, sello, corte, monedas, latido, glitch, estatica, notificacion, mensaje, camara, caja-registradora, boing,
deslizar, burbuja, gota, viento, lluvia, trueno, crujido-puerta, pasos, reloj, alarma, sirena, explosion, zap,
magia, timbre, redoble, platillo, braam, susurro, aplausos, victoria, fallo, escritura, pagina, caida, salto, tic.
De juego (Kenney, CC0, los copia `npm install`): juego-coin, juego-level-up, juego-hit, juego-impact, juego-boss...
En el guion: `"sfx": [{ "efecto": "explosion", "palabra": "boom" }]`.

## Dibujos propios — `contenido/iconos-propios/*.svg` (sí se suben a git)
Lo que no existe en las colecciones se dibuja aquí (SVG de 128×128, contorno negro de 4-5 px como la caricatura).
Se piden igual que cualquier ícono (`"icono": "pan partido"`) y tienen prioridad. Sinónimos en `iconos-es.json`.
Hoy: `pan-partido` (rebanada con agujeritos), `masa` (bola de masa cruda).

## Biblioteca 2D — `"b2d:<paquete>/<ruta>"` (3,959 imágenes CC0, release `biblioteca-2d` del repo público)
Índice completo en `biblioteca-2d.json`. Se baja solo el paquete que usa un guion (`fabrica/lib/biblioteca2d.js`). Busca con `buscar2D("tree")`.
| Paquete | Imágenes | Qué trae |
|---|---|---|
| seamless-sky-backgrounds | 236 | cielos de foto (día, nubes, atardecer) para el fondo |
| background-elements | 125 | montañas, árboles, pasto, casas, castillos, nubes, sol, luna (capas de paisaje) |
| smoke-particle-assets | 78 | humo negro, explosión, destello, bocanada blanca |
| isometric-city / -buildings-1 / -landscape | 142 / 131 / 130 | ciudad, edificios y terreno isométricos |
| isometric-vehicles-1 | 551 | coches, camiones, autobuses isométricos (varios ángulos) |
| animal-pack | 97 | animales caricatura |
| modular-character-pack | 447 | personajes armables (cabeza, cuerpo, brazos) |
| platformer-art-complete-pack | 978 | fondos, terreno, casas, objetos estilo juego |
| physics-assets | 581 | piezas de madera, metal, vidrio, piedra |
| game-icons | 432 | íconos de interfaz |
| cloud-set, city-mega-pack, 2d-pixel-city-pack, svg-apartment | 7 / 9 / 9 / 6 | nubes, ciudad pixel, departamento |
