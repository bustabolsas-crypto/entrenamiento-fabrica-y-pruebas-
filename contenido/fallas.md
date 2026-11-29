# Fallas reales y qué las detiene ahora

Cada fila es un error que ya pasó en un video de verdad. Antes de arreglar un video, agrega su fila aquí
y, si se puede medir, una regla en `fabrica/agencia/reglas.js` (o un arreglo en `director-auto.js`).
Lo que no se puede medir va como lección fija en `contenido/lecciones.json`.

| Falla | Video | Qué la detiene |
|---|---|---|
| Una pieza quieta 7 s mientras la voz sigue | Derinkuyu, 2026-11-24 | `escena-larga` (reglas) + el director automático parte la escena en tomas de 2-4 s |
| El video habla de un lugar y nunca lo muestra (todo texto) | Derinkuyu | `mucho-texto` y `poca-imagen` (reglas) + lección fija + piezas de historia en todos los estilos |
| El texto en pantalla repite la frase de la voz | Derinkuyu | `texto-repite-voz` (reglas) + el director automático lo recorta a palabras clave |
| Subtítulos chiquitos que no se leen | Derinkuyu | estilo `minimal` más grande (64 px, máx. 4 palabras) |
| Un número solo en pantalla (85 metros) sin mostrar qué es | Derinkuyu | crítico: "¿muestra lo que dice?" + lección fija |
| El estilo no dejaba usar las piezas que muestran la historia | Derinkuyu | `PIEZAS_UNIVERSALES` en `fabrica/lib/elegir.js` |
| Personaje 2D congelado con los brazos abiertos | Derinkuyu | `Persona` siempre se mece un poco |
| Ícono que no existe (abanico) sale vacío | Derinkuyu | `icono-inexistente` (reglas) + el director automático prueba con el texto o lo quita |
| La IA inventa efectos de sonido que no existen (tambor) | prueba de la agencia | `sfx-inexistente` (reglas) + el director automático lo cambia por uno parecido |
| En MundoCorte la ciudad queda chiquita en medio de tierra vacía | prueba de la agencia | la cámara por defecto encuadra solo los pisos visibles |
| Probé piezas solo con guiones escritos a mano y dije "listo" | Derinkuyu | toda pieza o cambio se prueba con un guion de la agencia (no hecho a mano) antes de entregar |
| La misma pieza en 5 de 14 escenas; 7 s seguidos de la misma imagen | Derinkuyu con agencia, 2026-11-25 (revisor independiente) | `pieza-dominante` y `repetida` (reglas) + regla 6 del director |
| La voz dice "28 pisos" y la pantalla dibuja 18 | Derinkuyu con agencia | `cifra-contradice` (reglas) |
| El rótulo sale 1-2 s después de que la voz dijo la palabra | Derinkuyu con agencia | el director automático alinea `rotulo.en` con la palabra |
| Una acción (tirar una pared, una invasión, cerrar una puerta) se resuelve con gente parada o un ícono | Derinkuyu con agencia | crítico: pregunta "accion" + `MundoCorte.puerta` y `MundoCorte.ventilacion` nuevas |
| 10 s seguidos casi sin movimiento (texto, ícono suelto, personas paradas) | Derinkuyu con agencia | `valle-quieto` (reglas) |
| Texto corto en pantalla igual a la voz ("Solo desde adentro") | Derinkuyu con agencia | `texto-repite-voz` ahora revisa textos cortos |
| Textos de 20-38 px (contador de pisos, etiquetas, subtítulos de portada) | Derinkuyu con agencia | contador "PISO n" de 68 px, etiquetas de 60 px, texto secundario mínimo 52 px |
| Pose "sorpresa" se quedaba con los brazos en T toda la escena | Derinkuyu con agencia | ahora es un gesto: brinca, sube los brazos y los baja |
| "Asustado" parecía sonriendo | Derinkuyu con agencia | boca en "o" y cejas hacia arriba, tiembla un poco |
| 2026-11-25 | La regla de variedad castigaba un solo escenario 3D con cámaras distintas (justo lo que hacen los mejores videos de caricatura 3D). | reglas.js: en Mundo3D/MundoIso/Recorrido cada cámara cuenta como toma distinta. |
| El 3D de three.js no tiene piso ni paredes de verdad: el perrito atravesaba la caja | prueba caricatura 3D | Cine 3D en Blender: mapa de paso (A*) para caminar rodeando, piso real y físicas |
| Animaciones de Quaternius "explotaban" en Blender (palitos raros) | Cine 3D | importar con guess_original_bind_pose=False y hornear la mezcla de animaciones cuadro por cuadro |
| Paredes con el centro en el origen: chocaban cosas en el aire | Cine 3D | transform_apply sin mover el origen + copias de choque para muebles |
| La IA (y yo) confundíamos hacia dónde es "z" | Cine 3D | lugares con nombre por escenario ("ir": "tazones") |
| Tema de mapas/rutas sin mostrar el mapa (video de aviones) | video viejo de aviones | el crítico ya revisa "muestra"; en la receta: si el tema es de rutas o lugares, sale el mapa |
| Revisor: 35/100 en la primera prueba de Cine 3D (sin gancho, el palo no se veía, cachorros como adultos encogidos, cámaras quietas, cuadro negro entre escenas, subtítulos ilegibles sobre blanco, perros encimados) | Cine 3D perritos | guion con gancho y flecha; `cachorro: true` (cabeza grande); cámaras con más recorrido; clip +24 cuadros; subtítulos karaoke con contorno; nadie empieza encimado y se rodean al caminar; la cámara busca un ángulo sin estorbos |
| El cachorro atravesaba la tablita de la entrada (si no hay camino, se iba derecho) | Cine 3D perritos (lo vio el dueño) | A* nunca va derecho: llega lo más cerca posible; lo bajito (≤70% de su altura) se brinca con un arco |
| Referencia "tubos en zigzag" (caricatura 2D): estábamos al ~30% (personajes sin objetos ni accesorios, fondos planos, cortes cada 4-6 s, sin acercamientos, sin onomatopeyas) | análisis 2026-11-25 | Persona con `sostiene`, casco/careta/mandil/bigote/corbata y poses sostener/levantar; lugares 2D (campo, pueblo, ciudad, salón, cocina, playa, noche); `palabrasPorToma` en el estilo; tomas B = acercamiento a la cara; onomatopeyas solas con ding/golpe/boing; reglas cuentan encuadres como tomas distintas |
| Caricatura 2D (vías del tren): revisor 38 → 55 → 64. Cada toma se oscurecía al final, acercamientos al personaje equivocado, franjas negras al mover la cámara, objetos tapando caras, tren encima de subtítulos, toma abierta con mucho cielo | prueba caricatura-vias | sin desvanecido en EscenaPersonajes/DiagramaCenital; acercamientos en orden de aparición + "enfocar"; tope de movimiento; objetos a un lado; vías con huecos/torcida y tren que llega; toma abierta inclinada |
| GitHub Cine 3D: la última compu no encontró las escenas ya hechas (la voz duró unos cuadros distinto) y buscó Blender | GitHub 2026-11-25 | la caché del clip ya no depende de la duración; sirve si alcanza (±20 cuadros) |
| La agencia no le pasaba el estilo al director automático: los videos de caricatura salían sin los cortes rápidos (10 tomas en vez de 15) | prueba agencia "pan" 2026-11-25 | `dirigir({ ...guion, estilo })` en agencia/index.js |
| 23 piezas se oscurecían al final de cada toma (plantillas viejas, looks, pizarrón, noticias, iso, mundo, cómic) | revisor caricatura 64 | sin desvanecido: el corte lo hace Escena |
| Plano medio cortaba a la mitad al vecino; el que camina se salía del acercamiento o atravesaba a otro; el pan en la mano se salía del cuadro o tapaba la cara del vecino; al levantar algo el brazo cruzaba la cara | prueba agencia "pan" | director: toma que incluye o deja fuera al vecino (y si no se puede, acercamiento a la cara); en acercamientos camina en su lugar; EscenaPersonajes acomoda a cada quien (orilla, vecino, camino); objeto levantado a un lado de la cabeza |
| Dato con 1,000,000,000 se salía de la pantalla; Dato, TextoCinetico y Objetos salían oscuros en un video de caricatura | prueba agencia "pan" | tamaño según el número final; look `cartoon` (cielo, sol, nubes y pasto) |
| Onomatopeya encima del globo de diálogo; cocina 2D con solo 2 rectángulos; visera de la gorra parecía cuchillo | prueba agencia "pan" | onomatopeya arriba del globo; cocina con ventana, alacenas, estufa con vapor, horno y refri; visera de frente |
| Cada render dejaba un paquete de ~300 MB en la carpeta temporal (118 llenaron el disco) | sandbox 2026-11-25 | producir.js lo borra al terminar |
| Revisor 58/100 (pan): el gancho pregunta por los agujeritos y nunca se ven; 8 s seguidos sin personajes; pan suave y duro con el mismo dibujo; sin CTA; acciones que dice la voz no se ven; globos de 46 px; subtítulo entraba desvanecido | prueba agencia "pan" 2026-11-25 | reglas `gancho-no-se-ve`, `sin-personajes`, `sin-cta`; receta de caricatura (mostrar acciones, estados opuestos); `sostiene.estado` nuevo/viejo; expresión `dormido`; dibujos propios (`pan-partido`, `masa`); globos de 58 px; subtítulo entra sin desvanecer; VinetaComic ya no se parte en tomas repetidas |
| Revisor 62/100 (pan v2): brazo de `saludar` y `levantar` cruzaba la cara; VinetaComic tardaba en llenar, letra cursiva de 40 px y otro diseño de personaje; Dato con aro fantasma; franja oscura en la transición con desenfoque; música con intro bajita de ~8 s (gancho en silencio); whoosh muy fuerte; `texto-repite-voz` no veía "texto" corto; no había pieza para un proceso (la masa que crece) | prueba agencia "pan" v2 | brazos hacia afuera del hombro; viñetas en el 1er segundo, letra de palo 54-58 px, Persona cartoon; sin aro; escala durante la transición; la música empieza donde ya suena fuerte (se mide con ffmpeg); whoosh a la mitad; regla revisa `texto`; Objetos con `efecto` crece/burbujas/vapor/brilla; caricatura corta cada 6 palabras |
| Revisor 60/100 (pan v3): franja oscura al deslizar (la toma entraba 260 px corrida); onomatopeya chica y encima de cabezas; etiqueta encima de la gorra en acercamientos; íconos emoji sin contorno junto a dibujos con contorno. Faltan piezas: la levadura como personajito, acción meter al horno, recámara/acostarse; director: "uno… y otro…" debería ser dos acercamientos | prueba agencia "pan" v3 | deslizar 60 px + escala que tapa la orilla; onomatopeya de 72 y arriba de las cabezas; en acercamientos las etiquetas suben; contorno negro a íconos en mano y en Objetos cartoon. Pendiente: piezas que faltan (ver piezas-faltantes) |
| Revisor 64/100 (pan v4): personajes subían 300 px al entrar en cada corte; subtítulos de 5 palabras en dos renglones | prueba agencia "pan" v4 | entrada de 40 px; frase enfatizada solo +1 palabra |
| Usuario (pan): calva entre los picos del pelo; en la cocina parecía flotar (pies en la orilla de la barra); gorra chiquita encima del pelo; campo muy simple. Revisor 60 (pan v5): gancho sin cara, sin close-ups de reacción, Objetos deja mucho cielo vacío, BOING se sale del cuadro | prueba agencia "pan" v5 | picos arrancan arriba de la cabeza; barra y piso más arriba; gorra que tapa el pelo con botón y visera; campo con montañas, árboles, granero, cerca y arbustos; recámara con cama (`acostado`); acción `hornear`; pieza Microbios (levaduras, bacterias, virus, células); director: "uno… y otro…" = un acercamiento a cada quien; guionista y crítico piden explicar el porqué |
| Revisor 60 (pan v5): gancho sin cara; acercamientos de cuerpo entero (sin reacción en la cara); Objetos chico en mucho cielo; BOING cortado; mano que no agarra; burla sin risa | prueba agencia "pan" v5 | primer plano ×2 y medio ×1.45 a la altura real de la cara; si trae algo en la mano, toma media hacia el objeto; Objetos de 760 px en caricatura; onomatopeya cabe completa y no va sobre caras; la mano se dibuja encima del objeto; expresión `riendo` con JA JA; `estado: viejo` en Objetos para comparar lado a lado; el guion puede pedir `encuadre` |
| Cine 3D (cachorros) contra la referencia "Villain Jr": 30 vs 80. Cachorro atraviesa a la mamá, nunca pasa bajo el palo, nadie come ni bebe, mamá acostada = pose de pie girada, tomas de 4-7 s | revisor 2026-11-25 | ver piezas-faltantes/cine3d-referencia.md |
| Revisor 55 (pan v6): la acción hornear se partía en tomas y no se veía; personajes chicos con mucho piso; versus chico y con un pan entero contra una rebanada; dos lupas seguidas iguales | prueba agencia "pan" v6 | hornear/acostado no se parten; personajes 1.25/1.05/0.95; versus de 470 px; dibujo propio `rebanada-lisa`; regla `misma-toma` |
| Revisor 66 (pan v7): hornear apuntaba a la olla; la mano en medio del objeto parecía mancha; toma A y B con el mismo encuadre; onomatopeya sobre el objeto del versus; con `celebrar` el objeto se escondía; en toma media el que traía algo quedaba cortado | prueba agencia "pan" v7 | hornear con brazo hacia abajo; la mano agarra el objeto por la orilla; el encuadre del guion solo en la 1a toma; onomatopeya a un lado del versus; celebrar levanta el objeto a un lado; el director hace la misma cuenta que EscenaPersonajes |
| Revisor 55 (pan v8): "JA JA" cortados en las orillas; VS cortado; tapete de la recámara detrás de los subtítulos; cubitos de azúcar casi invisibles | prueba agencia "pan" v8 | JA arriba de la cabeza; VS más adentro; sin tapete; cubitos más grandes |
| Cine 3D: el cachorro atravesaba a la mamá (los demás contaban como un círculo chico) y no podía pasar bajo el palo (el palo no contaba y estaba muy bajo) | cachorros-palo | quien está quieto estorba con todo su largo; lo que está arriba de la cabeza de quien camina no estorba (pasa por debajo); riel a 20 cm y sólido; lugar `debajo_riel` |
| Clip de stream termina con ~1 s congelado y en silencio (la cola final de 1 s pasaba del pedazo de la fuente) | momento-30-1tv0 | `guion.js`: sin COLA_FINAL con `vozPropia`; `cli.js` deja 0.4 s de margen al final |
| Pedazos de 10 s del stream repetían 2–3 cuadros en cada costura (`-reset_timestamps` + concat demuxer) | momento-30-1tv0 | `vigilante.js`: pedazos con tiempo continuo y unión `concat:` byte a byte; revisar con `freezedetect=n=0.001:d=0.06` |
| Audio de clips a -28 LUFS (muy bajo para TikTok) | momento-30-1tv0 | `producir.js`: `loudnorm I=-14` al final en clips |
| ClipJuego "relleno" con zoom 1.32× tapaba la cámara del streamer en la esquina; barra de avance abajo (la tapa TikTok) | momento-30-1tv0 | `ClipJuego.tsx`: 1.1× y barra arriba |
| ClipJuego "relleno" todavía acercaba el video (1.1× y acercamiento lento) y cortaba HUD/facecam; barra de avance en y=0 queda bajo el notch | momento-31-wo70 | Video principal a 1080 de ancho sin acercamiento lento (solo el golpe breve); el acercamiento solo en el fondo borroso; barra justo debajo del video |
| Clip de campaña: el aviso #ad se apagaba a los 4 s y la descripción no traía #ad; gancho invisible en el cuadro 0 (portada) | he-wanted-to-quit-on-day-one-1biq | ClipJuego: aviso fijo todo el clip y gancho visible desde el cuadro 0; `cli.js` agrega #ad a la descripción si la cuenta tiene `campana.aviso` |
| Cine 3D (cachorros): perros importados tiesos (acostado = pose de muerto), cachorros escondidos bajo las patas de la mamá, tomas generales tapadas por la pared de la caja, acercamientos de espaldas o con la cara fuera del cuadro, corazones de lado como rebanadas, colores fríos y lavados | cine3d-pulir | personajes de bloques propios (`bloques.py`) con carita; `junto` pega a los cachorros a la panza (patas abiertas); director 3D con cortes cada ~2 s; la cámara sube si algo tapa y en `detalle`/`seguir` el ángulo es relativo a la cara y apunta a la cabeza; corazones miran a la cámara; lavandería cálida y sombras moradas-cálidas |
| Revisor 48 (cachorros v2): el pago no se veía (el cachorro solo, sin la mamá ni el palo encima); "aplastar" sin peligro a la vista; mamar visto de frente parecía mamá de pie con patas extra; tazón gigante borroso en primer plano; corazones enormes y cortados; cola parada como palito suelto | cachorros-palo 1dsu | guion: la mamá se acuesta contra el palo con el cachorro ahí (sorpresa + flecha) y el pago es un acercamiento al cachorro debajo del palo; mamar con toma cenital y acercamiento por el lado de la panza; la cámara busca un ángulo sin nada enfrente (cabeza y patas); corazones y flecha del tamaño de quien los lleva; la cámara solo sube si a la mayoría no se les ve; cola estirada al acostarse; sol más alto |
| Revisor 66 (olvido v1-v2, caricatura 2D con guion nuevo): la puerta de la historia nunca salía ("¡Fuiste tú, puerta!" señalando la nada); el acercamiento al que señala dejaba fuera lo que señala; globo con el remate antes que la voz; "SE QUEDÓ ATRÁS" repetía la voz y no se detectó (rótulo de Objetos); `pensar` parecía saludo y `sorprendido` se leía como feliz; el título del versus se encimaba con el objeto; "llaves" no encontraba ícono (plural); recámara siempre de noche junto a una cocina de día | olvido ytc0 / nwyt | `puerta` en EscenaPersonajes (se cruza saliendo del cuadro, se entra por ella, `cierra`); `piensa` (burbuja de pensamiento que puede reventar y dejar "?"); la toma B no se acerca si alguien señala, piensa o hay puerta; regla `no-muestra-objeto` (dice "puerta" sin puerta) y `texto-repite-voz` también en rótulos de Objetos y globos; `pensar` con la mano en la barbilla y "?"; boca en "O" para sorprendido; versus con título baja; íconos en plural buscan el singular; `hora: "dia"` en la recámara |
| Revisor 64-66 (olvido v3-v5): toma B igual a la A cuando no se acercaba; burbuja/globo cortados arriba en el acercamiento; cara sonriendo al decir "…y nada"; el que cruza la puerta salía del cuadro y la toma quedaba vacía. PENDIENTE: la hoja de la puerta se ve "encima" del personaje de palito (se ve a través de su cuerpo delgado) y la puerta que se cierra con él todavía adentro; los diagramas de Objetos (capítulos, llave "se queda atrás") se ven como diapositiva | olvido 2qja | la toma B con puerta/señalar/burbuja es plano medio centrado en el personaje (y sube si hay burbuja o globo); el globo sale en la toma B; burbuja casi encima de la cabeza y desde el cuadro 0; después de reventar, la toma B queda "confundido" con "?"; regla `cara-contradice`; quien camina a la puerta llega al marco con la cara adentro |
| Revisor 72 (olvido zfc4/kid2, PUBLICABLE): la toma B deshacía la acción (la puerta se cerraba con él afuera y en la B volvía a estar abierta con él adentro); toma B con globo cortaba la cara bajo los botones de TikTok; "¡POP!" encima del cuerpo; PENDIENTE: el diagrama de capítulos en Objetos sigue viéndose como diapositiva (4.2 s) | olvido kid2 | con `puerta.cierra` la toma que cierra va al final; la toma B deja la cabeza entre x≈250 y 830 de la pantalla; subtítulos de caricatura en y 1500 |
| Revisor ~58 (cachorros, hoja 2say): el palo no se distinguía de la caja; flecha apuntando a la orilla de la pared; peligro con el cachorro de 20 px; la escena del pago empezaba con la misma toma que la anterior; "explorar todo el cuarto" sin cuarto; c1 parado dentro del tazón; acercamiento de espaldas al que come | cachorros 2say | riel rojo; flecha a la altura del palo; acercamiento a la sorpresa en "aplastar"; pago en una sola toma pegada al cachorro; explorar con toma general (caja, lavadora) y luego seguir de lejos; c1 junto al agua; el que come se ve de lado (la cámara usa hacia dónde mira al final de la toma); cara "normal" de los bloques ya no parece enojada |
| Noticia con datos que no están en las fuentes ("el maletín sirve para autorizar un ataque") y una cifra inventada en un Medidor (92) | noticias tres-potencias 2g18 | `fabrica/noticias/verificar.js`: toda cifra (voz o props) debe estar en una fuente y toda afirmación debe venir de una frase con `fuente` > 0; el director corrige y si no, el guion se va a en-espera |
| Noticia que junta dos fuentes como el mismo hecho ("en esa cumbre" = APEC) sin que ninguna lo diga; cierre con pregunta sin respuesta ("¿Qué se acordó?") | noticias tres-potencias 2g18 | guionista y crítico reciben las fuentes y la regla; `problemasNoticia` marca un cierre con pregunta |
| UltimaHora: titular letra por letra y barra que entraba desde cero (gancho invisible en el cuadro 0); transición "destello" lavaba los subtítulos; etiquetas de 24 px | noticias tres-potencias 2g18 | titular completo desde el cuadro 0 con golpe de escala; sin "destello" en el estilo noticias; Etiqueta a 36 px, cinta a 48 px |
| UltimaHora: el golpe de escala por palabra encimaba el titular en el cuadro 0; FuenteNoticia decía "CONFIRMADO EN 2 MEDIOS" aunque cada medio reportaba un hecho distinto; gancho sin el dato más fuerte | noticias trump-xi-putin se3w | golpe de escala al bloque completo; sello por defecto "N MEDIOS · CON FECHA"; el dato más llamativo de las fuentes va en la frase 1 |
| Gancho de noticia con titular vago ("A la vista") e ícono genérico; dos fuentes amarradas con "el mismo día"; links a portadas o páginas de fecha | noticias maletin-nuclear qjrf/e3fl | `verificar.js`: titular de UltimaHora con la palabra clave de la frase 1, regla `fuentesJuntas` (conectores entre fuentes distintas); `buscar.js` tira links de portada; UltimaHora con `icono` + `insignia` |
| Noticia corta: fuentes + CTA ocupan ~50% del video; etiqueta de persona ("Oficial militar") pegada a un objeto | noticias maletin-nuclear 74bj | pendiente: regla de cierre ≤35% de la duración (juntar fuente y CTA en noticias cortas); en Objetos el texto nombra al ícono que acompaña |
| YouTube horizontal: la compu mató el render (sin memoria) con 4 clips de video; rótulo de título abajo chocaba con los subtítulos y se partía en 2 líneas; miniatura salía con subtítulos (renderStill no cambia props de una composición ya elegida); capítulo #4 se perdía por una intro de menos de 10 s; cortinilla con subtítulos que repiten "Número 4" | clips top horizontal 31k9/mva5 | caché de video limitada (`VIDEO_CACHE_MB`); rótulo arriba; miniatura con pieza propia `MiniaturaYT` y composición elegida otra vez; el primer capítulo toma el 0:00; ficha `sinSubtitulos` |
| YouTube horizontal (revisor 60/100): cortinillas "#4 LUGAR 4" sobre negro; cierre de 2 s con CTA de TikTok sobre el mismo pedazo del #1, sin lugar para la pantalla final; rótulo chico arriba que repite el título de YouTube; barra de avance bajo la de YouTube | clips top horizontal mva5 | `reglas.js` regla 12 (`sin-pantalla-final`, `capitulo-sin-nombre`, `clip-repetido`); pieza `FinalYT` de 10 s con huecos para la pantalla final; cortinilla con el clip borroso de fondo y nombre del momento pedido a la IA; sin rótulo ni barra en horizontal; miniatura con cuadro sacado con ffmpeg y aviso si sale lisa |
| Monito: cejas al revés (triste, preocupado y nervioso se leían enojados); textos al 55-70% del tamaño de la referencia; la voz nombraba cajeros, tarjetas y puerta que no salían; lista encima de la cabeza del segundo personaje; la calle de la tarde igual que la de día | monitos dinero f50w (revisor 55/100 vs. referencia) | rotación de ceja invertida; tamaños mínimos en horizontal (etiqueta 36, título 68, lista 56, marcas 48, letrero 78 con fondo oscuro); `no-muestra-objeto` revisa EscenaMonitos; la lista se va a la derecha del último personaje o arriba; luz cálida en fondos "-tarde" |
| Fondos fijos de Blender: cuartos sin techo (se veía cielo gris) y de noche todo negro; calle de noche igual que de día | fondos-yt | `fondo.py` cierra el cuarto (techo, paredes, luz de plafón) y sube las lámparas de noche; afuera de noche el cielo baja a 0.06 |

