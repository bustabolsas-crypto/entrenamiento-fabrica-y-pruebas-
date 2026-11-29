#!/usr/bin/env python3
"""Genera la voz de cada escena con Edge TTS (gratis) y guarda los tiempos de cada palabra.

Uso: python3 voz.py pedido.json
pedido.json = {"voz": "es-MX-DaliaNeural", "velocidad": "+8%",
               "segmentos": [{"texto": "...", "archivo": "/ruta/esc1.mp3"}, ...]}
Imprime en stdout un JSON: [{"archivo": ..., "palabras": [{"texto", "inicio", "fin"}]}, ...]
(tiempos en segundos, relativos al inicio de cada segmento)
"""
import asyncio
import json
import sys

import edge_tts


async def un_segmento(seg, voz, velocidad, tono="+0Hz", intentos=6):
    ultimo_error = None
    for intento in range(intentos):
        try:
            com = edge_tts.Communicate(seg["texto"], voz, rate=velocidad, pitch=tono, boundary="WordBoundary")
            palabras = []
            with open(seg["archivo"], "wb") as f:
                async for chunk in com.stream():
                    if chunk["type"] == "audio":
                        f.write(chunk["data"])
                    elif chunk["type"] == "WordBoundary":
                        inicio = chunk["offset"] / 1e7
                        palabras.append({
                            "texto": chunk["text"],
                            "inicio": round(inicio, 3),
                            "fin": round(inicio + chunk["duration"] / 1e7, 3),
                        })
            return {"archivo": seg["archivo"], "palabras": palabras}
        except Exception as e:  # red inestable o límite temporal: reintenta
            ultimo_error = e
            # Microsoft a veces corta unos segundos: esperas cada vez más largas (3, 6, 12, 20, 30 s) antes de rendirse
            if intento < intentos - 1:
                await asyncio.sleep([3, 6, 12, 20, 30][min(intento, 4)])
    raise RuntimeError(f"Edge TTS falló: {ultimo_error}")


async def main():
    pedido = json.load(open(sys.argv[1], encoding="utf-8"))
    voz = pedido.get("voz", "es-MX-DaliaNeural")
    velocidad = pedido.get("velocidad", "+0%")
    tono = pedido.get("tono", "+0Hz")
    sem = asyncio.Semaphore(3)

    async def con_limite(seg):
        async with sem:
            return await un_segmento(seg, voz, velocidad, tono)

    resultados = await asyncio.gather(*(con_limite(s) for s in pedido["segmentos"]))
    print(json.dumps(resultados, ensure_ascii=False))


if __name__ == "__main__":
    asyncio.run(main())
