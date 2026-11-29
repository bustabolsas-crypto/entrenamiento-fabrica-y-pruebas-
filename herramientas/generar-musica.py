#!/usr/bin/env python3
"""Biblioteca de música hecha 100% con código (sin derechos de nadie: es nuestra).

  npm run musica                  -> genera todo (15 tipos x 7 canciones) en remotion-app/public/musica/<tipo>/gen-XX.mp3
  npm run musica -- lofi terror   -> solo esos tipos
  npm run musica -- --cuantas 3   -> menos canciones por tipo (más rápido)

Cada canción sale de una "semilla": misma semilla = misma canción en cualquier compu.
Por eso no se suben a git: cada máquina las genera una vez (tarda unos minutos).

Instrumentos sintetizados: bombo, caja, palmas, hi-hat, bajo, pads, cuerdas, piano, cuerda pulsada
(Karplus-Strong), campanas FM, marimba, arpegiador, drones, latido, crujido de vinil. Efectos: reverb,
compresión por el bombo (sidechain), filtro, swing, humanización y masterizado suave.
"""
import os
import sys
import shutil
import subprocess
import numpy as np
from scipy.signal import lfilter, butter, sosfilt, fftconvolve
from scipy.io import wavfile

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
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SALIDA = os.path.join(RAIZ, "remotion-app", "public", "musica")

ESCALAS = {
    "mayor": [0, 2, 4, 5, 7, 9, 11],
    "menor": [0, 2, 3, 5, 7, 8, 10],
    "armonica": [0, 2, 3, 5, 7, 8, 11],
    "dorica": [0, 2, 3, 5, 7, 9, 10],
    "pentamenor": [0, 3, 5, 7, 10, 12, 15],
    "pentamayor": [0, 2, 4, 7, 9, 12, 14],
}


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def env(n, a=0.005, d=None, s=1.0, r=0.05, curva=4.0):
    """Envolvente ADSR simple en muestras."""
    na, nr = int(a * SR), int(r * SR)
    e = np.ones(n) * s
    if na:
        e[: min(na, n)] = np.linspace(0, 1, na)[: min(na, n)]
    if d is not None:
        nd = int(d * SR)
        k = np.arange(max(0, n - na))
        e[na:] = s + (1 - s) * np.exp(-curva * k / max(1, nd))
    if nr and n > nr:
        e[-nr:] *= np.linspace(1, 0, nr)
    return e


def lp(x, corte, orden=2):
    sos = butter(orden, min(corte, SR / 2 - 100) / (SR / 2), "low", output="sos")
    return sosfilt(sos, x)


def hp(x, corte, orden=2):
    sos = butter(orden, corte / (SR / 2), "high", output="sos")
    return sosfilt(sos, x)


def bp(x, f1, f2):
    sos = butter(2, [f1 / (SR / 2), min(f2, SR / 2 - 100) / (SR / 2)], "band", output="sos")
    return sosfilt(sos, x)


def saw(f, n, fase=0.0):
    t = np.arange(n) / SR
    return 2 * ((t * f + fase) % 1) - 1


def sine(f, n, fase=0.0):
    return np.sin(2 * np.pi * f * np.arange(n) / SR + fase)