## 2026-11-27 · Curso (lecciones en diapositivas)
- Diapositivas que solo dicen "corre esto" sin enseñar el resultado: el alumno no sabe si le salió. Cada paso con comando debe mostrar qué sale (imagen o video del resultado).
- Comandos largos partidos a media palabra en la terminal angosta: si una línea pasa de 30 caracteres, la terminal va a todo lo ancho (`terminalAncha`).
- Requisitos incompletos (faltaba Python): todo lo que pide `npm run preparar` debe estar en la lección de instalación.
- Instrucciones que se contradicen (Descargas vs Documentos): una sola ruta en texto, voz y comando.
- Portada mostraba solo el primer punto: ahora muestra todos.
- Diapositivas con imagen al lado y 5 renglones (o mucho texto) se salen de la pantalla. `armar-curso` ahora avisa: máx 4 renglones y ~280 letras con panel al lado.
- Las rayas `--` se veían como una sola raya larga en la terminal (ligaduras de la fuente): ya se apagan.
- JSON en la terminal llevaba `$` en cada línea como si fueran comandos: ahora sin `$`.
- "Así se ve" con un video que no era el del ejemplo: el alumno debe ver el mismo video que va a hacer, para comparar.
- El kit no traía config/voces.json: "dalia-rapida" no se traducía a la voz de Microsoft y TODO salía con la voz de respaldo. armar-kit ya lo copia. (Lo encontró probar el kit desde cero, como un comprador.)
- Curso, estilo nuevo (revisión 62 → 74 → 80): zoom que corta la ventana, pantallas quietas >6 s, sin tecleo real ni puntero, video corto que se congela, audio bajo (-23 LUFS). Arreglado en Pantalla: visor con límite de zoom, se abre entre marcas, puntero antes del recuadro, video en bucle, curso nivelado a -14 LUFS, pausa 0.7 s y voz jorge-maestro (-8%).
- Curso (estilo suizo, revisión 66): el prompt de la terminal no cambiaba después de `cd` (ahora sigue al cd); una marca citaba un número que no se veía ("de 48 a 94"); nota OJO más chica que los puntos; emojis ❌✅ rompían el estilo; lecciones que enseñan "si la voz lo dice, se ve" sin imagen.
- Kit: ejemplos que no pasaban sus propias reglas (eran pruebas de piezas): ahora armar-kit los manda a guiones/demos-de-piezas/.
- Kit: un JSON mal escrito soltaba la pila de errores de Node: ahora leer-guion explica la línea y la causa en español.

