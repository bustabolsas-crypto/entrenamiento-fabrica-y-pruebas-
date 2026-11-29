#!/usr/bin/env python3
"""Voz de RESPALDO, sin internet: corre en tu compu. Solo se usa si Microsoft (Edge) falla.
Mismo pedido que voz.py; regresa los mp3 sin tiempos por palabra (la fábrica los reparte sola).

Dos motores:
  - Piper (por defecto para hombre): "piper:es_MX-claude-high", voz mexicana que suena mucho más natural
    que la anterior. Modelo ~110 MB de huggingface.co/rhasspy/piper-voices (licencia del modelo en su ficha).
    Instalar: pip install piper-tts
  - Kokoro (Apache 2.0): ef_dora (mujer), em_alex (hombre), em_santa (hombre). En inglés: af_heart (mujer), am_michael (hombre).
    pip install kokoro-onnx soundfile
Si Piper falla, se usa Kokoro; así la fábrica nunca se queda sin voz.

Los modelos se bajan una vez a modelos-voz/ con: npm run voz-respaldo
"""
import json
import os
import subprocess
import sys
import urllib.request
import wave

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DIR = os.path.join(RAIZ, "modelos-voz")
BASE = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"
ARCHIVOS = ["kokoro-v1.0.int8.onnx", "voices-v1.0.bin"]
PIPER_BASE = "https://huggingface.co/rhasspy/piper-voices/resolve/main/"
PIPER_DEFECTO = "es_MX-claude-high"


def bajar(url, destino):
    if not os.path.exists(destino):
        print(f"Bajando {os.path.basename(destino)}...", file=sys.stderr)
        urllib.request.urlretrieve(url, destino + ".parcial")
        os.replace(destino + ".parcial", destino)


def bajar_modelo():
    os.makedirs(DIR, exist_ok=True)
    for f in ARCHIVOS:
        bajar(BASE + f, os.path.join(DIR, f))


def bajar_piper(nombre):
    """es_MX-claude-high -> es/es_MX/claude/high/es_MX-claude-high.onnx (+ .onnx.json)"""
    os.makedirs(DIR, exist_ok=True)
    region, hablante, calidad = nombre.split("-", 2)
    ruta = f"{region.split('_')[0]}/{region}/{hablante}/{calidad}/{nombre}"
    modelo = os.path.join(DIR, nombre + ".onnx")
    bajar(PIPER_BASE + ruta + ".onnx", modelo)
    bajar(PIPER_BASE + ruta + ".onnx.json", modelo + ".json")
    return modelo


def velocidad_a_numero(v):
    # "+5%" -> 1.05
    try:
        return max(0.6, min(1.6, 1 + float(str(v).replace("%", "")) / 100))
    except ValueError:
        return 1.0


def a_mp3(wav, mp3):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-b:a", "128k", mp3], check=True)
    os.remove(wav)


def con_piper(pedido, nombre, vel):
    from piper import PiperVoice, SynthesisConfig
    voz = PiperVoice.load(bajar_piper(nombre))
    conf = SynthesisConfig(length_scale=1 / vel)
    resultados = []
    for seg in pedido["segmentos"]:
        wav = seg["archivo"][:-4] + ".wav"
        with wave.open(wav, "wb") as wf:
            voz.synthesize_wav(seg["texto"].replace("*", ""), wf, syn_config=conf)
        a_mp3(wav, seg["archivo"])
        resultados.append({"archivo": seg["archivo"], "palabras": []})
    return resultados


def con_kokoro(pedido, voz, vel):
    bajar_modelo()
    from kokoro_onnx import Kokoro
    import soundfile as sf
    k = Kokoro(os.path.join(DIR, ARCHIVOS[0]), os.path.join(DIR, ARCHIVOS[1]))
    resultados = []
    for seg in pedido["segmentos"]:
        audio, sr = k.create(seg["texto"].replace("*", ""), voice=voz, speed=vel, lang=("en-us" if voz[:1] in "ab" and voz[1:3] in ("f_", "m_") else "es"))
        wav = seg["archivo"][:-4] + ".wav"
        sf.write(wav, audio, sr)
        a_mp3(wav, seg["archivo"])
        resultados.append({"archivo": seg["archivo"], "palabras": []})
    return resultados


def main():
    if sys.argv[1:] == ["--bajar"]:
        try:
            bajar_piper(PIPER_DEFECTO)
        except Exception as e:  # noqa: BLE001
            print(f"(no pude bajar Piper: {e})", file=sys.stderr)
        bajar_modelo()
        print("Voces de respaldo listas en modelos-voz/")
        return
    pedido = json.load(open(sys.argv[1], encoding="utf-8"))
    voz = pedido.get("voz", "piper:" + PIPER_DEFECTO)
    vel = velocidad_a_numero(pedido.get("velocidad", "+0%"))
    if str(voz).startswith("piper:"):
        try:
            print(json.dumps(con_piper(pedido, voz.split(":", 1)[1], vel), ensure_ascii=False))
            return
        except Exception as e:  # noqa: BLE001
            print(f"(Piper falló: {e}; uso Kokoro)", file=sys.stderr)
            voz = "em_alex"
    print(json.dumps(con_kokoro(pedido, voz, vel), ensure_ascii=False))


if __name__ == "__main__":
    main()
