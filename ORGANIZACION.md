# La organización: quién hace qué

**La fábrica es la base**, y encima hay una pirámide: el dueño (dueño), un director general robot y un director por
técnica, cada uno con su equipo completo. Las ramas (datos, historias, recetas, productos, cursos…) son las mismas
para todas las técnicas: una miniserie o un video de producto puede ser 2D, 3D o mixto.

```
                         el dueño (dueño) ── ve la torre de control y el memo del director
                                     │
                    Director general (robot) ── npm run director
          ┌──────────────┬───────────┴──────┬──────────────────┐
     Animación 2D    Animación 3D        2D + 3D             Clips          ← cada técnica con su equipo
          │              │                  │                  │
   ramas: datos · historias · noticias · tutoriales · recetas · videojuegos ·
          miniseries · YouTube largo · productos · cursos · servicios
          │
       cuentas (cada una con su nicho, estilos, géneros y objetivo)

  ════════════════ LA FÁBRICA (base de todo) ════════════════
  2D · 3D · clips · catálogo vivo de formatos · tendencias · voz · subtítulos · publicar
```

El árbol está en `config/organizacion.json`. Las cuentas se acomodan solas: su técnica sale de sus estilos
(o de `"tecnica"`) y su rama de sus `"generos"` u `"objetivo"` (o de `"rama"`).

## Los equipos

Cada técnica tiene su equipo (el mismo molde de la agencia, con su especialista):

| Técnica | Equipo |
|---|---|
| 2D | guionista, director visual 2D, crítico, director automático, revisor visual, publicador |
| 3D | guionista, director 3D (Blender), crítico, revisor visual, publicador |
| 2D + 3D | guionista, director 3D, director visual 2D, crítico, revisor visual, publicador |
| Clips | buscador (streams, viewers, canales, campañas), cortador con IA, gancho y subtítulos, revisor, publicador y cobro |

**Cómo se mejora todo:** cada equipo anota sus errores como lecciones (marcadas con su técnica). El director
general junta las de todos los equipos en todas las compus, se queda con las que se repiten, las pule y las reparte:
las de una técnica a ese equipo, las generales a todos. Cada compu las baja en su turno.

## El catálogo vivo de formatos

Un formato es la estructura del video (cómo empieza, avanza y termina), no el tema. Hay más de 100 de base en
`contenido/formatos.json` (por objetivo: vistas, producto, curso, servicio; y por género), y **crece solo**:

- `npm run tendencias` busca lo que más pega en YouTube, sube la fuerza de los formatos que siguen pegando y agrega
  los nuevos como "probando" (en `contenido/formatos-vivos.json`). También guarda los temas calientes de la semana.
- Los formatos que no vuelven a pegar en 45 días se apagan.
- **EE. UU.:** `npm run tendencias -- --en` hace lo mismo con búsquedas en inglés (y las `buscarTendencias` de las cuentas en inglés).
  Cada mercado mide lo suyo: en EE. UU. guarda `fuerzaEn`, `vistoEn` y un gancho en inglés; sus formatos nuevos llevan
  `"mercado": "us"` (solo van a cuentas en inglés) y sus temas van a `contenido/temas-calientes-en.json`. El turno del director
  lo corre solo si hay cuentas en inglés prendidas.
- Cada cuenta toma los de sus géneros y su objetivo; la agencia sortea uno, con más peso para los que más pegan.
- El guionista recibe los temas calientes y usa uno si le queda a la cuenta.

## La caja de ideas

`config/caja-de-ideas.json`: todas las cuentas que queremos, en orden. Se lanzan **de una en una**: se prepara, se deja
funcionando sola y se pasa a la siguiente. `npm run ideas` muestra la lista y qué falta para lanzar la siguiente.

## El día de cada compu

Cada compu tiene un nombre (`COMPU_NOMBRE` en su `.env`) y sus cuentas en `config/maquinas.json`.
Su turno es `npm run turno`, programado una vez al día:

1. Se actualiza (`git pull`).
2. Baja las lecciones, el catálogo vivo y los temas calientes que repartió el director.
3. (Solo la compu del director) revisa tendencias.
4. Hace los videos de sus cuentas (sin Blender no hace Cine 3D).
5. Arma la bandeja para publicar a mano y manda su reporte.
6. (Solo la compu del director) corre el director general: torre, lecciones, memo.

Programarlo (una vez por compu): `crontab -e` y agregar
`0 1 * * * cd ~/proyectos-video-v2 && npm run turno >> turno.log 2>&1`

Hoy hay una sola Chromebook: es la del director y empieza con los clips de GTA.

## La torre de control

`npm run torre` junta los reportes de todas las compus por técnica, rama y cuenta: cuántos videos salieron contra la
cuota, qué falló, qué compu no reportó o tiene una versión vieja. Deja `output/torre/<fecha>.html`.
El director general deja además su memo en `output/director/<fecha>.md` (y lo manda a Telegram si está configurado).

## Agregar algo nuevo

- **Cuenta nueva:** en la caja de ideas → en `config/cuentas.json` (nicho, estilos, géneros, objetivo) → en `config/maquinas.json`.
- **Formato nuevo:** lo agrega `npm run tendencias`; uno hecho a mano va en `contenido/formatos.json`.
- **Rama nueva:** en `config/organizacion.json` → `ramas`.

