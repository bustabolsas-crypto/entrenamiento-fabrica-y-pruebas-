# Cola de guiones (Claude escribe, las compus renderizan)

La idea: **Claude escribe los guiones** y los deja en GitHub. Las compus solo los convierten en video.
Así no se gasta Gemini en escribir, y los guiones salen con todo lo que Claude ya sabe del repo.

```
Claude (tarea programada en la nube)          GitHub, rama "guiones"            Compus (npm run turno)
  lee el encargo de cada cuenta      ──▶   cola/<cuenta>/<fecha>-<cuenta>-<titulo>.json   ──▶  fabrica.js toma de la cola
  escribe y revisa los guiones              usados/<compu>.json (ya tomados)                    lo que falte → Gemini
```

- **Si la cola se acaba** o no hay internet, la fábrica usa Gemini como siempre. Nunca se para.
- **Cada guion pasa por el mismo control que la agencia** antes de entrar a la cola: catálogo (piezas que existen,
  props obligatorias), reglas medibles (mínimo 75/100 y sin fallas graves) y el director automático (tomas cortas,
  cámaras, sonido). Uno que no pasa, no se sube.
- **Dos compus no toman el mismo guion**: cada una anota los que agarra en `usados/<compu>.json`.
- **Solo para cuentas de animación** (2D, 3D, cine3d). Las de clips sacan sus guiones del video, no de aquí.
- Para apagarla en una compu: `COLA_GUIONES=0` en el `.env`.

## Comandos

```bash
npm run cola-guiones -- encargo --cuenta cosas_que_pasan --cantidad 5   # el "encargo" en output/encargo-<cuenta>.md
npm run cola-guiones -- subir carpeta-con-guiones/ --probar             # solo revisa
npm run cola-guiones -- subir carpeta-con-guiones/                      # revisa y sube a la rama "guiones"
npm run cola-guiones -- ver                                             # cuántos quedan por cuenta
npm run cola-guiones -- bajar --cuenta cosas_que_pasan --cantidad 3     # a mano (la fábrica lo hace sola)
```

El **encargo** trae, para cada video, el estilo (reparto justo de la cuenta) y el formato del catálogo vivo,
los temas calientes, lo que ya está en la cola (para no repetir), la RECETA de cada estilo y las mismas
instrucciones que la agencia le da a Gemini (guionista, director visual y crítico, con las lecciones del equipo).
Pesa ~200 KB por cuenta con 3 estilos: es lo que más gasta de la sesión, así que conviene hacer varias cuentas por sesión.

## Flujo del día (lo que falta se construye, no se esquiva)

1. **Guiones**: Claude escribe el mejor video posible, aunque necesite algo que la fábrica todavía no tiene
   (una pieza, un fondo, un ícono). Hace de guionista, director y crítico.
2. **Revisión**: `npm run cola-guiones -- subir <carpeta> --probar`. Las reglas y el crítico tienen que aprobarlo.
   Lo que falte NO lo rechaza: el guion pasa marcado con lo que le falta.
3. **Se reparten**: al subir, los que tienen todo van a `cola/` (las compus ya los pueden hacer) y los que no, a `espera/`.
   Si en el render una compu descubre que falta algo, ese guion regresa solo a `espera/` (no se cancela).
4. **Las partes, todas juntas**: `npm run cola-guiones -- espera` da la lista de todo lo que falta (sin repetir, lo más
   pedido primero). Claude hace TODAS las partes de una vez, cada una probada en chiquito (`npm run revisar` de 2-3
   escenas, nunca un video completo), y abre un PR con ellas.
5. **Regresan**: ya con las partes en main, `npm run cola-guiones -- liberar` pasa a la cola los guiones que ya se pueden hacer.

Límites para que no se dispare el trabajo: máximo **5 partes nuevas por día** (lo que no quepa espera al día siguiente),
y cada parte tiene que servir para otros videos ("aeropuerto", no "aeropuerto de Cancún con avión rojo").
Si una parte no se puede hacer bien, se reescribe esa escena del guion en vez de forzar algo feo.

## La tarea programada (pendiente: falta la hora, cuántos y de qué)

Cuando estén las compus, se crea una **tarea programada** de Claude (corre sola en la nube, no hace falta botón;
también se puede correr a mano desde la lista de tareas programadas). Texto de la tarea (rellenar lo de `<...>`):

