# Receta: estilo "mundo" (Mundo ilustrado con cámara)

Historias de lugares: ciudades bajo tierra, minas, pueblos, misterios. La cámara es la que cuenta la historia.

- Usa MundoCorte en varias escenas seguidas con el MISMO mundo (mismos niveles, casas, cielo) y cambia solo la `camara`:
  primero cerca (zoom 2 a 3) en un detalle, luego alejándose para revelar lo enorme (zoom 0.4 a 0.6).
- Coordenadas: x de 0 a 1080; y = 900 es la superficie; cada piso bajo tierra son 150 más.
- `rotulo` para cifras grandes ("18 PISOS", "20,000 personas") en el momento justo (`en`).
- `contadorPisos` cuando la cámara baja piso por piso.
- Alterna con EscenaPersonajes (look cartoon) para los personajes de la historia.
- La cámara ya se mueve sola: no uses transiciones llamativas.
- Construye la ciudad poco a poco: en cada escena usa `nivelesDesde` y `nivelesHasta` (ej. 0→1, 1→6, 6→14) para que
  los cuartos y túneles aparezcan conforme avanza la historia; en el remate muestra todo.
