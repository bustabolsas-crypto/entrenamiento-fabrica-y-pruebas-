#!/usr/bin/env python3
"""Genera la biblioteca de efectos de sonido por código (gratis, sin descargar nada).

Uso: python3 herramientas/generar-sfx.py   ->  remotion-app/public/sfx/*.wav
Solo necesita numpy (pip3 install --break-system-packages numpy).
Cada efecto es una función: para agregar uno nuevo, escribe la función y agrégala a EFECTOS.
"""
import os
import wave
import numpy as np

def _kit_en():
    import os, json
    if os.environ.get("KIT_IDIOMA"):
        return os.environ["KIT_IDIOMA"] == "en"
    try:
        raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        return json.load(open(os.path.join(raiz, "config", "kit.json"))).get("idioma") == "en"
    except Exception:
        return False
KIT_EN = _kit_en()  # kit en inglés: mensajes en inglés


SR = 44100
OUT = os.path.join(os.path.dirname(__file__), "..", "remotion-app", "public", "sfx")
r = np.random.default_rng(7)


def t(d):
    return np.arange(int(d * SR)) / SR


def env(d, ataque=0.005, caida=None, curva=4.0):
    x = t(d)
    a = np.clip(x / max(ataque, 1e-4), 0, 1)
    c = np.exp(-curva * x / (caida or d))
    return a * c


def ruido(d):
    return r.standard_normal(len(t(d)))


def lp(x, corte):
    """Pasa-bajos de un polo (barato y suficiente para efectos)."""
    a = np.exp(-2 * np.pi * corte / SR)
    y = np.zeros_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc = (1 - a) * v + a * acc
        y[i] = acc
    return y


def lp_var(x, cortes):
    """Pasa-bajos con corte que cambia en el tiempo (para whooshes)."""
    y = np.zeros_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        a = np.exp(-2 * np.pi * cortes[i] / SR)
        acc = (1 - a) * v + a * acc
        y[i] = acc
    return y


def hp(x, corte):
    return x - lp(x, corte)


def seno(f, d, fase=0.0):
    if np.isscalar(f):
        return np.sin(2 * np.pi * f * t(d) + fase)
    return np.sin(2 * np.pi * np.cumsum(f) / SR + fase)


def norm(x, pico=0.9):
    m = np.max(np.abs(x)) or 1
    return x / m * pico


def estereo(x, ancho=0.0):
    if ancho <= 0:
        return np.stack([x, x], 1)
    d = int(SR * 0.008 * ancho)
    der = np.concatenate([np.zeros(d), x[:-d]]) if d else x
    return np.stack([x, der], 1)


# ───────────────────────── efectos ─────────────────────────
def whoosh(d=0.55, f0=300, f1=6000):
    n = len(t(d))
    forma = np.sin(np.linspace(0, np.pi, n)) ** 1.6
    cortes = np.interp(np.linspace(0, 1, n), [0, 0.6, 1], [f0, f1, f0 * 2])
    return estereo(norm(lp_var(ruido(d), cortes) * forma, 0.8), 1)


def whoosh_corto():
    return whoosh(0.28, 600, 8000)


def pop():
    d = 0.12
    f = np.interp(t(d), [0, d], [900, 220])
    return estereo(norm(seno(f, d) * env(d, 0.001, 0.05, 3)))


def click():
    d = 0.04
    x = hp(ruido(d), 2500) * env(d, 0.0005, 0.008, 2) + 0.5 * seno(2200, d) * env(d, 0.0005, 0.01, 2)
    return estereo(norm(x, 0.7))


def golpe():
    d = 0.9
    f = np.interp(t(d), [0, 0.15, d], [120, 55, 40])
    cuerpo = seno(f, d) * env(d, 0.002, 0.35, 3)
    ataque = lp(ruido(d), 1500) * env(d, 0.001, 0.05, 3)
    return estereo(norm(cuerpo + 0.6 * ataque), 0.5)


def impacto():
    d = 0.35
    x = lp(ruido(d), 3000) * env(d, 0.001, 0.08, 3) + 0.8 * seno(np.interp(t(d), [0, d], [180, 70]), d) * env(d, 0.001, 0.15, 3)
    return estereo(norm(x), 0.3)


