# Feeds grabados EN INGLÉS para probar `npm run noticias -- --cuenta news_today` sin internet

La noticia es INVENTADA a propósito (el pueblo de "Maple Falls" no existe): solo sirve para probar el buscador y la agencia
en inglés. Los guiones de prueba salen en output/noticias/prueba/ con "prueba": true y nunca se publican.
Trampas que el buscador debe tirar (marcadas con "TEST:"): tema excluido (opinion), link de otro dominio y página de video.

Uso:
LLM=grabado LLM_GRABACIONES=guiones/pruebas/grabado-noticia-en npm run noticias -- --cuenta news_today \
  --grabado guiones/pruebas/noticias-grabadas-en --ahora 2026-11-27T20:00:00Z --cantidad 1
