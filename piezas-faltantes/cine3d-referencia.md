# Cine 3D: qué falta para la calidad de la referencia ("Villain Jr", estilo bloques, 2:14)

Revisor (2026-11-25): nuestro video de cachorros 30/100, la referencia 80/100.

## Errores de nuestro video
- Mamá "acostada" = pose de pie girada (patas tiesas). Cambia de pose sin transición.
- El cachorro atraviesa a la mamá (14 s) y nunca pasa por debajo del palo.
- Nadie come, mama ni toma agua: solo meten la cabeza al plato.
- Tomas de 4-7 s; mucho piso blanco vacío; la flecha no señala el palo.

## Herramientas que hay que construir (en orden de impacto)
1. Animaciones de animales: acostarse (de lado), mamar, comer (cabeza que baja y sube), beber (lengua), olfatear, sentarse, respirar y parpadear.
2. Colisiones entre personajes (cápsulas) y revisión automática: si dos cuerpos se cruzan en un cuadro, el render falla.
3. Rutas con "pasar por debajo de" (el hueco bajo el palo) y "pegarse a" (mamar).
4. Director 3D: cortes cada 1.5-2.5 s, 3-4 tomas por escena (general, media, primer plano de cara u objeto, sobre el hombro, grúa).
5. Personajes de bloques propios con caras 2D que cambian de expresión (para historias tipo la referencia).
6. Muchos escenarios llenos: salón, cafetería, recámara, cárcel, tele de noticias, escenario de noche con ciudad iluminada, parque.
7. Luz con ambiente: lámpara cálida, noche, brillos y partículas; cambiar la luz entre "día 1" y "semana 3".
8. Texto dentro del mundo: tele, carteles, notas, mapas, letreros pegados a los objetos.
9. Multitudes (extras) y personajes que se tocan sin atravesarse (saludo, abrazo).
10. Subtítulos de 1-3 palabras con color por frase y rótulos grandes ("DÍA 1").