## 2026-11-28 · Anuncios de producto
- La regla de cierre no reconocía "pídelo / cómpralo / link" como llamada a la acción → agregado en `reglas.js`.
- La regla de variedad contaba 5 escenas de `Producto` como una sola pieza → cada modo cuenta como toma distinta.
- rembg por defecto baja un modelo de 1 GB y truena en compus chicas → usamos `isnet-general-use` (~170 MB).
- Flechas de beneficios se cruzaban encima del producto → se ordenan de arriba a abajo y cada caja va a la altura de su punto.
- (28 nov) Claude dijo que para los videos-historia hacía falta Gemini: NO. Los guiones los escribe Claude (cola de guiones);
  Gemini es solo respaldo. `npm run producto -- <id> --historias N` ahora arma el encargo para Claude.
- (28 nov) El verificador de noticias solo revisaba cifras con dígitos, pero la regla de la voz es escribirlas con letra
  ("cincuenta y dos mil"): casi ninguna cifra se revisaba. Ahora `numerosEnTexto` también lee números con letra (lib/letras.js).
- (28 nov) Claude no podía escribir noticias por la cola y sus rechazos no se guardaban: ahora hay `noticias/<fecha>.json` en la rama
  y `aprendido/claude.json` con los errores repetidos (ver COLA-GUIONES.md).
