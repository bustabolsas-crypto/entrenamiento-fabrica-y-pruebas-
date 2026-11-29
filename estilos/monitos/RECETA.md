# Monitos — YouTube largo "¿qué pasaría si…?"

Referencia: videos de 8 a 10 min con monitos de palito sobre fondos ilustrados. Parece 3D, pero es 2D:
el fondo es UNA imagen fija (Blender, `npm run fondos-yt`) y en los acercamientos se desenfoca como cámara de cine.

**Guion** (`"orientacion": "horizontal"`, `"estilo": "monitos"`):
- Gancho de 1 frase con la pregunta ("¿Qué pasaría si…?") y la promesa ("dentro de 7 días…").
- Capítulos por día: cada día abre con una escena cuya `etiqueta` es "LUNES · 7:00 AM", "MARTES"...
  y se separan con `CapituloYT` si el video es largo (los capítulos van solos a la descripción).
- A la mitad, "¿ES POSIBLE?": datos reales con fuente (nada inventado).
- Termina con `FinalYT` (10 s).
- Escenas de 4 a 7 s. Alterna planos: abierto (ubica), medio (acción), cerca (emoción, fondo borroso).
- Pocas palabras en pantalla: `titulo` (cápsula), `lista` (✕/✓ que se van tachando), `letrero` (2-3 palabras),
  `nombre` del personaje la primera vez que sale. Sin subtítulos.

**Personajes**: el protagonista siempre igual (misma `ropa`) en todo el video. Expresión y pose cambian en cada escena.

**Fondos** (`fondo`): sala, sala-noche, cocina, recamara, recamara-noche, lavanderia, parque, parque-tarde,
calle, calle-tarde, calle-noche, fonda, fonda-noche. Si falta un lugar, se agrega en `fabrica/blender/escenarios.py`
y en `fabrica/fondos-yt.js`. Si un guion pide un fondo que no existe, el guion espera y queda anotado en `piezas-faltantes/Fondo-<id>.md`.