class Mezcla:
    def __init__(self, segundos):
        self.n = int(segundos * SR) + SR * 3
        self.secos = {}  # pista -> (L, R)
        self.reverb = {}  # pista -> cantidad de reverb
        self.duck = {}  # pista -> cuánto baja con el bombo
        self.golpes = np.zeros(self.n)

    def pista(self, nombre, reverb=0.2, duck=0.0):
        if nombre not in self.secos:
            self.secos[nombre] = [np.zeros(self.n), np.zeros(self.n)]
            self.reverb[nombre] = reverb
            self.duck[nombre] = duck
        return self.secos[nombre]

    def poner(self, nombre, x, t, vol=1.0, pan=0.0, **kw):
        L, R = self.pista(nombre, **kw)
        i = int(t * SR)
        if i < 0:  # empieza un poquito antes del 0 (por humanizar): se recorta
            x, i = x[-i:], 0
        if i >= self.n or len(x) == 0:
            return
        x = x[: self.n - i] * vol
        L[i : i + len(x)] += x * np.cos((pan + 1) * np.pi / 4)
        R[i : i + len(x)] += x * np.sin((pan + 1) * np.pi / 4)

    def render(self, rng, cola=2.4):
        # reverb compartida: ruido estéreo que se apaga (como un salón)
        m = int(cola * SR)
        dec = np.exp(-6.0 * np.arange(m) / m)
        irL = lp(rng.standard_normal(m) * dec, 6000)
        irR = lp(rng.standard_normal(m) * dec, 6000)
        irL /= np.sqrt(np.sum(irL**2))
        irR /= np.sqrt(np.sum(irR**2))
        # sidechain: envolvente que baja cuando suena el bombo
        sc = 1 - np.clip(lfilter([1], [1, -np.exp(-1 / (0.12 * SR))], self.golpes) * 1.0, 0, 1)
        envio = [np.zeros(self.n), np.zeros(self.n)]
        sal = [np.zeros(self.n), np.zeros(self.n)]
        for k, (L, R) in self.secos.items():
            g = 1 - self.duck[k] * (1 - sc) if self.duck[k] else 1
            for c, x in enumerate((L, R)):
                sal[c] += x * g
                envio[c] += x * g * self.reverb[k]
        sal[0] += fftconvolve(envio[0], irL)[: self.n] * 0.9
        sal[1] += fftconvolve(envio[1], irR)[: self.n] * 0.9
        est = np.stack(sal, axis=1)
        est = hp(est.T, 30).T
        # masterizado: nivel parejo + saturación suave + límite
        rms = np.sqrt(np.mean(est**2)) + 1e-9
        est *= 0.16 / rms
        est = np.tanh(est * 1.2) / np.tanh(1.2)
        est /= max(1e-9, np.max(np.abs(est))) / 0.89
        return est


# ── Instrumentos ─────────────────────────────────────────────────────────────
def bombo(dur=0.45, tono=52, golpe=1.0):
    n = int(dur * SR)
    f = tono + 90 * np.exp(-np.arange(n) / (0.025 * SR))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-np.arange(n) / (0.16 * SR))
    clic = lp(np.random.default_rng(1).standard_normal(n), 3000) * np.exp(-np.arange(n) / (0.004 * SR)) * 0.4
    return np.tanh((x + clic) * 1.6 * golpe)


def caja(rng, dur=0.25, tono=190):
    n = int(dur * SR)
    ruido = bp(rng.standard_normal(n), 1200, 9000) * np.exp(-np.arange(n) / (0.07 * SR))
    cuerpo = sine(tono, n) * np.exp(-np.arange(n) / (0.05 * SR))
    return ruido * 0.7 + cuerpo * 0.5


def palmas(rng, dur=0.3):
    n = int(dur * SR)
    x = np.zeros(n)
    for k, d in enumerate([0, 0.011, 0.022]):
        i = int(d * SR)
        x[i:] += bp(rng.standard_normal(n - i), 900, 5000) * np.exp(-np.arange(n - i) / ((0.008 if k < 2 else 0.09) * SR))
    return x * 0.8


def hihat(rng, abierto=False):
    n = int((0.3 if abierto else 0.06) * SR)
    return hp(rng.standard_normal(n), 7000) * np.exp(-np.arange(n) / ((0.09 if abierto else 0.015) * SR)) * 0.5


def tom(f=110, dur=0.6):
    n = int(dur * SR)
    fr = f * (1 + 0.6 * np.exp(-np.arange(n) / (0.03 * SR)))
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-np.arange(n) / (0.22 * SR))


def bajo(m, dur, brillo=900, tipo="saw"):
    n = int(dur * SR)
    f = hz(m)
    x = saw(f, n) * 0.6 + sine(f, n) * 0.6 if tipo == "saw" else sine(f, n) + 0.15 * sine(2 * f, n)
    return lp(x, brillo) * env(n, 0.005, d=dur * 0.9, s=0.6, r=0.04)


def pad(m_lista, dur, brillo=2200, ataque=0.6, detune=0.12):
    n = int(dur * SR)
    x = np.zeros(n)
    for m in m_lista:
        for d in (-detune, 0, detune):
            x += saw(hz(m + d), n, fase=(m * 0.37 + d) % 1)
    x = lp(x / (3 * len(m_lista)), brillo)
    return x * env(n, ataque, s=1.0, r=min(0.8, dur * 0.4))


