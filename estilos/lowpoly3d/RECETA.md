# Receta: estilo "lowpoly3d" (Low poly 3D)

Mundo 3D de caras planas con personajes de bloques, árboles, coches y edificios; la cámara se mueve sola. ¿Qué pasaría si...?, historias, retos.

- Pieza principal: `Mundo3D` con `acabado: "lowpoly"` (se pone solo).
- Cada escena: un `escenario`, 1 a 4 `personajes` (blocky_a … blocky_r son los de bloques) y algo que pase: alguien camina (`hastaX`), algo cae del cielo (`cae: true`), alguien se cae (`anim: "caer"`).
- Usa `dice` para globos de diálogo cortos y `camara` para variar: acercar, orbita, lateral, picada, seguir.
- La cámara de la escena ya se mueve en 3D: por eso el estilo usa cámara 2D `fija`.
- Para mezclar 2D y 3D: `personajes2d` pone personajes dibujados parados en el mundo.
- Los modelos son CC0 (Kenney y Quaternius). La lista completa está en `catalogo/tres/Mundo3D.json`.

## Historias con personajes (tipo "¿Qué prefieres?")
- Interiores: `sala` (cuarto de elección con pantalla y botones), `casa`, `escuela`, `tienda`.
- Peinados: `pelo` (corto, largo, picos, coleta, chino, copete, gorra, flequillo) + `colorPelo`. Dale peinado a cada personaje para que se distingan.
- Caras: pon `cara` (grito, miedo, preocupado, feliz, risa, enojado...) o `caras` para que cambie en el momento justo.
- Cámaras de cerca: `cara` (primer plano al personaje `foco`) y `hombro` (por detrás; en la sala mira a la pantalla).
- La decisión: `QuePrefieres` a pantalla completa, o `pantalla` + `presiona` dentro de la `sala`.
- Alterna: plano general → tablero → primer plano con cara de susto → hombro apretando botón → consecuencia afuera.