- (28 nov) Cursos: gráficas de barras sin unidad ("57" en vez de "−57%", "10000" en vez de "$10,000") mientras el texto de al lado sí
  la traía: se leía como "puntos". Ahora `npm run curso` avisa, y los números de las barras salen con comas.
- (28 nov) Curso cripto: los números de las maquetas no cuadraban entre lecciones (BTC a dos precios distintos; un retiro de $2,000
  después de comprar $500, que se lee como ganancia). Regla para cursos: un solo precio de referencia por moneda en todas las
  maquetas, y un retiro o venta de ejemplo nunca mayor que la compra de ejemplo.
- (28 nov) Curso cripto: "3 UMAs" sin decir cuánto dinero es. Regla: si sale una unidad legal (UMA) en pantalla, va con su cifra en pesos.
- (28 nov) Curso clips: una viñeta decía "puedes usar contenido de otros si le das un giro propio", que se lee como permiso para
  usar contenido ajeno sin pedirlo y contradice la lección de derechos. Regla: en el curso de clips, toda frase sobre usar contenido
  ajeno va con "con permiso". Y las gráficas de línea van con intervalos iguales en el eje.
- (28 nov) Textos fijos en español dentro de las piezas ("¡SUSCRÍBETE!", "RECIBO", "TOTAL A PAGAR", "O", "JA", días de la semana):
  en un video en inglés se habrían colado. Ahora salen de `remotion-app/src/idioma.tsx` y la guardia de idioma (OCR) los atrapa.
