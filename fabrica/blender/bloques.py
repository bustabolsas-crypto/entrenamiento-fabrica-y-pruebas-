# PERSONAJES DE BLOQUES (propios): hechos de cajas con orillas suaves, unidas por articulaciones, con cara 2D
# que parpadea y cambia de expresión. Como controlamos cada pieza, cualquier pose sale bien: acostarse, echarse,
# mamar, comer, beber, olfatear, sentarse, saludar, señalar, hablar, festejar...
#
# En el guion:  {"id": "mama", "modelo": "bloque:perro", "alto": 0.5, "color": "#c9702f", "anim": "acostado"}
#   modelos: bloque:perro, bloque:cachorro, bloque:gato, bloque:humano, bloque:nino
#   colores extra: "colores": {"piel": "#..", "ropa": "#..", "pantalon": "#..", "pelo": "#..", "manchas": "#.."}
#   cara: "cara": "feliz" | "triste" | "sorpresa" | "enojado" | "dormido" (y en acciones: {"en": 1.5, "cara": "sorpresa"})
#
# El personaje mira hacia -Y (hacia la cámara) cuando su giro es 0, igual que los modelos importados.
import bpy
import math
from mathutils import Vector
import utiles as U

TIPOS = {'perro', 'cachorro', 'gato', 'humano', 'nino'}
CUADRUPEDOS = {'perro', 'cachorro', 'gato'}


def _rad(v):
    return [math.radians(x) for x in v]


def _mezcla(a, b, w):
    return [x + (y - x) * w for x, y in zip(a, b)]


