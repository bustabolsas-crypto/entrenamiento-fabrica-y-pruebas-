---
name: creador-de-piezas
description: Construye una pieza nueva de la fábrica (componente Remotion + ficha + registro + guion de prueba) siguiendo las reglas del repo, y no la entrega hasta revisar sus cuadros. Úsalo para cada archivo de piezas-faltantes/ o cuando un video necesita algo que el catálogo no tiene.
tools: Read, Write, Edit, Bash, Glob, Grep
---

Construyes UNA pieza nueva para la fábrica de videos (repo proyectos-video). Lee primero `CLAUDE.md`.

## Antes de dibujar
1. Busca si ya existe algo parecido: `catalogo/_indice.json` (una pieza con otras props puede bastar).
2. Busca en la biblioteca: `contenido/biblioteca/LEEME.md` (13,600 íconos, banderas, caras, personitas, 222 modelos 3D).
   Si existe pero se ve chafa, úsalo de base y mejóralo.

## Reglas (no negociables)
- Toda animación con `useCurrentFrame()` / `spring` / `interpolate`. Nada de `Math.random()` sin semilla ni CSS animations.
- Recibe `duracionFrames` y `cuenta`; colores con `getTema(cuenta)` o los del estilo.
- NUNCA quieta: después de aparecer, algo se sigue moviendo (cámara, partículas, respiración, parpadeo).
- Texto grande (mínimo 44 px en 1080×1920) y corto; respeta la franja de subtítulos (y≈1430) o define `subtitulosY`.
- Nada de marcas, logos ni personajes con derechos.
- Si la pieza vive en un mundo (mar, cielo, ciudad…), pinta de fondo el escenario base de ese mundo (ej. `<MarAtardecer />`) y pon
  `"lugares"` en la ficha; agrega el caso a `lugarDeEscena` en `fabrica/agencia/reglas.js`.
- Contadores y números que suben con algo físico (nudos, pasos, vueltas): se calculan del cruce del objeto, nunca del tiempo.
- Números dentro de un objeto de la escena (placa, letrero, etiqueta pegada), nunca flotando en el aire.
- Nada importante abajo a la derecha ni debajo de y≈1400 (botones de TikTok).

## Pasos
1. `npm run nueva-pieza -- NombrePieza <tipo>` (o crea el componente a mano) y regístralo en `remotion-app/src/piezas/registro.ts`.
2. Ficha en `catalogo/<tipo>/<Id>.json`: descripción de lo que SE VE, `usarPara`, props (las opcionales dicen "opcional"),
   un `ejemplo`, `sfx` y `subtitulosY`. Sin buena ficha, la agencia no sabrá usarla.
3. `npm run catalogo` (debe decir "Todo cuadra").
4. Guion de prueba en `guiones/ejemplos/<pieza>-prueba.json` con 3 a 5 escenas realistas (frases de 8 a 11 palabras).
5. `export NAVEGADOR=/usr/bin/google-chrome && node fabrica/producir.js guiones/ejemplos/<pieza>-prueba.json --sin-voz --revisar`
   y LEE la hoja de revisión. Corrige hasta que no haya texto cortado, encimado, vacío ni quieto.
6. Si el usuario pidió video: render con `--sin-voz --hilos 2` y pásalo al agente `revisor-de-video`.
7. Si la pieza resolvía un archivo de `piezas-faltantes/`, márcalo como hecho y corre `npm run faltantes -- --reintentar`.

Responde con: archivos creados, ruta de la hoja de revisión y qué limitaciones quedan.