- (28 nov) La voz de emergencia de una cuenta en inglés era la mexicana. Ahora es Kokoro en inglés.

## 2026-11-28 · Agencia en inglés (prueba con trampas de español)
- "PISO 11" (contador de MundoCorte) salía en un video en inglés y el OCR dijo "limpio": tesseract no leía letras claras sobre la
  tierra y la regla pedía palabras de 5+ letras. Ahora la pieza usa `useT()` (FLOOR), el OCR lee 3 versiones del cuadro
  (original, solo claros, solo oscuros) y basta una palabra de 4 letras.
- Los hashtags no se revisaban ("datoscuriosos" pasaba): ahora se revisan y se separan las palabras pegadas.
- Valores internos de props anidadas (`cabello: corto`, `cuerpo: grueso`, degradados CSS) se contaban como texto visible: el
  editor nativo los habría "traducido" y roto la pieza. Ahora se leen las opciones de adentro de cada ficha y se ignora el CSS.
- La lista fija de palabras no atrapaba "establo", "metros", "Turquía" sin acento… Ahora hay diccionarios de español e inglés
  (lo que existe en español y no en inglés, se marca). Probado contra 226,000 palabras en inglés: 28 dudosas (jerga de código).
- Cuentas en inglés con la voz "jorge" y el CTA "Síguenos para más" (clips_mrbeast, clips_campanas): producir las habría
  bloqueado o colado español al cerrar. Ahora llevan voces en inglés y `ctaEn`; las compilaciones Top e historias de clips
  escriben en inglés si la cuenta es en inglés.
