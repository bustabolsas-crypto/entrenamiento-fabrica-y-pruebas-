#!/usr/bin/env python3
"""ENCUADRE A LA CARA (auto-reframe): para pasar un video horizontal a vertical siguiendo a quien habla.
Idea tomada de AutoFlip (Google), opensource-clipping, SupoClip y OpusClip: detectar la cara unas veces por segundo,
suavizar el movimiento (zona muerta + promedio), y en un corte de escena saltar de golpe (no barrer la pantalla).

  python3 fabrica/clips/encuadre.py video.mp4 --desde 12.5 --dura 40 [--fps 4]
  → imprime JSON: {"caras": 0.83, "tam": 0.21, "aspecto": 1.777, "camino": [[t, x], ...]}
     t = segundo dentro del clip, x = centro horizontal de la toma (0 a 1 del ancho del video)
     caras = fracción de muestras con cara (si es baja, conviene el encuadre "relleno")

Solo usa OpenCV (pip install opencv-python-headless): el detector de caras clásico viene incluido, sin descargar modelos.
"""
import json
import sys

import cv2


def args():
    a = sys.argv[1:]
    op = {'video': a[0], 'desde': 0.0, 'dura': None, 'fps': 4.0}
    for i, k in enumerate(a):
        if k in ('--desde', '--dura', '--fps'):
            op[k[2:]] = float(a[i + 1])
    return op


def detectores():
    # OpenCV 4.x trae los detectores en cv2.data; en otras versiones se busca en HAAR_DIR o en ~/.cache/fabrica
    import os
    lugares = [getattr(getattr(cv2, 'data', None), 'haarcascades', ''), os.environ.get('HAAR_DIR', ''), os.path.expanduser('~/.cache/fabrica/')]
    def cargar(nombre):
        for d in lugares:
            p = os.path.join(d, nombre)
            if d and os.path.exists(p):
                c = cv2.CascadeClassifier(p)
                if not c.empty():
                    return c
        sys.exit('No encontré los detectores de caras de OpenCV: pip install opencv-python-headless (versión 4)')
    return cargar('haarcascade_frontalface_default.xml'), cargar('haarcascade_profileface.xml')


def caras_en(gris, frente, perfil):
    h = gris.shape[0]
    minimo = (int(h * 0.06), int(h * 0.06))
    caras = list(frente.detectMultiScale(gris, 1.12, 5, minSize=minimo))
    if not caras:
        caras = list(perfil.detectMultiScale(gris, 1.12, 5, minSize=minimo))
        if not caras:  # perfil del otro lado
            espejo = cv2.flip(gris, 1)
            w = gris.shape[1]
            caras = [(w - x - cw, y, cw, chh) for (x, y, cw, chh) in perfil.detectMultiScale(espejo, 1.12, 5, minSize=minimo)]
    return caras


def main():
    op = args()
    cap = cv2.VideoCapture(op['video'])
    fps_v = cap.get(cv2.CAP_PROP_FPS) or 30
    total = cap.get(cv2.CAP_PROP_FRAME_COUNT) / fps_v
    W = cap.get(cv2.CAP_PROP_FRAME_WIDTH)
    H = cap.get(cv2.CAP_PROP_FRAME_HEIGHT)
    dura = op['dura'] if op['dura'] else max(0.1, total - op['desde'])
    frente, perfil = detectores()
    paso = 1.0 / op['fps']
    muestras = []  # (t, x centro de la cara o None, tamaño relativo, histograma para detectar cortes)
    t = 0.0
    while t <= dura:
        cap.set(cv2.CAP_PROP_POS_MSEC, (op['desde'] + t) * 1000)
        ok, img = cap.read()
        if not ok:
            break
        chica = cv2.resize(img, (854, int(854 * H / W)))  # caras de ≥40 px (más chico, el detector no las ve)
        gris = cv2.cvtColor(chica, cv2.COLOR_BGR2GRAY)
        hist = cv2.calcHist([cv2.cvtColor(chica, cv2.COLOR_BGR2HSV)], [0, 1], None, [16, 16], [0, 180, 0, 256])
        cv2.normalize(hist, hist)
        # primero normal; si no ve caras, con el contraste ecualizado (cuarto oscuro, contraluz)
        caras = caras_en(gris, frente, perfil) or caras_en(cv2.equalizeHist(gris), frente, perfil)
        if caras:
            # la cara más grande (casi siempre es quien habla)
            x, y, w, h = max(caras, key=lambda c: c[2] * c[3])
            muestras.append((t, (x + w / 2) / chica.shape[1], h / chica.shape[0], hist))
        else:
            muestras.append((t, None, 0, hist))
        t += paso
    cap.release()
    if not muestras:
        print(json.dumps({'caras': 0, 'tam': 0, 'aspecto': W / H if H else 1.78, 'camino': []}))
        return

    # cortes de escena: el histograma cambia mucho
    cortes = set()
    for i in range(1, len(muestras)):
        if cv2.compareHist(muestras[i - 1][3], muestras[i][3], cv2.HISTCMP_CORREL) < 0.55:
            cortes.add(i)

    # rellenar huecos sin cara con la última posición conocida (o la siguiente), y si nunca hubo, el centro
    xs = [m[1] for m in muestras]
    ultimo = next((x for x in xs if x is not None), 0.5)
    for i, x in enumerate(xs):
        if x is None or (i in cortes and x is None):
            xs[i] = ultimo
        ultimo = xs[i]

    # suavizar: zona muerta (no moverse por poquito) + promedio exponencial; en un corte, salto directo
    ancho_toma = (H * 9 / 16) / W  # qué tanto del ancho cabe en vertical
    zona = ancho_toma * 0.12
    camino = []
    actual = xs[0]
    for i, x in enumerate(xs):
        # un salto grande de la cara de una muestra a otra también es un corte (otra toma u otra persona)
        if i in cortes or (i and muestras[i][1] is not None and abs(x - xs[i - 1]) > ancho_toma * 0.9):
            actual = x
        elif abs(x - actual) > zona:
            actual += (x - actual) * 0.35
        lo, hi = ancho_toma / 2, 1 - ancho_toma / 2
        camino.append([round(muestras[i][0], 2), round(min(hi, max(lo, actual)), 4)])

    con_cara = [m for m in muestras if m[1] is not None]
    print(json.dumps({
        'caras': round(len(con_cara) / len(muestras), 2),
        'tam': round(sum(m[2] for m in con_cara) / max(1, len(con_cara)), 3),
        'aspecto': round(W / H, 4) if H else 1.7778,
        'cortes': sorted(round(muestras[i][0], 2) for i in cortes),
        'camino': camino,
    }))


if __name__ == '__main__':
    main()
