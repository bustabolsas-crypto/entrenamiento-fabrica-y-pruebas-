# Feeds grabados para probar `npm run noticias` sin internet

Titulares reales vistos el 26-11-2026 en resultados de búsqueda (Euronews, CNN en Español, La Jornada/AP),
puestos en formato RSS. Los links son las páginas donde aparecieron (algunas son la portada del día, no la nota).
Las de Euronews y La Jornada apuntan a portadas o páginas de fecha, así que el buscador las tira ("link a portada"):
solo pasa la de CNN, por eso la prueba usa `--min-fuentes 1`.
Hay 3 notas falsas a propósito, marcadas con "PRUEBA:", para comprobar que el buscador las tira
(sin fecha, link de otro dominio y tema excluido).

Uso: `--grabado guiones/pruebas/noticias-grabadas --ahora 2026-11-19T20:00:00Z --min-fuentes 1`.
Los guiones de prueba salen en output/noticias/prueba/ con "prueba": true y nunca se publican.