def ding():
    d = 1.2
    x = sum(a * seno(f, d) * env(d, 0.002, dd, 3) for f, a, dd in [(1318, 1, 1.0), (2637, 0.35, 0.5), (3951, 0.15, 0.3)])
    return estereo(norm(x, 0.6), 0.6)


def exito():
    d = 0.9
    notas = [(659, 0.0), (830, 0.09), (987, 0.18), (1318, 0.27)]
    x = np.zeros(len(t(d)))
    for f, ini in notas:
        k = int(ini * SR)
        s = seno(f, d - ini) * env(d - ini, 0.003, 0.4, 3) + 0.3 * seno(2 * f, d - ini) * env(d - ini, 0.003, 0.2, 3)
        x[k:k + len(s)] += s
    return estereo(norm(x, 0.6), 0.8)


def error():
    d = 0.45
    x = np.sign(seno(140, d)) * 0.6 + np.sign(seno(147, d)) * 0.6
    x = lp(x, 1800) * (env(d, 0.005, 0.9, 1.0) * (t(d) < 0.18) + env(d, 0.005, 0.9, 1.0) * (t(d) > 0.24))
    return estereo(norm(x, 0.55))


def tecleo():
    d = 1.6
    x = np.zeros(len(t(d)))
    tiempo = 0.0
    while tiempo < d - 0.05:
        c = click()[:, 0] * r.uniform(0.4, 1.0)
        k = int(tiempo * SR)
        x[k:k + len(c)] += c[: len(x) - k]
        tiempo += r.uniform(0.06, 0.13)
    return estereo(norm(x, 0.55), 0.4)


def subida():
    d = 1.4
    f = np.interp(t(d), [0, d], [180, 1400]) ** 1.0
    tono = seno(f, d) * 0.4 + seno(f * 1.5, d) * 0.2
    aire = lp_var(ruido(d), np.interp(np.linspace(0, 1, len(t(d))), [0, 1], [400, 9000])) * 0.6
    forma = (t(d) / d) ** 2
    return estereo(norm((tono + aire) * forma, 0.7), 1)


def sello():
    d = 0.4
    x = lp(ruido(d), 900) * env(d, 0.001, 0.06, 3) + seno(85, d) * env(d, 0.001, 0.12, 3)
    return estereo(norm(x))


def corte():
    d = 0.35
    n = len(t(d))
    cortes = np.interp(np.linspace(0, 1, n), [0, 0.2, 1], [3000, 12000, 4000])
    x = lp_var(hp(ruido(d), 1500), cortes) * env(d, 0.01, 0.2, 2.5)
    metal = seno(np.interp(t(d), [0, d], [5200, 3800]), d) * env(d, 0.002, 0.25, 3) * 0.25
    return estereo(norm(x + metal, 0.7), 1)


def monedas():
    d = 1.0
    x = np.zeros(len(t(d)))
    for _ in range(9):
        ini = r.uniform(0, 0.6)
        f = r.uniform(2400, 4200)
        dd = d - ini
        s = (seno(f, dd) + 0.5 * seno(f * 2.76, dd)) * env(dd, 0.001, 0.25, 3) * r.uniform(0.4, 1)
        k = int(ini * SR)
        x[k:k + len(s)] += s
    return estereo(norm(x, 0.5), 0.8)


def latido():
    d = 0.9
    x = np.zeros(len(t(d)))
    for ini, a in [(0.0, 1.0), (0.22, 0.7)]:
        dd = 0.25
        s = seno(np.interp(t(dd), [0, dd], [70, 45]), dd) * env(dd, 0.003, 0.12, 3) * a
        k = int(ini * SR)
        x[k:k + len(s)] += s
    return estereo(norm(x, 0.9))


# ───────────────────────── más efectos ─────────────────────────
def glitch():
    piezas = []
    for k in range(7):
        d = 0.03 + r.random() * 0.05
        if k % 2:
            piezas.append(np.sign(seno(80 + r.random() * 900, d)) * 0.5)
        else:
            piezas.append(hp(ruido(d), 2000) * 0.6)
    return estereo(norm(np.concatenate(piezas), 0.8), 0.5)


