# Cine 3D (Blender)

El nivel más alto de la fábrica: se ve como caricatura 3D de cine. Blender pone luz y sombras reales,
físicas (las cosas caen y chocan, nadie atraviesa paredes) y el contorno negro de caricatura.

## Cómo se arma un buen video
- **Un solo escenario para todo el video** (ej. `lavanderia`) y en cada escena una **cámara distinta**:
  `deslizar` → `detalle` (con `foco`) → `cenital` → `seguir` → `empuje`... Así se siente una película, no un PowerPoint.
- **Algo pasa en cada escena**: alguien camina (`ir`), algo cae (`cae: true`), aparece con `puf`, un cachorro come.
- **El tiempo avanza con rótulos**: `"rotulo": "día 1"`, `"semana 3"`.
- **Datos como tarjetas que aparecen** (`tarjetas`): peso, temperatura, precio... y `barra` para el progreso.
- Tamaños reales en metros (`alto`): perro 0.5, cachorro 0.16, gato 0.3, niño 1.2, adulto 1.7.
- **Personajes de bloques** (`"modelo": "bloque:perro"`, `bloque:cachorro`, `bloque:gato`, `bloque:humano`, `bloque:nino`):
  se ven mucho mejor que los importados, tienen carita (`cara`: feliz, triste, sorpresa...), parpadean y mueven la boca (`habla`).
  Úsalos siempre que se pueda. Cachorros mamando: mamá `"anim": "acostado"` y cada cachorro `"junto": "mama"`.
- **Lo que la narración explica se tiene que VER**: si dice "la mamá podría aplastarlo", que salgan la mamá acostándose y el cachorro
  (con `acciones` y flecha); si dice "el palo deja un hueco", acercamiento al cachorro debajo del palo. Nunca solo un personaje parado.
- Acostados de lado (mamar) se leen mejor desde arriba (`cenital`) o de cerca por el lado de la panza (`detalle` con `angulo: -45`).
- **El director 3D corta solo**: escena de más de 2.5 s = tomas de ~2 s (general → cara de cerca → otra).
  En `detalle`/`seguir` el `angulo` es relativo a la cara (0 = de frente). Si algo tapa, la cámara sube o gira sola.

## Velocidad
- Es lo más lento de la fábrica. Con tarjeta de video: `CINE_MOTOR=eevee` en `.env` (si falla, usa Cycles solo).
- Las escenas se guardan en `.trabajo-cine/`: si repites un video sin cambios, no se vuelven a renderizar.
- Primero `npm run revisar -- guion.json --sin-voz` (solo 3 cuadros por escena) y luego el video.

## Primera vez en una compu
1. Instala Blender (gratis): Windows `winget install BlenderFoundation.Blender`, Mac `brew install --cask blender`,
   Linux `sudo snap install blender --classic` (o `pip install bpy`).
2. `npm run modelos-cine` (baja los modelos gratis, una vez).
3. `npm run cine-probar` (revisa que todo jale y hace una imagen de prueba).
