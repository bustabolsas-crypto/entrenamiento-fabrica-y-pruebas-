# Cómo crece el catálogo (sin conformarse)

Regla del proyecto: **si un video necesita algo que no existe, no se fuerza con lo que hay.**
La IA lo pide como `NUEVA:NombreDePieza`, el guion queda en `guiones/en-espera/`
y la pieza se anota en `piezas-faltantes/`. Luego se busca o se construye, y el video sale como debe.

## El ciclo

```bash
npm run faltantes                              # ¿qué piezas faltan y cuántos videos las piden?
npm run nueva-pieza -- PuebloConAgua escenario # crea componente + ficha + registro
npm run studio                                 # la construyes viéndola en vivo
npm run catalogo                               # revisa que todo cuadre
npm run faltantes -- --reintentar              # los guiones en espera regresan a la cola
npm run fabrica -- --solo-render               # salen los videos
```

Prioriza las piezas que más se piden: una pieza que piden 15 guiones vale más que una que pide 1.

## Tipos de pieza

| Tipo | Qué es | Ejemplos |
|---|---|---|
| plantilla | Escena completa de datos o texto | StatBig, BarrasComparacion, ReciboAnimado |
| escenario | Lugar donde pasa la historia | pueblo, cárcel, escuela, espacio, pista de obstáculos |
| personaje | Persona o criatura que se mueve | persona caminando, hablando, corriendo, con caras |
| objeto | Cosa que aparece en escena | coche, cohete, casa, dinero, comida |
| efecto | Algo que pasa encima | explosión, humo, lluvia, piso de ácido que se vuelve agua |
| overlay | Encima de todo | globos de diálogo, "PARTE 2", flechas, círculos rojos |

Una escena de historia combina varias: escenario + personajes + objetos + efecto.
Cuando haya suficientes piezas de historia, conviene hacer una pieza `EscenaHistoria` que
acomode escenario, personajes y objetos desde el JSON del guion (fase 2).

## Bibliotecas que ya se pueden bajar desde aquí (probadas)

| Qué | Paquete | Licencia | Estado |
|---|---|---|---|
| 222 modelos 3D low poly + 222 voxel: 18 personajes de bloques animados, animales, dinos, coches, edificios, árboles, comida | `@netforge/asset-library-files` (Kenney + Quaternius) | CC0 | **Ya integrado** (`Mundo3D`) |
| Personitas dibujadas a mano, combinables (cuerpo, cara, pelo, pose) | `react-peeps` / `@opeepsfun/open-peeps` (Open Peeps) | CC0 | Siguiente |
| Caras y avatares con expresiones, decenas de estilos | `@dicebear/collection` | cada estilo trae la suya (varios CC0, otros CC BY 4.0 = dar crédito) | Siguiente |
| +200,000 íconos y objetos | `@iconify/json` | cada set trae la suya (muchos MIT/Apache) | Siguiente |
| Kit espacial 3D (naves, planetas, astronautas) | `@anabis/kenney-space-kit-mirror` | CC0 | Cuando se ocupe |
| Creador de personajes 3D humanos | `dramatis` | CC0 | Cuando se ocupe |
| Emojis vectoriales | `openmoji` | CC BY-SA 4.0 (dar crédito y compartir igual) | Con cuidado |

Desde este entorno no se llega a kenney.nl, poly.pizza, quaternius.com, opengameart, polyhaven ni ambientcg.
Si algo de ahí hace falta, se baja el zip desde la compu y se sube al chat (o se busca un espejo en GitHub o npm).

## Dónde buscar antes de dibujar desde cero

**Gráficos y modelos gratis (revisa siempre la licencia de cada paquete):**
- **Kenney.nl**: miles de sprites 2D y modelos 3D low-poly (personajes, coches, cohetes, ciudades, pueblos). Licencia CC0: uso comercial sin dar crédito.
- **Open Peeps** (openpeeps.com): personitas dibujadas a mano, combinables por partes. CC0.
- **Humaaans**: personas por partes (cuerpo, pose, ropa). Revisa la licencia.
- **game-icons.net**: miles de íconos de objetos. CC BY 3.0 (hay que dar crédito).
- **OpenMoji / Twemoji**: emojis vectoriales como objetos simples. Revisa la licencia.
- **LottieFiles**: animaciones listas (efectos, personajes). El repo ya tiene `components/LottieElement.tsx` para usarlas.
- **Poly Pizza / Quaternius**: modelos 3D low-poly gratis para la fase 3 (`@remotion/three`).

**Código de Remotion ya hecho:**
- `remotion-dev/skills` y los ejemplos oficiales de Remotion (`remotion.dev/showcase`).
- `Vincentwei1021/anything2explainer`: explicadores con capítulos y barra de progreso.
- `digitalsamba/claude-code-video-toolkit`: plantillas de shorts verticales.
- Cualquier repo de GitHub con `remotion` + `motion graphics`, `explainer`, `shorts`. Revisa la licencia (MIT o Apache se pueden adaptar).

**Si viste algo en YouTube o TikTok:** busca si el creador publica su repo o sus assets. Si no, se toma como referencia de estilo y se construye una versión propia: nunca se copian personajes con marca (Roblox, Disney, etc.).

## Reglas para que una pieza nueva funcione con la fábrica

1. Recibe siempre `duracionFrames` y `cuenta` (para colores con `getTema(cuenta)`).
2. Se anima sola con `useCurrentFrame()`; nada de `Math.random()` sin semilla (cada frame debe salir igual siempre).
3. Formato vertical 1080×1920. Deja libre la franja de subtítulos (y≈1430) o define `subtitulosY` en su ficha.
4. Su ficha (`catalogo/<tipo>/<Id>.json`) explica en español **qué hace** y **cuándo usarla**: la IA solo la usará bien si la ficha es clara.