def cuerdas(m_lista, dur, brillo=3000):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for m in m_lista:
        vib = 1 + 0.004 * np.sin(2 * np.pi * 5.2 * t)
        for d in (-0.08, 0.0, 0.07):
            x += 2 * ((np.cumsum(hz(m + d) * vib) / SR) % 1) - 1
    x = lp(x / (3 * len(m_lista)), brillo)
    return x * env(n, 0.35, s=1.0, r=0.5)


def piano(m, dur, vel=0.8):
    n = int(min(dur + 1.2, 4.0) * SR)
    f = hz(m)
    x = np.zeros(n)
    for h, a in enumerate([1, 0.55, 0.3, 0.18, 0.1, 0.06], start=1):
        fh = f * h * (1 + 0.0004 * h * h)
        x += a * sine(fh, n) * np.exp(-np.arange(n) / ((1.6 / h**0.6) * SR))
    golpe = hp(np.random.default_rng(int(m)).standard_normal(n), 2000) * np.exp(-np.arange(n) / (0.003 * SR)) * 0.08
    x = (x + golpe) * vel
    corte = int(dur * SR)
    if corte < n:  # soltar la tecla
        x[corte:] *= np.exp(-np.arange(n - corte) / (0.12 * SR))
    return x * 0.5


def pulsada(m, dur, brillo=0.5, rng=None):
    """Cuerda pulsada (Karplus-Strong): ukulele, guitarra, pizzicato, arpa."""
    n = int(min(dur + 0.8, 3.0) * SR)
    f = hz(m)
    N = max(2, int(SR / f))
    exc = np.zeros(n)
    r = rng or np.random.default_rng(int(m * 7))
    exc[:N] = lp(r.uniform(-1, 1, N), 2000 + 6000 * brillo)
    a = np.zeros(N + 2)
    a[0] = 1
    a[N] = -0.497
    a[N + 1] = -0.497
    return lfilter([1], a, exc) * 0.6


def campana(m, dur, indice=3.0):
    """Campana / glockenspiel por FM."""
    n = int(min(dur + 1.5, 4) * SR)
    t = np.arange(n) / SR
    f = hz(m)
    mod = indice * np.exp(-t * 3) * np.sin(2 * np.pi * f * 3.5 * t)
    return np.sin(2 * np.pi * f * t + mod) * np.exp(-t * 2.2) * 0.45


def marimba(m, dur):
    n = int(min(dur + 0.4, 1.2) * SR)
    t = np.arange(n) / SR
    f = hz(m)
    return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 30)) * np.exp(-t * 6) * 0.6


def dron(m, dur, rng):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for d in (-0.15, 0, 0.13, 12.05, 6.9):
        x += saw(hz(m + d), n) * (0.5 if d > 6 else 1)
    lfo = 300 + 250 * (1 + np.sin(2 * np.pi * 0.05 * t + rng.uniform(0, 6)))
    # filtro que se mueve lento (por bloques)
    y = np.zeros(n)
    blo = SR // 4
    for i in range(0, n, blo):
        y[i : i + blo] = lp(x[i : i + blo + 2000], lfo[i])[: len(y[i : i + blo])]
    y += lp(rng.standard_normal(n), 400) * 0.15
    return y / 5 * env(n, 2.0, s=1.0, r=2.0)


def latido(dur=0.6):
    return np.concatenate([bombo(0.25, 45, 0.8), np.zeros(int(0.12 * SR)), bombo(0.3, 42, 0.6)])


def crujido(rng, segundos):
    n = int(segundos * SR)
    x = lp(rng.standard_normal(n), 3000) * 0.012
    pops = (rng.random(n) > 0.9993).astype(float) * rng.uniform(-0.5, 0.5, n)
    return x + lp(pops, 5000)


def subida(seg):
    n = int(seg * SR)
    t = np.arange(n) / SR
    x = hp(np.random.default_rng(5).standard_normal(n), 800) * (t / seg) ** 2 * 0.35
    return x + saw(200 + 600 * (t / seg) ** 2, n) * 0.04 * (t / seg)