def estatica():
    return estereo(norm(hp(ruido(0.6), 1500) * env(0.6, 0.01, 0.6, 1.5), 0.6), 0.8)


def notificacion():
    a = seno(1318, 0.12) * env(0.12, 0.002, 0.12, 5)
    b = seno(1760, 0.25) * env(0.25, 0.002, 0.25, 5)
    return estereo(norm(np.concatenate([a, b]), 0.7))


def mensaje():
    p1 = seno(np.linspace(600, 1100, len(t(0.07))), 0.07) * env(0.07, 0.002, 0.07, 3)
    return estereo(norm(np.concatenate([p1, np.zeros(int(0.05 * SR)), p1 * 0.8]), 0.7))


def camara():
    c1 = hp(ruido(0.03), 3000) * env(0.03, 0.001, 0.03, 6)
    c2 = lp(ruido(0.08), 2500) * env(0.08, 0.001, 0.08, 5)
    return estereo(norm(np.concatenate([c1, np.zeros(int(0.06 * SR)), c2]), 0.8))


def caja_registradora():
    camp = sum(seno(f, 0.9) * env(0.9, 0.002, 0.9, 4) for f in (2093, 2637, 3136))
    cajon = lp(ruido(0.25), 1800) * env(0.25, 0.01, 0.25, 3)
    x = np.zeros(int(1.2 * SR))
    x[: len(cajon)] += cajon
    x[int(0.15 * SR): int(0.15 * SR) + len(camp)] += camp * 0.5
    return estereo(norm(x, 0.8), 0.4)


def boing():
    d = 0.6
    f = 180 + 260 * np.exp(-t(d) * 4) * (1 + 0.5 * np.sin(2 * np.pi * 14 * t(d)))
    return estereo(norm(seno(f, d) * env(d, 0.005, d, 3), 0.8))


def deslizar():
    d = 0.35
    return estereo(norm(lp_var(ruido(d), np.linspace(1500, 7000, len(t(d)))) * np.sin(np.linspace(0, np.pi, len(t(d)))), 0.6), 0.6)


def burbuja():
    d = 0.12
    return estereo(norm(seno(np.linspace(300, 1400, len(t(d))) ** 1.0, d) * env(d, 0.002, d, 4), 0.7))


def gota():
    d = 0.25
    return estereo(norm(seno(1200 * np.exp(-t(d) * 9) + 600, d) * env(d, 0.001, d, 7), 0.7))


def viento():
    d = 3.0
    lfo = 500 + 400 * np.sin(2 * np.pi * 0.4 * t(d)) + 200 * np.sin(2 * np.pi * 1.3 * t(d))
    return estereo(norm(lp_var(ruido(d), lfo) * np.sin(np.linspace(0, np.pi, len(t(d)))), 0.6), 1.0)


def lluvia():
    d = 3.0
    base = lp(hp(ruido(d), 800), 6000) * 0.4
    gotas = (r.random(len(t(d))) > 0.997) * r.uniform(-1, 1, len(t(d)))
    x = base + hp(gotas, 2000) * 0.8
    f = np.minimum(1, np.minimum(t(d) / 0.4, (d - t(d)) / 0.4))
    return estereo(norm(x * f, 0.55), 1.0)


def olas():
    # mar tranquilo: ruido grave que sube y baja como olas que llegan (2 olas en 4 s)
    d = 4.0
    tt = t(d)
    ola = 0.35 + 0.65 * np.clip(np.sin(2 * np.pi * tt / 2.0 - 1.2), 0, 1) ** 2
    x = lp(ruido(d), 900) * ola + hp(lp(ruido(d), 4000), 1500) * ola ** 3 * 0.25
    f = np.minimum(1, np.minimum(tt / 0.5, (d - tt) / 0.6))
    return estereo(norm(x * f, 0.5), 1.0)


def trueno():
    d = 2.5
    x = lp(ruido(d), 180) * env(d, 0.02, d, 2.5) + lp(ruido(d), 1200) * env(d, 0.001, 0.3, 4) * 0.5
    return estereo(norm(x, 0.95), 1.0)


