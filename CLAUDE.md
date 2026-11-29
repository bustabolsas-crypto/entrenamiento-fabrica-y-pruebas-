# Entrenamiento de la fábrica (repo de pruebas)

Copia automática del motor de la fábrica de videos (Remotion, 1080×1920 y 1920×1080, 30 fps, todo con código).
NO edites aquí: los arreglos se hacen en el repo original y se copian con `herramientas/entrenamiento.js`.
Aquí solo se prueba: workflows de `.github/workflows/`, resultados en los artifacts.

- Cuentas de prueba en `config/cuentas.json` (todas empiezan con `prueba_`). Nada se publica.
- Guía de la agencia: AGENCIA.md. Organización y pirámide: ORGANIZACION.md. Piezas: FUENTES-DE-PIEZAS.md.
- Hojas de revisión: `npm run revisar -- <guion.json> --sin-voz`. Video: `npm run producir -- <guion.json>`.
- Agencia sin gastar IA: `LLM=grabado LLM_GRABACIONES=guiones/pruebas/grabado-derinkuyu npm run agencia -- --cuenta prueba_datos_que_no_sabias --producir --sin-voz`.
- Cada error real: anotarlo en el repo original (`contenido/fallas.md`) y arreglarlo allá.