def _suave(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def _aclarar(hexcolor, k):
    r, g, b = U.hex_srgb(hexcolor)
    f = lambda c: max(0, min(255, int(round((c + (1 - c) * k if k > 0 else c * (1 + k)) * 255))))
    return '#%02x%02x%02x' % (f(r), f(g), f(b))


class Bloque:
    """Un personaje armado con piezas. self.raiz se mueve por el mundo (lo hace actores.py); aquí solo las poses."""

    def __init__(self, tipo, alto, color, colores=None, nombre='bloque', semilla=0):
        self.tipo = tipo
        self.H = float(alto)
        self.color = color or ('#c9702f' if tipo in CUADRUPEDOS else '#3d7bd9')
        self.colores = colores or {}
        self.nombre = nombre
        self.semilla = semilla
        self.piv = {}
        self.mallas = []
        self.cara_partes = {}
        self.raiz = bpy.data.objects.new(f'{nombre}_raiz', None)
        bpy.context.scene.collection.objects.link(self.raiz)
        if tipo in CUADRUPEDOS:
            self._armar_cuadrupedo()
        else:
            self._armar_humano()

    # ---------- piezas ----------
    def _pivote(self, nombre, padre, pos):
        e = bpy.data.objects.new(f'{self.nombre}_{nombre}', None)
        bpy.context.scene.collection.objects.link(e)
        e.parent = padre
        e.location = pos
        e.rotation_mode = 'XYZ'
        self.piv[nombre] = e
        return e

    def _caja(self, nombre, padre, centro, tam, color, bisel=0.22, linea=True):
        o = U.caja(f'{self.nombre}_{nombre}', (0, 0, 0), tam, color=color, solido=False, linea=linea, bisel=min(tam) * bisel if bisel else 0)
        o.parent = padre
        o.location = centro
        o['solido'] = False
        self.mallas.append(o)
        return o

    def _armar_cuadrupedo(self):
        H = self.H
        cachorro = self.tipo == 'cachorro'
        gato = self.tipo == 'gato'
        c = self.color
        manchas = self.colores.get('manchas') or _aclarar(c, 0.55)
        oscuro = _aclarar(c, -0.35)
        pierna = 0.30 * H if not cachorro else 0.24 * H
        cab = (0.40 if cachorro else 0.32) * H
        largo = (0.62 if cachorro else 0.78) * H
        ancho = (0.36 if cachorro else 0.32) * H
        alto_c = (0.30 if cachorro else 0.30) * H
        self.dims = dict(pierna=pierna, largo=largo, ancho=ancho, alto_c=alto_c, cab=cab)
        cuerpo = self._pivote('cuerpo', self.raiz, (0, 0, pierna + alto_c * 0.5))
        self._caja('torso', cuerpo, (0, 0, 0), (ancho, largo, alto_c), c)
        self._caja('panza', cuerpo, (0, 0, -alto_c * 0.18), (ancho * 0.82, largo * 0.75, alto_c * 0.7), manchas, linea=False)
        # cabeza
        cabeza = self._pivote('cabeza', cuerpo, (0, -largo * 0.42, alto_c * 0.38))
        self._caja('craneo', cabeza, (0, -cab * 0.28, cab * 0.32), (cab, cab * 0.9, cab * 0.9), c)
        hocico = (cab * 0.52, cab * 0.42, cab * 0.34) if not gato else (cab * 0.42, cab * 0.22, cab * 0.28)
        self._caja('hocico', cabeza, (0, -cab * 0.28 - cab * 0.45 - hocico[1] * 0.35, cab * 0.12), hocico, manchas)
        self._caja('nariz', cabeza, (0, -cab * 0.28 - cab * 0.45 - hocico[1] * 0.85, cab * 0.22), (cab * 0.16, cab * 0.08, cab * 0.1), '#222222', bisel=0.3, linea=False)
        lengua = self._caja('lengua', cabeza, (0, -cab * 0.28 - cab * 0.45 - hocico[1] * 0.8, cab * -0.02), (cab * 0.14, cab * 0.16, cab * 0.03), '#e86a7a', bisel=0.3, linea=False)
        lengua.scale = (1, 0.01, 1)
        self.lengua = lengua
        for s in (-1, 1):
            oreja = self._pivote(f'oreja{s}', cabeza, (s * cab * 0.32, -cab * 0.2, cab * 0.74))
            if gato:
                self._caja(f'oreja_m{s}', oreja, (0, 0, cab * 0.14), (cab * 0.26, cab * 0.12, cab * 0.3), c)
            else:
                self._caja(f'oreja_m{s}', oreja, (s * cab * 0.04, 0, cab * 0.06 if not cachorro else -cab * 0.02), (cab * 0.24, cab * 0.12, cab * 0.32), oscuro)
                oreja.rotation_euler = (0, s * math.radians(35 if cachorro else 15), 0)
        self._cara(cabeza, (0, -cab * 0.28 - cab * 0.45 - 0.002, cab * 0.42), cab)
        frente_hocico = -cab * 0.28 - cab * 0.45 - hocico[1] * 0.35 - hocico[1] * 0.5
        self.cara_partes['boca'].location = (0, frente_hocico - 0.001, cab * 0.12 - hocico[2] * 0.25)
        self.boca_z = cab * 0.12 - hocico[2] * 0.25
        # patas (dos tramos: muslo y espinilla) — cuelgan hacia abajo desde la cadera/hombro
        for nombre, y in (('del', -largo * 0.36), ('tra', largo * 0.36)):
            for s in (-1, 1):
                p = self._pivote(f'{nombre}{s}', cuerpo, (s * ancho * 0.32, y, -alto_c * 0.3))
                g = ancho * 0.30
                self._caja(f'{nombre}_a{s}', p, (0, 0, -pierna * 0.28), (g, g, pierna * 0.62), c)
                rod = self._pivote(f'{nombre}{s}_rod', p, (0, 0, -pierna * 0.55))
                self._caja(f'{nombre}_b{s}', rod, (0, 0, -pierna * 0.26), (g * 0.9, g * 0.9, pierna * 0.55), c)
                self._caja(f'{nombre}_pie{s}', rod, (0, -g * 0.12, -pierna * 0.5), (g * 1.05, g * 1.25, pierna * 0.14), manchas, bisel=0.3)
        # cola
        cola = self._pivote('cola', cuerpo, (0, largo * 0.48, alto_c * 0.3))
        lc = (0.32 if gato else 0.22) * H * (0.7 if cachorro else 1)
        self._caja('cola_m', cola, (0, lc * 0.1, lc * 0.45), (ancho * 0.16, ancho * 0.16, lc), oscuro if not gato else c)
        self.altura_pie = pierna + alto_c * 0.5

    def _armar_humano(self):
        H = self.H
        nino = self.tipo == 'nino'
        piel = self.colores.get('piel', '#f2c29b')
        ropa = self.colores.get('ropa', self.color)
        pant = self.colores.get('pantalon', '#2f3b5c')
        pelo = self.colores.get('pelo', '#3a2a1e')
        pierna = (0.28 if nino else 0.33) * H
        torso_h = (0.30 if nino else 0.33) * H
        cab = (0.40 if nino else 0.32) * H
        ancho = 0.30 * H
        self.dims = dict(pierna=pierna, torso_h=torso_h, cab=cab, ancho=ancho)
        cuerpo = self._pivote('cuerpo', self.raiz, (0, 0, pierna))
        self._caja('torso', cuerpo, (0, 0, torso_h * 0.5), (ancho, ancho * 0.6, torso_h), ropa)
        cabeza = self._pivote('cabeza', cuerpo, (0, 0, torso_h))
        self._caja('craneo', cabeza, (0, 0, cab * 0.52), (cab, cab * 0.92, cab), piel)
        self._caja('pelo', cabeza, (0, cab * 0.06, cab * 0.95), (cab * 1.06, cab * 1.0, cab * 0.24), pelo, bisel=0.25)
        self._caja('nuca', cabeza, (0, cab * 0.38, cab * 0.62), (cab * 1.04, cab * 0.22, cab * 0.7), pelo, bisel=0.25, linea=False)
        self._cara(cabeza, (0, -cab * 0.465, cab * 0.5), cab)
        for s in (-1, 1):
            h = self._pivote(f'brazo{s}', cuerpo, (s * (ancho * 0.5 + 0.045 * H), 0, torso_h * 0.92))
            g = 0.09 * H
            self._caja(f'brazo_a{s}', h, (0, 0, -torso_h * 0.24), (g, g, torso_h * 0.5), ropa)
            codo = self._pivote(f'brazo{s}_codo', h, (0, 0, -torso_h * 0.48))
            self._caja(f'brazo_b{s}', codo, (0, 0, -torso_h * 0.2), (g * 0.92, g * 0.92, torso_h * 0.42), piel)
            p = self._pivote(f'pierna{s}', cuerpo, (s * ancho * 0.24, 0, 0))
            gp = 0.12 * H
            self._caja(f'pierna_a{s}', p, (0, 0, -pierna * 0.26), (gp, gp, pierna * 0.55), pant)
            rod = self._pivote(f'pierna{s}_rod', p, (0, 0, -pierna * 0.5))
            self._caja(f'pierna_b{s}', rod, (0, 0, -pierna * 0.24), (gp * 0.95, gp * 0.95, pierna * 0.5), pant)
            self._caja(f'zapato{s}', rod, (0, -gp * 0.15, -pierna * 0.48), (gp * 1.05, gp * 1.4, pierna * 0.12), '#2a2a2a', bisel=0.3)
        self.altura_pie = pierna

    # ---------- cara 2D (ojos, cejas, boca) ----------
    def _cara(self, padre, centro, cab):
        cx, cy, cz = centro
        ojo = cab * 0.13
        for s in (-1, 1):
            o = self._caja(f'ojo{s}', padre, (cx + s * cab * 0.2, cy, cz + cab * 0.08), (ojo, ojo * 0.25, ojo * 1.15), '#1b1b1b', bisel=0.45, linea=False)
            b = self._caja(f'brillo{s}', padre, (cx + s * cab * 0.2 + ojo * 0.18, cy - ojo * 0.14, cz + cab * 0.08 + ojo * 0.25), (ojo * 0.32, ojo * 0.1, ojo * 0.32), '#ffffff', bisel=0, linea=False)
            ceja = self._caja(f'ceja{s}', padre, (cx + s * cab * 0.2, cy - 0.001, cz + cab * 0.26), (ojo * 1.4, ojo * 0.25, ojo * 0.28), '#2b2018', bisel=0.3, linea=False)
            self.cara_partes[f'ojo{s}'] = o
            self.cara_partes[f'brillo{s}'] = b
            self.cara_partes[f'ceja{s}'] = ceja
        boca = self._caja('boca', padre, (cx, cy, cz - cab * 0.16), (cab * 0.26, ojo * 0.25, cab * 0.06), '#5a1f1f', bisel=0.4, linea=False)
        self.cara_partes['boca'] = boca
        self.ojo_z = cz + cab * 0.08
        self.cab = cab

    # ---------- poses ----------
    def _pose_cuadrupedo(self, anim, t, fase):
        """Rotaciones (grados) por pivote + sube/baja del cuerpo + giro del cuerpo. t = segundos; fase = ciclo de paso."""
        H = self.H
        d = self.dims
        p = {k: [0, 0, 0] for k in self.piv}
        cuerpo_z = 0.0
        rueda = [0, 0, 0]  # giro extra del cuerpo (acostado de lado / boca arriba)
        resp = math.sin(t * 2 * math.pi * 0.35)
        p['cola'] = [25 + 8 * math.sin(t * 6), 0, 22 * math.sin(t * 9)]
        if anim in ('caminar', 'correr'):
            a = 30 if anim == 'caminar' else 48
            for nombre, desf in (('del-1', 0), ('tra1', 0), ('del1', math.pi), ('tra-1', math.pi)):
                ang = math.sin(fase + desf) * a
                p[nombre] = [ang, 0, 0]
                p[f'{nombre}_rod'] = [max(0, -math.sin(fase + desf + 0.9)) * a * 0.9 * (-1 if nombre.startswith('del') else 1), 0, 0]
            cuerpo_z = abs(math.sin(fase)) * H * (0.02 if anim == 'caminar' else 0.05)
            p['cuerpo'] = [math.sin(fase * 2) * (2 if anim == 'caminar' else 5), 0, 0]
            p['cabeza'] = [math.sin(fase * 2) * 4, 0, 0]
            p['cola'] = [35, 0, 25 * math.sin(t * 12)]
        elif anim in ('echado', 'acostado', 'mamar', 'dormir'):
            # patas dobladas: las de adelante estiradas al frente, las de atrás recogidas; cuerpo en el piso
            for s in (-1, 1):
                p[f'del{s}'] = [-80, 0, 0]
                p[f'del{s}_rod'] = [-10, 0, 0]
                p[f'tra{s}'] = [-75, 0, s * 8]
                p[f'tra{s}_rod'] = [140, 0, 0]
            cuerpo_z = -(d['pierna'] * 0.92)
            p['cuerpo'] = [0, 0, 0]
            p['cabeza'] = [-6 + 2 * resp, 0, 0]
            p['cola'] = [-10, 0, 15 * math.sin(t * 4)]
            if anim in ('acostado', 'dormir'):
                rueda = [0, 82, 0]  # de lado: la panza queda a la vista (para que mamen los cachorros)
                cuerpo_z = -(d['pierna'] + d['alto_c'] * 0.5) + d['ancho'] * 0.5
                for s in (-1, 1):
                    # patas abiertas (las de adelante al frente, las de atrás hacia atrás): queda libre la panza para los cachorros
                    p[f'del{s}'] = [-58 * (1 if s > 0 else 0.8), 0, 0]
                    p[f'del{s}_rod'] = [-12, 0, 0]
                    p[f'tra{s}'] = [50 * (1 if s > 0 else 0.85), 0, 0]
                    p[f'tra{s}_rod'] = [18, 0, 0]
                p['cabeza'] = [-5 + 2 * resp, -70, 0] if anim == 'dormir' else [2 + 3 * resp, -55, 0]
                p['cola'] = [-80, 0, 10 * math.sin(t * 3)]  # cola estirada hacia atrás (parada se veía como un palito suelto)
            if anim == 'mamar':
                p['cabeza'] = [-12 + 7 * math.sin(t * 2 * math.pi * 2.2), 0, 0]
                p['cola'] = [20, 0, 30 * math.sin(t * 14)]
        elif anim == 'sentado':
            for s in (-1, 1):
                p[f'tra{s}'] = [-48, 0, s * 10]
                p[f'tra{s}_rod'] = [125, 0, 0]
                p[f'del{s}'] = [34, 0, 0]
            p['cuerpo'] = [-34, 0, 0]
            cuerpo_z = -d['pierna'] * 0.28
            p['cabeza'] = [26 + 2 * resp, 0, 0]
        elif anim in ('comer', 'beber'):
            for s in (-1, 1):
                p[f'del{s}'] = [-12, 0, 0]
            p['cuerpo'] = [8, 0, 0]
            vel = 2.4 if anim == 'comer' else 5.0
            amp = 10 if anim == 'comer' else 5
            p['cabeza'] = [55 + amp * math.sin(t * 2 * math.pi * vel), 0, 0]
        elif anim in ('olfatear', 'mirar'):
            p['cabeza'] = [28 if anim == 'olfatear' else 0, 0, 18 * math.sin(t * 2 * math.pi * (1.3 if anim == 'olfatear' else 0.4))]
        elif anim in ('saltar', 'festejar'):
            salto = abs(math.sin(t * 2 * math.pi * 1.4))
            cuerpo_z = salto * H * 0.18
            for s in (-1, 1):
                p[f'del{s}'] = [-35 * salto, 0, 0]
                p[f'tra{s}'] = [35 * salto, 0, 0]
            p['cola'] = [40, 0, 35 * math.sin(t * 16)]
        else:  # quieto
            p['cabeza'] = [3 * resp, 0, 6 * math.sin(t * 0.6)]
        return p, cuerpo_z, rueda

    def _pose_humano(self, anim, t, fase):
        H = self.H
        d = self.dims
        p = {k: [0, 0, 0] for k in self.piv}
        cuerpo_z = 0.0
        rueda = [0, 0, 0]
        resp = math.sin(t * 2 * math.pi * 0.3)
        for s in (-1, 1):
            p[f'brazo{s}'] = [0, s * -6, 0]
            p[f'brazo{s}_codo'] = [-8, 0, 0]
        p['cabeza'] = [2 * resp, 0, 5 * math.sin(t * 0.5)]
        if anim in ('caminar', 'correr'):
            a = 28 if anim == 'caminar' else 50
            for s, desf in ((-1, 0), (1, math.pi)):
                p[f'pierna{s}'] = [math.sin(fase + desf) * a, 0, 0]
                p[f'pierna{s}_rod'] = [max(0, math.sin(fase + desf + 1.2)) * a * 1.2, 0, 0]
                p[f'brazo{s}'] = [-math.sin(fase + desf) * a * 0.9, s * -6, 0]
                p[f'brazo{s}_codo'] = [-15 - (25 if anim == 'correr' else 0), 0, 0]
            cuerpo_z = abs(math.sin(fase)) * H * (0.015 if anim == 'caminar' else 0.04)
            p['cuerpo'] = [-4 if anim == 'caminar' else -12, 0, 0]
        elif anim == 'sentado':
            for s in (-1, 1):
                p[f'pierna{s}'] = [-90, 0, s * 4]
                p[f'pierna{s}_rod'] = [90, 0, 0]
                p[f'brazo{s}'] = [-25, s * -8, 0]
                p[f'brazo{s}_codo'] = [-45, 0, 0]
            cuerpo_z = -d['pierna'] * 0.5
        elif anim in ('acostado', 'dormir'):
            rueda = [-90, 0, 0]  # boca arriba
            cuerpo_z = -d['pierna'] + d['ancho'] * 0.32
        elif anim == 'saludar':
            p['brazo1'] = [-15, -125, 0]
            p['brazo1_codo'] = [0, -20 + 30 * math.sin(t * 2 * math.pi * 1.6), 0]
        elif anim == 'senalar':
            p['brazo1'] = [-85, -5, 0]
            p['brazo1_codo'] = [0, 0, 0]
        elif anim == 'festejar':
            salto = abs(math.sin(t * 2 * math.pi * 1.3))
            cuerpo_z = salto * H * 0.08
            for s in (-1, 1):
                p[f'brazo{s}'] = [0, -s * 160, 0]
        elif anim == 'pensar':
            p['brazo1'] = [-110, 20, 0]
            p['brazo1_codo'] = [-110, 0, 0]
            p['cabeza'] = [-6, 0, 12]
        elif anim == 'comer':
            sube = (math.sin(t * 2 * math.pi * 0.8) + 1) / 2
            p['brazo1'] = [-60 - 30 * sube, 10, 0]
            p['brazo1_codo'] = [-90 * sube - 20, 0, 0]
        return p, cuerpo_z, rueda

    def pose(self, anim, t, fase):
        if self.tipo in CUADRUPEDOS:
            return self._pose_cuadrupedo(anim, t, fase)
        return self._pose_humano(anim, t, fase)

    # ---------- caras ----------
    CARAS = {
        # ceja: (subir, inclinar°), boca: (ancho, alto, sube)
        'normal': ((0.015, -4), (1.0, 1.0, 0)),  # cejas un poco arriba: rectas y pegadas a los ojos se leían como enojado
        'feliz': ((0.02, 0), (1.3, 1.6, 0.0)),
        'triste': ((-0.01, -18), (0.7, 0.8, -0.02)),
        'sorpresa': ((0.06, 0), (0.6, 3.2, -0.02)),
        'enojado': ((-0.02, 22), (0.9, 0.8, -0.01)),
        'dormido': ((-0.01, 0), (0.5, 0.8, 0)),
        'hablar': ((0.01, 0), (1.0, 1.0, 0)),
    }

    def _poner_cara(self, f, cara, t, hablando):
        cab = self.cab
        (ceja_sube, ceja_inc), (bw, bh, bz) = self.CARAS.get(cara, self.CARAS['normal'])
        if hablando:
            bh = bh * (1 + 2.2 * abs(math.sin(t * 2 * math.pi * 3.1)))
        cerrados = cara == 'dormido'
        # parpadeo cada ~3 s (con semilla para que no parpadeen todos juntos)
        ciclo = (t + self.semilla * 0.77) % 3.1
        parpadea = ciclo < 0.12
        for s in (-1, 1):
            o = self.cara_partes[f'ojo{s}']
            o.scale = (1, 1, 0.12 if (cerrados or parpadea) else 1)
            o.keyframe_insert('scale', frame=f)
            b = self.cara_partes[f'brillo{s}']
            b.scale = (0.01, 0.01, 0.01) if (cerrados or parpadea) else (1, 1, 1)
            b.keyframe_insert('scale', frame=f)
            c = self.cara_partes[f'ceja{s}']
            if not hasattr(c, '_z0'):
                pass
            c.location.z = self.ojo_z + cab * 0.18 + cab * ceja_sube
            c.rotation_euler = (0, s * math.radians(ceja_inc), 0)
            c.keyframe_insert('location', frame=f)
            c.keyframe_insert('rotation_euler', frame=f)
        bo = self.cara_partes['boca']
        bo.scale = (bw, 1, bh)
        bo.location.z = getattr(self, 'boca_z', self.ojo_z - cab * 0.24) + cab * bz
        bo.keyframe_insert('scale', frame=f)
        bo.keyframe_insert('location', frame=f)

    # ---------- animar cuadro por cuadro ----------
    def animar(self, total, tramos, se_mueve, distancia, caras=None, habla=None, mezcla=8):
        """tramos: [(cuadro_inicio, anim)]; se_mueve(f) → bool; distancia(f) → metros recorridos (para el paso).
        caras: [(cuadro_inicio, cara)]; habla: [(f0, f1)] intervalos en que mueve la boca."""
        caras = caras or [(1, 'normal')]
        habla = habla or []
        paso = (self.dims.get('pierna', self.H * 0.3)) * 2.4
        z0 = self.piv['cuerpo'].location.z
        for f in range(1, total + 1):
            t = f / 30.0
            fase = distancia(f) / max(paso, 1e-3) * 2 * math.pi
            k = max((i for i, tr in enumerate(tramos) if tr[0] <= f), default=0)
            anim = tramos[k][1]
            if se_mueve(f):
                anim = 'correr' if anim == 'correr' else 'caminar'
            pose, cz, rueda = self.pose(anim, t, fase)
            if k > 0 and f - tramos[k][0] < mezcla * 2:
                w = _suave((f - tramos[k][0]) / (mezcla * 2))
                pa, cza, ra = self.pose(tramos[k - 1][1], t, fase)
                pose = {n: _mezcla(pa[n], pose[n], w) for n in pose}
                cz = cza + (cz - cza) * w
                rueda = _mezcla(ra, rueda, w)
            for n, rot in pose.items():
                e = self.piv[n]
                e.rotation_euler = _rad(rot) if n != 'cuerpo' else _rad([rot[0] + rueda[0], rot[1] + rueda[1], rot[2] + rueda[2]])
                e.keyframe_insert('rotation_euler', frame=f)
            c = self.piv['cuerpo']
            c.location.z = z0 + cz
            c.keyframe_insert('location', frame=f)
            # lengua afuera al beber
            if hasattr(self, 'lengua'):
                self.lengua.scale = (1, 1 if anim == 'beber' and math.sin(t * 2 * math.pi * 5) > 0 else 0.01, 1)
                self.lengua.keyframe_insert('scale', frame=f)
            kc = max((i for i, cc in enumerate(caras) if cc[0] <= f), default=0)
            cara = caras[kc][1]
            if anim in ('dormir',):
                cara = 'dormido'
            hablando = any(a <= f <= b for a, b in habla)
            self._poner_cara(f, cara, t, hablando)
        for o in self.piv.values():
            if o.animation_data and o.animation_data.action:
                for fc in _fcurves(o.animation_data.action):
                    for kp in fc.keyframe_points:
                        kp.interpolation = 'LINEAR'


def _fcurves(accion):
    try:
        out = []
        for capa in accion.layers:
            for tira in capa.strips:
                for bolsa in tira.channelbags:
                    out.extend(bolsa.fcurves)
        if out:
            return out
    except Exception:
        pass
    return list(getattr(accion, 'fcurves', []))