def crujido_puerta():
    d = 1.4
    f = 90 + 40 * np.sin(2 * np.pi * 1.5 * t(d)) + 30 * np.sin(2 * np.pi * 7 * t(d))
    x = np.sign(seno(f, d)) * (r.random(len(t(d))) * 0.6 + 0.4)
    return estereo(norm(lp(x, 2500) * np.sin(np.linspace(0, np.pi, len(t(d)))), 0.6), 0.3)


def pasos():
    x = np.zeros(int(2.0 * SR))
    for k in range(4):
        p = lp(ruido(0.09), 900) * env(0.09, 0.002, 0.09, 5) + seno(70, 0.09) * env(0.09, 0.001, 0.05, 6) * 0.6
        i = int(k * 0.45 * SR)
        x[i: i + len(p)] += p * (0.9 if k % 2 else 0.7)
    return estereo(norm(x, 0.75), 0.3)


def reloj():
    x = np.zeros(int(2.0 * SR))
    for k in range(4):
        f = 2600 if k % 2 == 0 else 2000
        p = hp(ruido(0.015), 1500) * env(0.015, 0.0005, 0.015, 6) + seno(f, 0.015) * 0.3
        i = int(k * 0.5 * SR)
        x[i: i + len(p)] += p
    return estereo(norm(x, 0.6))


def alarma():
    x = np.concatenate([np.sign(seno(1000, 0.12)) * 0.4 if k % 2 == 0 else np.zeros(int(0.08 * SR)) for k in range(8)])
    return estereo(norm(lp(x, 4000), 0.6))


def sirena():
    d = 2.5
    f = 700 + 400 * np.sin(2 * np.pi * 0.8 * t(d))
    return estereo(norm(lp(np.sign(seno(f, d)), 3000) * np.minimum(1, t(d) / 0.2), 0.55), 0.6)


def explosion():
    d = 2.2
    x = lp(ruido(d), 120) * env(d, 0.003, d, 3) * 1.4 + lp(ruido(d), 2500) * env(d, 0.001, 0.4, 5) + seno(45 * np.exp(-t(d) * 1.5) + 30, d) * env(d, 0.001, 1.0, 3)
    return estereo(norm(np.tanh(x * 1.5), 0.95), 1.0)


def zap():
    d = 0.3
    return estereo(norm(np.sign(seno(np.linspace(2400, 200, len(t(d))), d)) * env(d, 0.001, d, 4) * 0.5, 0.6), 0.3)


def magia():
    x = np.zeros(int(1.3 * SR))
    notas = [1568, 1976, 2349, 2637, 3136, 3951]
    for k, f in enumerate(notas):
        p = seno(f, 0.6) * env(0.6, 0.002, 0.6, 5)
        i = int(k * 0.07 * SR)
        x[i: i + len(p)] += p * 0.5
    return estereo(norm(x + hp(ruido(1.3), 6000) * env(1.3, 0.05, 1.3, 3) * 0.15, 0.7), 0.8)


def timbre():
    x = sum(seno(f, 1.2) * env(1.2, 0.002, 1.2, 3) for f in (880, 2200, 3700)) * (1 + 0.3 * np.sign(seno(28, 1.2)))
    return estereo(norm(x, 0.6), 0.3)


def redoble():
    d = 1.6
    x = np.zeros(len(t(d)))
    k = 0
    while k * 0.045 < d - 0.1:
        g = lp(ruido(0.06), 5000) * env(0.06, 0.001, 0.06, 6)
        i = int(k * 0.045 * SR)
        x[i: i + len(g)] += g * (0.3 + 0.7 * k * 0.045 / d)
        k += 1
    return estereo(norm(x, 0.7), 0.5)


def platillo():
    d = 2.0
    return estereo(norm(hp(ruido(d), 4000) * env(d, 0.001, d, 3.5), 0.7), 1.0)


def braam():
    d = 2.4
    x = sum(np.sign(seno(f * (1 + 0.003 * k), d)) for k, f in enumerate((55, 55.4, 82.5, 110)))
    x = lp(x, 500) * env(d, 0.02, d, 2.2)
    return estereo(norm(np.tanh(x * 1.4), 0.9), 0.8)


