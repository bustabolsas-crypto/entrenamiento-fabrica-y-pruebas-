# Retos
Juegos cortos que obligan a participar (referencias: 'Responde MAL', 'Snake 60', 'bite force ranked', cerilla.es).

## Orden obligatorio (notas de Marcelo, 11 dic 2026)
1. **Gancho (2-3 s)**: la regla en una frase que pica. "Si respondes bien… pierdes." Nada de "hola" ni presentación.
2. **Explicación con calma (8-10 s)**: cómo se juega CON UN EJEMPLO resuelto en pantalla (respuesta correcta tachada, respuesta buena del juego en verde).
3. **El reto**: dificultad que sube (nivel 1 → 3), tablero fijo (nivel, 01/06, puntitos).
4. **Cierre que pide algo**: "Comenta tu número del 0 al 6", "comenta el número del vaso".

## Reglas de ritmo (error real, v1: muy rápido y la voz decía lo obvio)
- La voz SOLO lee la pregunta. Nunca "di otro color": eso ya es la regla y estorba.
- La bomba corre DESPUÉS de leer la pregunta, en silencio con tic-tac (`duracionMinima` = lectura + segundos + cola; sfx con `desdeFinal`).
- Tiempo para pensar: 5 s → 4 s → 3 s (shorts de quiz usan 3-5 s por pregunta). Menos de 3 s no da tiempo de pensar.
- Cada pregunta termina con un momento de revelación distinto (tachado + ejemplo ✓, o ¡BOOM!).
- 6 preguntas (2 por nivel), ~50-60 s en total.
- Generador: `responde_mal()` en el script de lotes (ver `guiones/pruebas/retos/responde-mal-v2.json`).

## Otros
- Datos de medidores siempre con fuente.
- Sigue la bolita: falta mostrar dónde quedó al final y que los vasos no se encimen.

## Juego de los vasos (sin IA: `npm run retos -- vasos --formato niveles|cincuenta|clasico --cantidad N [--idioma en]`)
- `VasosArriba`: vista desde arriba, de 3 a 50 vasos; varios pares de vecinos se mueven a la vez. `SigueElVaso`: 3 vasos de lado.
- niveles = 3 de lado → 12 desde arriba → 50 desde arriba. Cada ronda: mezcla en silencio → números quietos (pausa) → se levanta.
- Cada video sale con semilla distinta: nunca dos iguales.

## Vasos (notas de Marcelo, 12 dic): SIN explicación
- Arranca directo: "Sigue la pelota. Nivel fácil." → "Ahí empieza lo bueno: doce vasos." → "Nivel imposible: cincuenta vasos." → "¿En qué nivel perdiste?".
- Rápido: 0.55-0.6 s por cambio, pausa de 2.5-3 s con números. ~40 s el video.
- Voz en inglés: nativas (aria, guy), no las multilingües (andrew/brian sonaban con acento).
