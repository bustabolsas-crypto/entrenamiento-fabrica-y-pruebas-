# Receta: estilo "basico" (Datos y marca)

Para quién: la IA (gratis o agente) cuando escribe un guion con este estilo.

- Usa piezas de plantillas del catálogo (ver catalogo/_indice.json).
- Ritmo: una idea por escena, 2 a 4 segundos cada una.
- Marca con *asteriscos* la palabra o frase clave de cada escena: sale destacada en los subtítulos
  y la voz no lee los asteriscos.
- Efectos de sonido: puedes pedirlos en una escena con
  "sfx": [{ "efecto": "golpe", "palabra": "renunció" }] (suena cuando la voz dice esa palabra)
  o { "efecto": "pop", "en": 0.5 } (medio segundo después de que empieza la escena).
  Efectos: whoosh, whoosh-corto, pop, click, golpe, impacto, ding, exito, error, tecleo,
  subida, sello, corte, monedas, latido. golpe, impacto y sello también sacuden la cámara.
- Opcional por escena: "transicion" (corte, deslizar, subir, zoom, desenfoque, barrido, destello)
  y "camara" (fija, empuje, alejar, paneo-izq, paneo-der, flotar). Si no se ponen, el estilo los elige.