# ── Armonía ──────────────────────────────────────────────────────────────────
def acorde(tonica, escala, grado, notas=3, octava=0):
    esc = ESCALAS[escala]
    out = []
    for k in range(notas):
        g = grado + 2 * k
        out.append(tonica + 12 * octava + esc[g % 7] + 12 * (g // 7))
    return out


# ── Géneros ──────────────────────────────────────────────────────────────────
GENEROS = {
    "alegre": dict(bpm=(108, 122), escala="mayor", progs=[[0, 4, 5, 3], [0, 3, 4, 3], [5, 3, 0, 4]], swing=0.0),
    "energetica": dict(bpm=(122, 128), escala="menor", progs=[[0, 5, 2, 6], [0, 3, 5, 4], [5, 3, 0, 4]], swing=0.0),
    "lofi": dict(bpm=(72, 86), escala="dorica", progs=[[1, 4, 0, 5], [0, 5, 3, 4], [3, 2, 1, 0]], swing=0.18),
    "epica": dict(bpm=(84, 100), escala="menor", progs=[[0, 5, 2, 6], [0, 6, 5, 6], [0, 3, 5, 4]], swing=0.0),
    "cinematica": dict(bpm=(70, 90), escala="menor", progs=[[0, 5, 3, 4], [5, 3, 0, 6], [0, 2, 5, 4]], swing=0.0),
    "suspenso": dict(bpm=(96, 112), escala="armonica", progs=[[0, 0, 5, 4], [0, 5, 0, 4], [0, 1, 0, 4]], swing=0.0),
    "misterio": dict(bpm=(70, 84), escala="menor", progs=[[0, 5, 0, 6], [0, 3, 0, 5], [5, 6, 0, 0]], swing=0.0),
    "terror": dict(bpm=(60, 70), escala="armonica", progs=[[0, 1, 0, 4]], swing=0.0),
    "corporativa": dict(bpm=(100, 112), escala="mayor", progs=[[0, 5, 3, 4], [0, 4, 5, 3], [3, 4, 0, 0]], swing=0.0),
    "noticias": dict(bpm=(112, 124), escala="menor", progs=[[0, 5, 3, 4], [0, 0, 5, 6], [0, 3, 0, 4]], swing=0.0),
    "tecno": dict(bpm=(96, 112), escala="menor", progs=[[0, 5, 2, 6], [0, 6, 5, 6], [5, 3, 0, 4]], swing=0.0),
    "infantil": dict(bpm=(116, 128), escala="mayor", progs=[[0, 3, 4, 0], [0, 5, 3, 4], [0, 4, 0, 4]], swing=0.0),
    "emotiva": dict(bpm=(64, 76), escala="mayor", progs=[[5, 3, 0, 4], [0, 4, 5, 3], [3, 0, 4, 5]], swing=0.0),
    "divertida": dict(bpm=(124, 136), escala="mayor", progs=[[0, 3, 0, 4], [0, 5, 1, 4], [0, 0, 3, 4]], swing=0.12),
    "documental": dict(bpm=(84, 96), escala="mayor", progs=[[0, 3, 5, 4], [5, 3, 0, 4], [0, 4, 3, 3]], swing=0.0),
}


def componer(genero, semilla, segundos=80):
    g = GENEROS[genero]
    rng = np.random.default_rng(semilla * 7919 + sum(ord(ch) * (i + 1) for i, ch in enumerate(genero)))
    np.random.seed(semilla)
    bpm = rng.integers(g["bpm"][0], g["bpm"][1] + 1)
    beat = 60.0 / bpm
    compas = 4 * beat
    tonica = int(rng.integers(45, 53))  # La2 a Do#3
    esc = g["escala"]
    prog = g["progs"][rng.integers(len(g["progs"]))]
    compases = int(round(segundos / compas / 4)) * 4
    # forma: intro 4, A, B (más lleno), A, final 4
    resto = compases - 8
    partes = ["intro"] * 4 + ["A"] * (resto // 3) + ["B"] * (resto - 2 * (resto // 3)) + ["A2"] * (resto // 3) + ["final"] * 4
    mx = Mezcla(compases * compas)
    sw = g["swing"]

    def t8(c, k):  # tiempo de la k-ésima corchea del compás c (con swing)
        return c * compas + k * beat / 2 + (sw * beat / 2 if k % 2 else 0)

    def t16(c, k):
        return c * compas + k * beat / 4

    lleno = {"intro": 0.35, "A": 0.75, "B": 1.0, "A2": 0.8, "final": 0.4}
    arp_patron = rng.permutation([0, 1, 2, 1, 0, 2, 1, 2])
    melodia_ritmo = rng.choice([0, 1], size=16, p=[0.45, 0.55])

    for c, parte in enumerate(partes):
        L = lleno[parte]
        grado = prog[c % len(prog)]
        ac = acorde(tonica, esc, grado, 4 if genero in ("lofi", "emotiva", "corporativa") else 3, 1)
        raiz = tonica + ESCALAS[esc][grado % 7] - (12 if ESCALAS[esc][grado % 7] > 6 else 0)
        hum = lambda: rng.normal(0, 0.006)  # humanizar
        final = parte == "final"

        # ── batería ──
        if genero in ("energetica", "noticias") and parte != "intro":
            for b in range(4):
                mx.poner("bombo", bombo(), c * compas + b * beat, 0.9 * (0.6 if final else 1))
                mx.golpes[int((c * compas + b * beat) * SR)] = 1
            for k in range(8):
                mx.poner("hat", hihat(rng, abierto=k % 2 == 1), t8(c, k) + hum(), 0.2 if k % 2 else 0.1, pan=0.3, reverb=0.05)
            if genero == "energetica":
                for b in (1, 3):
                    mx.poner("caja", palmas(rng), c * compas + b * beat, 0.7, reverb=0.25)
            else:
                mx.poner("caja", tom(98), c * compas, 0.6, reverb=0.3)
        elif genero in ("alegre", "corporativa", "divertida", "infantil", "tecno", "lofi") and parte not in ("intro",):
            patron_bombo = [0, 2.5] if genero in ("lofi",) else [0, 2] if genero in ("corporativa", "infantil") else [0, 1.5, 2]
            for b in patron_bombo:
                tb = c * compas + b * beat + (sw * beat / 2 if b % 1 else 0)
                mx.poner("bombo", bombo(golpe=0.8 if genero == "lofi" else 1), tb, 0.8 if not final else 0.5)
                mx.golpes[int(tb * SR)] = 1
            for b in (1, 3):
                pieza = palmas(rng) if genero in ("alegre", "divertida", "infantil") else caja(rng)
                mx.poner("caja", lp(pieza, 3500) if genero == "lofi" else pieza, c * compas + b * beat + hum(), 0.55, reverb=0.25)
            for k in range(8):
                mx.poner("hat", hihat(rng), t8(c, k) + hum(), (0.25 if k % 2 == 0 else 0.15) * L, pan=-0.25, reverb=0.05)
        elif genero == "epica" and parte in ("A", "B", "A2"):
            for k in (0, 3, 6) if parte != "B" else (0, 3, 6, 7):
                mx.poner("bombo", tom(70 if k == 0 else 90, 0.9), t8(c, k), 0.9, reverb=0.4)
            if parte == "B":
                for k in range(8):
                    mx.poner("caja", tom(160, 0.3), t8(c, k), 0.25, pan=0.4, reverb=0.4)
        elif genero == "suspenso":
            for k in range(16):
                mx.poner("hat", hihat(rng), t16(c, k), 0.12 if k % 4 else 0.22, pan=0.2, reverb=0.1)
            if parte in ("B", "A2"):
                for b in (0, 2):
                    mx.poner("bombo", bombo(0.5, 45), c * compas + b * beat, 0.7)
        elif genero == "documental" and parte != "intro":
            for b in (0, 2):
                mx.poner("bombo", bombo(0.5, 50, 0.6), c * compas + b * beat, 0.5, reverb=0.2)

        # ── bajo ──
        if genero in ("energetica", "noticias", "tecno"):
            for k in range(8):
                if parte == "intro" and k % 2:
                    continue
                n_ = raiz + (12 if k % 2 and genero == "energetica" else 0)
                mx.poner("bajo", bajo(n_, beat / 2 * 0.9, 700), t8(c, k), 0.55, reverb=0.02, duck=0.6)
        elif genero in ("alegre", "corporativa", "documental", "infantil"):
            for b, m_ in ((0, raiz), (1.5, raiz + 7), (2, raiz), (3, raiz + 12 if genero == "infantil" else raiz + 7)):
                if parte == "intro" and b:
                    continue
                mx.poner("bajo", bajo(m_, beat * 0.8, 600, "sine"), c * compas + b * beat, 0.5, reverb=0.02, duck=0.4)
        elif genero == "divertida":
            for k in range(8):
                m_ = raiz + [0, 12, 7, 12, 0, 12, 9, 7][k]
                mx.poner("bajo", pulsada(m_ - 12, beat / 2, 0.2, rng), t8(c, k), 0.8, reverb=0.05)
        elif genero == "lofi":
            mx.poner("bajo", bajo(raiz, compas * 0.45, 500, "sine"), c * compas, 0.6, reverb=0.02, duck=0.3)
            mx.poner("bajo", bajo(raiz + 7, compas * 0.4, 500, "sine"), c * compas + 2.5 * beat + sw * beat / 2, 0.45, reverb=0.02, duck=0.3)
        elif genero in ("epica", "cinematica", "emotiva", "misterio", "suspenso") and parte != "intro":
            mx.poner("bajo", bajo(raiz - 12 if genero == "epica" else raiz, compas * 0.98, 400, "sine"), c * compas, 0.55, reverb=0.1)

        # ── armonía ──
        if genero in ("lofi", "emotiva", "corporativa", "cinematica"):
            # piano: acorde o arpegio suave
            if genero == "lofi":
                for b in (0, 2.5):
                    for j, m_ in enumerate(ac):
                        mx.poner("piano", lp(piano(m_, beat * 1.4, 0.5), 2500), c * compas + b * beat + j * 0.012 + hum(), 0.8, pan=-0.2 + j * 0.13, reverb=0.35)
            else:
                pasos = 8 if genero == "corporativa" else 4
                for k in range(pasos):
                    m_ = ac[arp_patron[k % len(arp_patron)] % len(ac)] + (12 if genero == "corporativa" and k % 4 == 3 else 0)
                    mx.poner("piano", piano(m_, compas / pasos * 1.5, 0.55 * (0.7 + 0.3 * L)), c * compas + k * compas / pasos + hum(), 0.75, pan=-0.15, reverb=0.45)
        if genero in ("epica", "cinematica", "emotiva", "documental", "misterio") and parte != "intro" or genero in ("cinematica", "emotiva", "misterio"):
            mx.poner("cuerdas", cuerdas([m_ + (12 if genero == "emotiva" else 0) for m_ in ac], compas * 1.02, 2500 + 1500 * L), c * compas, 0.32 * L + 0.08, pan=0.15, reverb=0.6)
        if genero in ("energetica", "tecno", "noticias", "alegre", "suspenso", "misterio"):
            brillo = 1200 + 3800 * L
            mx.poner("pad", pad(ac, compas * 1.02, brillo, 0.05 if genero == "energetica" else 0.4), c * compas, 0.22 if genero in ("energetica", "tecno") else 0.15, pan=-0.1, reverb=0.5, duck=0.7 if genero in ("energetica", "tecno") else 0.2)
        if genero in ("alegre", "infantil", "divertida"):
            # rasgueo de "ukulele"
            for k, b in enumerate([0, 1, 1.5, 2.5, 3]):
                for j, m_ in enumerate(ac):
                    mx.poner("cuerda", pulsada(m_ + 12, beat, 0.6, rng), c * compas + b * beat + j * 0.014 + hum(), 0.45 if k % 2 == 0 else 0.3, pan=0.25, reverb=0.2)

        # ── melodía / adornos ──
        esc_m = ESCALAS["pentamayor" if esc == "mayor" else "pentamenor"]
        if genero in ("tecno", "energetica", "noticias") and parte in ("A", "B", "A2"):
            for k in range(16):
                m_ = ac[arp_patron[k % 8] % len(ac)] + 12
                x = lp(saw(hz(m_), int(beat / 4 * SR)) * env(int(beat / 4 * SR), 0.002, d=0.08, s=0.2, r=0.02), 3500 if genero != "noticias" else 2200)
                mx.poner("arpegio", x, t16(c, k), 0.18 * L, pan=0.35 * np.sin(k), reverb=0.35, duck=0.5)
        if genero in ("infantil", "misterio", "documental", "corporativa", "alegre") and parte in ("A", "B", "A2"):
            instr = campana if genero in ("infantil", "misterio") else marimba
            for k in range(8):
                if melodia_ritmo[(c * 8 + k) % 16] and rng.random() < 0.75:
                    m_ = tonica + 24 + esc_m[int(rng.integers(0, 6))] + (12 if genero == "infantil" else 0)
                    mx.poner("melodia", instr(m_, beat / 2), t8(c, k) + hum(), 0.32 if genero != "misterio" else 0.2, pan=-0.3, reverb=0.55)
        if genero == "epica" and parte == "B":
            for k in (0, 3, 6):
                mx.poner("metales", lp(pad([ac[0] + 12, ac[2] + 12], beat * 1.4, 1800, 0.05, 0.05), 1800), t8(c, k), 0.35, reverb=0.5)
        if genero == "suspenso":
            for k in range(8):
                m_ = raiz + 12 + [0, 1, 0, 3, 0, 1, 0, 7][k]
                mx.poner("ostinato", pulsada(m_, beat / 2, 0.35, rng), t8(c, k), 0.5 * (0.5 + 0.5 * L), pan=0.2, reverb=0.3)

        # ── terror: drones, latidos, golpes ──
        if genero == "terror":
            if c % 4 == 0:
                mx.poner("dron", dron(tonica - 12 + [0, 1, 6][c // 4 % 3], compas * 4.2, rng), c * compas, 0.6, reverb=0.7)
            if parte in ("A", "B", "A2") and c % 2 == 0:
                mx.poner("latido", latido(), c * compas, 0.7, reverb=0.3)
            if rng.random() < 0.25:
                mx.poner("campana", campana(tonica + 36 + int(rng.choice([1, 6, 11])), 2, 6), c * compas + rng.uniform(0, compas), 0.15, pan=rng.uniform(-0.8, 0.8), reverb=0.9)
        if genero == "misterio" and c % 4 == 0:
            mx.poner("dron", dron(tonica - 12, compas * 4.2, rng) * 0.5, c * compas, 0.5, reverb=0.6)

        # subida antes de la parte fuerte
        if parte == "A" and partes[min(c + 1, len(partes) - 1)] == "B" and genero in ("energetica", "epica", "tecno", "noticias", "cinematica"):
            mx.poner("fx", subida(compas), c * compas, 0.8, reverb=0.4)

    if genero == "lofi":
        mx.poner("vinil", crujido(rng, compases * compas), 0, 1.0, reverb=0.0)
    return mx.render(rng), bpm


def guardar(audio, ruta_mp3):
    wav = ruta_mp3[:-4] + ".wav"
    wavfile.write(wav, SR, (audio * 32767).astype(np.int16))
    if shutil.which("ffmpeg"):
        # desvanecido final y mp3 de 160 kbps
        dur = len(audio) / SR
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-af", f"afade=t=in:d=0.6,afade=t=out:st={dur - 4:.2f}:d=4", "-b:a", "160k", ruta_mp3], check=True)
        os.remove(wav)
        return ruta_mp3
    return wav


def main():
    args = sys.argv[1:]
    cuantas = 7
    if "--cuantas" in args:
        i = args.index("--cuantas")
        cuantas = int(args[i + 1])
        args = args[:i] + args[i + 2 :]
    generos = [a for a in args if a in GENEROS] or list(GENEROS)
    for gen in generos:
        carpeta = os.path.join(SALIDA, gen)
        os.makedirs(carpeta, exist_ok=True)
        for s in range(1, cuantas + 1):
            ruta = os.path.join(carpeta, f"gen-{s:02d}.mp3")
            if os.path.exists(ruta) and "--rehacer" not in sys.argv:
                continue
            audio, bpm = componer(gen, s)
            guardar(audio, ruta)
            print(f"  ✓ {gen}/gen-{s:02d}  ({bpm} bpm, {len(audio) / SR:.0f} s)", flush=True)
    print("Done: music in remotion-app/public/musica/" if KIT_EN else "Listo: música en remotion-app/public/musica/")


if __name__ == "__main__":
    main()