> Eres el guionista de la fábrica de videos del repo bustabolsas-crypto/proyectos-video-v2 (rama main).
> Hoy toca: `<cuenta: cantidad, cuenta: cantidad>`. Temas: `<libre | lista de temas>`.
> 1. `npm install` (si hace falta) y trae las lecciones: `node fabrica/agencia/compartir.js`.
> 2. Para cada cuenta: `npm run cola-guiones -- encargo --cuenta <id> --cantidad <n>` y lee `output/encargo-<id>.md` completo.
> 3. Escribe los guiones (un JSON por video) en `/tmp/guiones-hoy/` siguiendo el encargo: haz de guionista, director
>    y crítico. Escribe el mejor video posible aunque necesite algo que no existe (no lo esquives con otra pieza).
>    Respeta la receta del estilo. Mira `guiones/ejemplos/` si dudas del formato.
> 4. `npm run cola-guiones -- subir /tmp/guiones-hoy --probar`, corrige lo rechazado hasta que todo pase, y súbelo sin `--probar`.
> 5. `npm run cola-guiones -- espera`: haz TODO lo que falta (máximo 5 partes; lo más pedido primero), cada parte con su
>    ficha y probada en chiquito (`npm run revisar` de 2-3 escenas; nunca un video completo). Ábrelas en un solo PR "Partes del día".
> 6. Termina con un resumen corto: guiones por cuenta (listos / en espera), partes hechas y el link del PR.

Necesita permiso de escritura (push) al repo: la rama `guiones` y ramas para el PR de las partes.
Cuando se le da merge al PR de las partes: `npm run cola-guiones -- liberar` (o lo corre la tarea del día siguiente).

## Si algo nuevo rompe la fábrica (de madrugada, sin nadie despierto)

Tres capas, de la más barata a la más cara:

1. **Antes del merge — GitHub revisa cada PR** (`.github/workflows/revisar-pr.yml`, sin IA): empaqueta Remotion y dibuja
   un cuadro de cada pieza que cambió (`npm run salud -- --cambios origin/main`). Si el PR viene de una rama `partes-...`
   (las partes del día que hace Claude) y pasa, **GitHub le da merge solo**. Si no pasa, no entra.
2. **En cada compu — si la versión nueva no arranca, se regresa sola**: `npm run turno` se actualiza, corre
   `npm run salud` y, si truena, vuelve a la versión de antes y sigue haciendo videos. No se pierde el día; queda la
   alerta "Versión nueva rota" en el reporte. Después corre `cola-guiones liberar` (los guiones en espera que ya
   tienen sus partes regresan a la cola).
3. **El vigilante (tarea programada de Claude, cada ~3 h de noche; cuando estén las compus)**: lee la torre.
   Si no hay alertas, termina en un minuto. Si hay: busca qué lo rompió, lo arregla, lo prueba en chiquito y lo sube
   en una rama `partes-arreglo-...` (se merge solo si pasa). **Máximo 2 intentos o ~30 min**: si no queda, regresa
   el último PR de partes (rama `partes-revertir-...`) y le deja la nota a el dueño para resolverlo con calma.

Texto de la tarea del vigilante:

> Eres el vigilante de la fábrica (repo bustabolsas-crypto/proyectos-video-v2). `npm run torre` y lee las alertas de hoy.
> Si no hay "Versión nueva rota" ni cuentas con más fallidos que videos, termina con "todo bien".
> Si hay: encuentra el commit que lo rompió y el error (`guiones/fallidos/*.error.txt` en el reporte), arréglalo,
> corre `npm run salud -- --cambios origin/main` y súbelo en una rama `partes-arreglo-<fecha>` con PR (se merge solo).
> Máximo 2 intentos o 30 min. Si no queda: revierte el último PR de partes en una rama `partes-revertir-<fecha>`
> con PR y deja un resumen corto de qué falló para el dueño.

## Noticias por la cola (28 nov 2026)
Las cuentas con `"noticias": true` también salen de la cola: Claude escribe, las compus renderizan.
1. **Las noticias del día llegan a la rama** (`noticias/<fecha>.json`):
   - la compu del director lo hace sola en su turno (`npm run noticias -- --subir-cola`), si hay cuentas de noticias activas;
   - o Claude las busca en la web, arma el JSON (el formato viene en el encargo) y corre `npm run noticias -- --subir-cola --desde archivo.json`.
2. `npm run cola-guiones -- encargo --cuenta noticias_del_dia` trae cada noticia vigente con sus fuentes (sin las que ya están en la cola).
3. Cada guion lleva `"noticia": "<id>"` y `"fuente": N` en cada escena con un dato. Sin escena de fuentes: la pone el código.
4. `subir` revisa con `fabrica/noticias/verificar.js` (cifras con fuente, nada sin fuente, sin personas) y le pone la escena de fuentes,
   los links y la descripción con fuentes. Si algo falla, no se sube.
5. Las compus no toman de la cola noticias de más de 36 horas.
El verificador revisa las cifras con número y con letra ("cincuenta y dos mil").

## Lo que Claude aprende de sus rechazos
Cada rechazo de `subir` se guarda como regla general en la rama (`aprendido/claude.json`, con cuántas veces pasó).
El encargo trae las 12 que más se repiten en "Errores que ya cometiste": así Claude no repite el mismo error en otra sesión.
