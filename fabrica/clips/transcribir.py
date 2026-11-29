"""Transcribe un pedazo de un video con faster-whisper y devuelve las palabras con sus tiempos (para los subtítulos).

  python3 fabrica/clips/transcribir.py <video> <desde_seg> <hasta_seg> [--modelo small] [--idioma es]

Imprime JSON: {"idioma": "es", "texto": "...", "palabras": [{"texto": "hola", "inicio": 0.12, "fin": 0.40}, ...]}
(tiempos relativos al inicio del pedazo). Instalar: pip install faster-whisper
La primera vez baja el modelo (~250 MB el "small"); después funciona sin internet.
"""
import json
import os
import subprocess
import sys
import tempfile


def main():
    args = sys.argv[1:]
    video, desde, hasta = args[0], float(args[1]), float(args[2])
    modelo = args[args.index('--modelo') + 1] if '--modelo' in args else os.environ.get('WHISPER_MODELO', 'small')
    idioma = args[args.index('--idioma') + 1] if '--idioma' in args else None
    from faster_whisper import WhisperModel

    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, 'a.wav')
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', str(desde), '-t', str(hasta - desde), '-i', video,
                        '-vn', '-ac', '1', '-ar', '16000', wav], check=True)
        m = WhisperModel(modelo, device='auto', compute_type='int8')
        segmentos, info = m.transcribe(wav, language=idioma, word_timestamps=True, vad_filter=True)
        palabras, textos = [], []
        for s in segmentos:
            textos.append(s.text.strip())
            for w in s.words or []:
                t = w.word.strip()
                if t:
                    palabras.append({'texto': t, 'inicio': round(w.start, 3), 'fin': round(w.end, 3)})
    print(json.dumps({'idioma': info.language, 'texto': ' '.join(textos), 'palabras': palabras}, ensure_ascii=False))


if __name__ == '__main__':
    main()