- La IA puede poner palabras comunes ("que") en `espanolPermitido` para saltarse la guardia: esas nunca se permiten.
- `FichaEspecie` decía "Lám." fijo: ahora sale de `useT()` (Plate).
- (revisor en frío, prueba en inglés) **Pendiente:** MundoCorte, cuando la cámara baja hasta el fondo, deja media pantalla
  de tierra lisa (escenas de "the bottom"). Lo detendría una regla en director-auto.js: la cámara no pasa del último nivel con
  cuartos, o se dibuja algo en el fondo. También aquí: personajes encimados en EscenaPersonajes con 3 caminando al mismo lado.

## 2026-11-28 · Noticias y series en inglés
- El lector de números con letra convertía "3.5 millones" en 1,000,000 (leía "millones" solo) y juntaba "cincuenta y dos mil, mil"
  en uno: ahora una escala sola no cuenta y cada signo corta el número (español e inglés).
- Las páginas de video o "en vivo" pasaban como notas aunque no traen texto para revisar cifras: ahora se descartan.
- Las opciones de las fichas escritas con comas ("verde, rojo, ambar") no se reconocían: `tono: verde` contaba como español en un
  guion en inglés. Ahora se leen comas, " o " y opciones únicas, y también las de otras fichas con la misma prop.
