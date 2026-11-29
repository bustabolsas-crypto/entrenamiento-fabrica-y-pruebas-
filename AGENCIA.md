# La agencia: agentes que hacen y revisan cada video

Antes, una sola llamada a la IA escribía el guion y salía como saliera. El video de Derinkuyu (2026-11-24) salió
quieto, con texto en lugar de imágenes y subtítulos chiquitos. Ahora cada video pasa por una agencia con roles,
y nadie califica su propio trabajo.

```
Guionista (IA) ── frases cortas + "qué se debe ver" en cada una
   ↓
Director visual (IA) ── elige piezas y props del catálogo
   ↓
Revisor de reglas (código) + Crítico (IA) ── ¿rechazado? → el director corrige (hasta 2 veces)
   ↓                                          se queda la MEJOR versión, no la última
Director automático (código) ── tomas de 2-4 s, cámaras variadas, énfasis, sonidos
   ↓
Voz ── Revisor visual (IA que VE los cuadros + mediciones) → arreglos → render
```

## Quién hace qué

| Agente | Qué hace | Archivo |
|---|---|---|
| Guionista | Gancho, desarrollo, pago y cierre. Cada frase dice qué se debe VER. | `fabrica/agencia/idiomas/es.js` (inglés: `en.js`) |
| Director visual | Convierte frases en escenas con piezas del catálogo. | `idiomas/es.js` / `en.js` |
| Revisor de reglas | Mide (sin IA): largo de escenas, % de texto, variedad, texto repetido, íconos y sonidos que no existen. | `fabrica/agencia/reglas.js` |
| Crítico | Primero describe lo que se verá, luego responde sí/no (¿muestra lo que dice? ¿se entiende sin audio? ¿gancho? ¿pago? en inglés además: ¿suena nativo?). | `idiomas/es.js` / `en.js` |
| Editor nativo (solo inglés) | Revisa CADA texto que se oye o se ve y corrige lo que suene a traducción o tenga español; la guardia de idioma vuelve a buscar y, si queda algo, le pasa la lista exacta. | `fabrica/agencia/editor-nativo.js` |
| Director automático | Parte escenas largas en tomas, varía cámaras, marca énfasis, recorta texto repetido, pone sonidos. | `fabrica/agencia/director-auto.js` |
| Revisor visual | Mira los cuadros ya dibujados (y mide oscuridad, vacío y quietud) y propone arreglos de props. | `fabrica/agencia/revisor-visual.js` |
| Memoria | Guarda sola la lección más grave de cada video (`contenido/lecciones-aprendidas.json`, en cada compu) y los agentes la leen en los siguientes, junto con las fijas (`contenido/lecciones.json`, en git). | `fabrica/agencia/lecciones.js` |
| Equipo | Cada 3 días (al empezar `npm run fabrica` o `npm run agencia`) sube las lecciones de esta compu a la rama `lecciones` de GitHub y baja las de las demás. Las que salieron en varias compus van primero. A mano: `npm run compartir-lecciones`. | `fabrica/agencia/compartir.js` |

## Una agencia, dos idiomas

No hay dos agencias copiadas (se irían separando con el tiempo): hay UN motor (`index.js`, reglas, director automático,
revisor visual) y un **paquete de instrucciones por idioma** en `fabrica/agencia/idiomas/` (`es.js` México, `en.js` Estados
Unidos), escritos nativos, no traducidos. `prompts.js` → `promptsPara(cuenta.idioma)` elige el paquete. Cada idioma tiene
sus propias lecciones (`contenido/lecciones.json` / `lecciones-en.json`; las aprendidas llevan `"idioma"`), así un agente nunca
recibe instrucciones en el otro idioma. Las mejoras del motor les llegan a los dos. Ver INGLES.md.

## Comandos

```bash
npm run fabrica -- --cuenta datos_que_no_sabias --cantidad 3     # usa la agencia (normal)
npm run agencia -- --cuenta datos_que_no_sabias --tema "Derinkuyu" --producir   # un solo video, para probar
npm run revisar-guion -- guiones/pendientes/mi-guion.json        # solo reglas (gratis, sin IA)
npm run fabrica -- ... --sin-agencia            # método viejo (1 llamada)
npm run fabrica -- ... --sin-revision-visual    # sin el revisor que ve los cuadros
```

## Costo

Unas 5 a 9 llamadas a la IA por video (guionista 1, director 1-3, crítico 1-3, visual 1-2).
Con Gemini Flash son centavos de dólar por video. Al final de `npm run agencia` sale cuántas llamadas y tokens usó.
Cada agente puede usar otro modelo: `LLM_MODELO_CRITICO=gemini-pro-latest` (más estricto, más caro) en `.env`.
`AGENCIA_RONDAS=2` (correcciones del crítico) y `AGENCIA_RONDAS_VISUALES=1` (correcciones visuales).

## Para revisar qué pensó cada agente

Cada guion guarda un informe en `"_agencia"`: puntaje por ronda, problemas que encontró cada crítico y qué hizo
el director automático. Con `LLM_GUARDAR=output/ia` en `.env` se guardan las respuestas completas de cada agente.

## Probar sin internet

`LLM=grabado LLM_GRABACIONES=guiones/pruebas/grabado-derinkuyu npm run agencia -- --cuenta datos_que_no_sabias --producir --sin-voz`
usa respuestas guardadas (sirve para probar cambios en el código sin gastar).
En inglés (con trampas de español que el editor nativo y la guardia deben limpiar):
`LLM=grabado LLM_GRABACIONES=guiones/pruebas/grabado-ingles npm run agencia -- --cuenta facts_you_didnt_know --estilo kurzgesagt --tema Derinkuyu`

## De dónde salieron las ideas

- **multi-agent-video-pipeline**: contratos por agente y compuertas que bloquean un video malo.
- **vidloop**: el juez describe primero lo que ve y después califica con sí/no; quedarse con la mejor versión.
- **OpenMontage**: el riesgo de "presentación de diapositivas" (mucho texto, poco movimiento).
- **clayducation**: cada error real se vuelve una regla medible (ver `contenido/fallas.md`).
- **DataReel**: director + crítico del plan + crítico del video ya dibujado.
- **Datos de retención**: cambiar de imagen cada 2 a 4 s; gancho en los primeros 3 s.
