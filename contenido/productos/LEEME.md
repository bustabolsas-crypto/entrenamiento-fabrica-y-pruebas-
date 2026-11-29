# Productos para anuncios

Una carpeta por producto: `contenido/productos/<id>/` con las fotos y `producto.json`.

1. `npm run producto -- nuevo mi-producto` crea la carpeta con una ficha para llenar.
2. Pon las fotos (el producto solo, buena luz; el fondo se quita solo con rembg).
3. `npm run producto -- mi-producto` recorta las fotos y hace `cuadricula-foto-1.png` para elegir puntos.
4. Llena `x` y `y` (de 0 a 1) de cada beneficio y detalle viendo la cuadrícula.
5. `npm run producto -- mi-producto --guiones 10` deja 10 anuncios distintos en `guiones/pendientes/`.
6. `npm run lote -- --revisar` (hojas) y luego `npm run lote`.

## La ficha
- `nombre`, `precio` (obligatorios), `precioAntes` (solo si es real).
- `beneficios`: de 2 a 4, máximo 5 palabras cada uno. `dicho` = cómo lo dice la voz (números en letra).
- `problema` + `solucion`: activan la escena SIN / CON (la voz). `sinCorto` / `conCorto`: 1-2 palabras que se ven en pantalla.
- En pantalla, 1-2 palabras por beneficio ("24 h frío"); la frase completa va en `dicho`.
- `ganchos`: frases para los primeros 3 segundos (máx 13 palabras). Cada guion usa otro.
- `detalles`: acercamientos a una parte de la foto.
- `acento`, `fondo`: colores de la marca.

**Prohibido:** reseñas, testimonios, "miles de clientes", cifras o comparaciones que no puedas probar.
El precio de antes solo si de verdad se vendía a ese precio (si no, es publicidad engañosa).