## Noticias del día (rama "noticias")

Noticias reales del día con plantillas 2D de datos: mapas, flechas, números, gráficas y titulares. **Sin personajes**
(ni caras ni siluetas). Cuenta: `noticias_del_dia` (`"noticias": true` en `config/cuentas.json`).
En inglés: cuenta `news_today` (`--cuenta news_today`), con medios en inglés de `config/fuentes-noticias-en.json` (ver INGLES.md).

```
1. BUSCAR     feeds RSS de medios grandes (config/fuentes-noticias.json): solo notas con fecha, de las últimas 30 h,
              con link del MISMO medio. Junta la misma noticia de varios medios y se queda con las que salen en 2 o más.
2. GUION      la agencia de siempre, pero el guionista SOLO puede usar lo que dicen las fuentes, y dice de qué fuente
              sale cada frase. Reglas con código (el director corrige): toda cifra (voz o pantalla) tiene que estar
              en una fuente, y nada de piezas con personas.
3. FUENTES    el código pone la escena "FuenteNoticia" con los medios, fechas y links reales, y los links van en la
              descripción del post. Si queda una cifra sin fuente, el guion se va a guiones/en-espera/ (no se publica).
4. VIDEO      como cualquier otro: revisión de cuadros + revisor visual + render.
```

Comandos:
- `npm run noticias` → busca y hace un guion por noticia (los `videosPorDia` de la cuenta) en `guiones/pendientes/`.
- `npm run noticias -- --cantidad 2 --producir` → además hace los videos.
- `npm run noticias -- --solo-buscar` → solo la lista del día: `output/noticias/<fecha>.md` (cada noticia con sus medios y links).
- `npm run noticias -- --probar-fuentes` → qué feeds responden (si uno falla seguido, ponle `"activa": false`).
- `npm run fabrica -- --cuenta noticias_del_dia` y el turno diario usan lo mismo solitos.
- Opciones: `--horas 30`, `--min-fuentes 2`, `--estilo`, `--repetir` (permite noticias ya hechas; normalmente no se repiten:
  `output/noticias/hechas.json`).

Probar sin internet ni Gemini (los guiones de prueba van a `output/noticias/prueba/` y nunca se publican):
```
LLM=grabado LLM_GRABACIONES=guiones/pruebas/grabado-noticia npm run noticias -- \
  --grabado guiones/pruebas/noticias-grabadas --ahora 2026-11-19T20:00:00Z --min-fuentes 1 --cantidad 1 --producir --sin-voz
```

Piezas de noticias (estilo `noticias`): `UltimaHora` (titular con barra roja, lugar, fecha y cinta), `MapaNoticia`
(mapa real del mundo, se acerca a los países, pin y flechas entre países), `FlechaCambio` (antes → ahora con flecha
y %), `LineaTiempo` (cómo llegamos aquí), `FuenteNoticia` (medios, fecha y link), más las que ya había:
`CifraNeon`, `GraficaLinea`, `BarrasNeon`, `Periodico`, `Medidor`, `ReporteLupa`, `TituloCapitulo`.
Los mapas usan fronteras de Natural Earth (dominio público, paquete `world-atlas`): funcionan sin internet.

Agregar un medio: copia una línea en `config/fuentes-noticias.json` con su feed y su `dominio` (el de sus links).

## Herramienta diaria de bolsa y cripto (canales de Telegram)
Un resumen al día por mercado, para los alumnos de los cursos: **datos** (índices, dólar, precios de cripto en pesos),
**lo que más se movió** de una lista fija (con la noticia que lo explica solo si un medio la publicó; si no, lo dice),
el **calendario** (Fed, Banxico, declaración anual) y los **titulares** con su fuente. Nada lo escribe una IA y nunca dice
qué comprar: cada cosa se comprueba con un link. Lleva el aviso de "no es recomendación".

- `npm run diario -- bolsa` (o `cripto`, o `todos`): arma el resumen y lo guarda en `output/diario/<fecha>-<mercado>.md` y `.json`.
- `--enviar`: lo manda al canal. En el `.env`: `TELEGRAM_TOKEN`, `TELEGRAM_DIARIO_BOLSA` y `TELEGRAM_DIARIO_CRIPTO` (el id del canal; el bot
  tiene que ser administrador del canal).
- `--alertas --enviar`: avisa solo si algo se movió fuerte (umbrales en `config/diario.json` → `alertas`), una vez al día por cosa.
  Para que corra cada hora en la compu director: `crontab -e` → `0 * * * * cd ~/proyectos-video-v2 && npm run -s diario -- todos --alertas --enviar`.
- `--probar-fuentes`: qué feeds de noticias responden. Sin internet: `--grabado fabrica/diario/ejemplo --ahora 2026-11-27T22:00:00Z` (datos inventados; con `--grabado` nunca se envía).
- Con `"activo": true` en `config/diario.json`, el turno de la compu director lo manda solo cada día.
- Calendario: las fechas de 2027 marcadas `porConfirmar` hay que revisarlas en federalreserve.gov y banxico.org.mx cuando se publiquen.
- Datos: Yahoo Finance y CoinGecko, sin llaves. Si alguno cambia o falla, el resumen avisa y no se manda vacío.