def susurro():
    d = 1.5
    f = 1500 + 800 * np.sin(2 * np.pi * 2.2 * t(d))
    return estereo(norm(lp_var(hp(ruido(d), 1000), f) * np.sin(np.linspace(0, np.pi, len(t(d)))) ** 2, 0.4), 1.0)


def aplausos():
    d = 2.5
    x = np.zeros(len(t(d)))
    for _ in range(260):
        i = int(r.random() * (d - 0.05) * SR)
        c = hp(ruido(0.02), 900) * env(0.02, 0.0005, 0.02, 6)
        x[i: i + len(c)] += c * r.uniform(0.3, 1)
    f = np.minimum(1, np.minimum(t(d) / 0.3, (d - t(d)) / 0.8))
    return estereo(norm(x * f, 0.7), 1.0)


def victoria():
    notas = [(523, 0.12), (659, 0.12), (784, 0.12), (1046, 0.5)]
    x = np.concatenate([lp((seno(f, d) + 0.5 * np.sign(seno(f, d))) * env(d, 0.005, d, 2), 3000) for f, d in notas])
    return estereo(norm(x, 0.7), 0.4)


def fallo():
    notas = [(392, 0.3), (370, 0.3), (349, 0.3), (330, 0.9)]
    x = np.concatenate([lp(np.sign(seno(f * (1 + 0.01 * np.sin(2 * np.pi * 6 * t(d))), d)) * env(d, 0.02, d, 1.5), 1200) for f, d in notas])
    return estereo(norm(x, 0.6), 0.3)


def escritura():
    d = 1.2
    m = (np.sin(2 * np.pi * 7 * t(d)) > 0.2).astype(float)
    return estereo(norm(bp(ruido(d), 2500, 7000) * m * 0.5 if False else hp(lp(ruido(d), 7000), 2500) * m * 0.5, 0.45), 0.2)


def pagina():
    d = 0.5
    return estereo(norm(lp_var(ruido(d), np.linspace(6000, 1500, len(t(d)))) * np.sin(np.linspace(0, np.pi, len(t(d)))) ** 0.7, 0.55), 0.7)


def caida():
    d = 1.2
    return estereo(norm(seno(np.linspace(1800, 300, len(t(d))), d) * np.minimum(1, (d - t(d)) / 0.1) * 0.6, 0.55), 0.2)


def salto():
    d = 0.25
    return estereo(norm(np.sign(seno(np.linspace(250, 900, len(t(d))), d)) * env(d, 0.002, d, 3) * 0.4, 0.5))


def tic():
    return estereo(norm(seno(2200, 0.03) * env(0.03, 0.0005, 0.03, 8), 0.5))


EFECTOS = {
    "whoosh": whoosh, "whoosh-corto": whoosh_corto, "pop": pop, "click": click, "golpe": golpe,
    "impacto": impacto, "ding": ding, "exito": exito, "error": error, "tecleo": tecleo,
    "subida": subida, "sello": sello, "corte": corte, "monedas": monedas, "latido": latido,
    "glitch": glitch, "estatica": estatica, "notificacion": notificacion, "mensaje": mensaje, "camara": camara,
    "caja-registradora": caja_registradora, "boing": boing, "deslizar": deslizar, "burbuja": burbuja, "gota": gota,
    "viento": viento, "lluvia": lluvia, "olas": olas, "trueno": trueno, "crujido-puerta": crujido_puerta, "pasos": pasos,
    "reloj": reloj, "alarma": alarma, "sirena": sirena, "explosion": explosion, "zap": zap, "magia": magia,
    "timbre": timbre, "redoble": redoble, "platillo": platillo, "braam": braam, "susurro": susurro,
    "aplausos": aplausos, "victoria": victoria, "fallo": fallo, "escritura": escritura, "pagina": pagina,
    "caida": caida, "salto": salto, "tic": tic,
}


def guardar(nombre, x):
    x = np.clip(x, -1, 1)
    with wave.open(os.path.join(OUT, f"{nombre}.wav"), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype("<i2").tobytes())


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for nombre, fn in EFECTOS.items():
        guardar(nombre, fn())
        print("  +", nombre)
    print(f"{len(EFECTOS)} sound effects in remotion-app/public/sfx/" if KIT_EN else f"{len(EFECTOS)} efectos en remotion-app/public/sfx/")