- `LLM_GUARDAR` numeraba mal (contaba también los .prompt.txt): salía 1, 3, 5.
- (revisor en frío, noticia en inglés) El texto fijo "2 OUTLETS · DATED" de FuenteNoticia sonaba traducido: ahora "CONFIRMED BY 2 OUTLETS".
  Sus otras notas (íconos sueltos que no muestran la noticia, texto que repite la voz) son del guion de prueba escrito a mano,
  no del código: con un guion real de la agencia las revisan el crítico y el revisor visual.

## 2026-11-29 · Curso y kit en inglés
- El kit que se vende NO empaquetaba: el registro importaba Diapositiva y Pantalla (piezas del curso) y la carpeta se saltaba.
  Ahora armar-kit las quita del registro y del catálogo. También le faltaba `fabrica/agencia/idiomas/` (prompts.js lo importa).
- "¡POP!" (onomatopeya que agrega el código al planear) salía en videos en inglés y el OCR no vio el ¡: ahora hay
  onomatopeyas en inglés (POP!, BAM!, BOOM!) y producir revisa lo que el plan agrega antes de dibujar.
- Las rutas y nombres de archivo ("guiones/pendientes/x.json", "npm run revisar") contaban como español: son código y ya no se juzgan.
- "Necesitas" (portada de las lecciones) salía en el curso en inglés: el diccionario se saltaba toda palabra con Mayúscula.
  Ahora se juzga si empieza la frase (y en OCR si tiene 7+ letras). Diapositiva usa `useT()` (You need).
- El OCR marcaba "voy" + "mie" de las fachadas de un fondo: ya no cuentan dos palabras cortas, solo palabras de 4+ letras, ñ o signos.
- AppEjemplo (teléfono de los cursos) traía textos de ejemplo fijos en español ("Mensaje al creador", "Mi plan", "NO LO PUEDO CREER"):
  en un curso en inglés salían en pantalla. Ahora mensaje, editor, métricas, plan y el pie usan `useIdioma()`. Faltan las pantallas de bolsa y cripto.
- Revisor del curso de clips en inglés: frases calcadas del español ("always with your name and your link", "review with clues",
  "post at your hours") → reescritas. Pendiente visual: con un título largo el teléfono se corre a la derecha y salta entre diapositivas.
- Curso de cripto en inglés: comillas con el punto afuera ("fees".) al estilo español; en EE. UU. va adentro ("fees."). Arreglado en
  clips-en y cripto-en. Las pantallas de cripto de AppEjemplo (seguridad, billetera, enviar, semilla, retiro, exchange) ya son bilingües (USD, ACH).
- Curso de bolsa en inglés: la compra guiada usaba tickers reales (VOO, AAPL) y se leía como "compra esto". Las compras guiadas
  ahora usan un fondo inventado (SMPL, "Sample Total Market ETF · made-up"); los tickers reales solo aparecen al enseñar el
  buscador, con "not a recommendation". "E*TRADE" en negritas rompía el texto (el * de la marca): va sin negritas.

## Detalles visuales (29 nov)
- AppEjemplo: con poco contenido el teléfono se veía medio vacío y con mucho se cortaba. Ahora mide el contenido y lo escala (0.8–1.3) para llenar la pantalla.
- Diapositiva: un título largo con **resaltado** empujaba el teléfono a la derecha y saltaba entre diapositivas → columna fija (46%) y título que se achica según el resaltado.
  Diapositivas sin visual se veían vacías → número de lección fantasma (contorno) a la derecha. 4 puntos largos se salían → el tamaño de letra baja según el largo.
  Portada con 3 requisitos: los chips brincaban de renglón → chips más chicos y "You need" en su propio renglón. Cierre centrado de verdad.
- MundoCorte: la cámara bajaba más allá del último piso (tierra vacía) y el contador de piso se congelaba → la cámara para en el piso más hondo y el contador sigue a la cámara.
  Subtítulos en y=1560 quedaban bajo la zona segura de TikTok → subtitulosY 1470.
- EscenaPersonajes: 3 personajes caminando al mismo lado se encimaban o caminaban en su lugar → se reparten con separación y avanzan juntos; escala 0.88 para 3.
- Curso en GitHub (29 nov): Microsoft cortó la conexión un momento ("close code 1006") y la lección salió con la voz de respaldo.
  Ahora voz.py reintenta 6 veces con esperas largas, los cursos tienen `sinRespaldo` (fallan en vez de usar la voz mala) y armar-curso
  reintenta al final las lecciones que fallaron.
