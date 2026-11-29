# Personajes del cine 3D: caminan por donde se puede, pisan el piso, voltean suave y mezclan animaciones.
import bpy
import math
from mathutils import Vector
import utiles as U
import bloques as BQ

# Nombre en español → nombres que traen los modelos (Quaternius, Kenney, KayKit)
ANIMS = {
    'quieto': ['idle', 'idle_a', 'idle_neutral', '2h_melee_idle'],
    'caminar': ['walk', 'walking_a', 'walking_b', 'walking_c'],
    'correr': ['gallop', 'sprint', 'running_a', 'running_b', 'run'],
    'comer': ['eating', 'eat'],
    'acostado': ['death', 'die', 'death_a_pose', 'lie_idle', 'death_a'],
    'sentado': ['sit', 'sit_floor_idle', 'sit_chair_idle', 'sitting'],
    'saludar': ['wave', 'cheer', 'emote-yes', 'interact'],
    'si': ['emote-yes', 'yes'],
    'no': ['emote-no', 'no'],
    'festejar': ['cheer', 'jump_full_short', 'gallop_jump', 'jump'],
    'saltar': ['jump_full_short', 'gallop_jump', 'jump', 'jump_full_long'],
    'agarrar': ['pick-up', 'pickup', 'interact', 'interact-right'],
    'caer': ['death', 'die', 'death_a'],
    'golpear': ['attack-melee-right', '1h_melee_attack_chop', 'attack', 'punch_right'],
    'patear': ['attack-kick-right', 'kick_right'],
    'cabeza_abajo': ['idle_2_headlow', 'idle_2'],
    'sorpresa': ['idle_hitreact_left', 'hit_a', 'idle_hitreact_right'],
    'mirar': ['idle_2', 'idle_b'],
}
# Animaciones que se quedan en su última pose
UNA_VEZ = {'acostado', 'caer'}


def _limpio(nombre):
    return nombre.lower().split('|')[-1]


def buscar_accion(acciones, anim):
    quiero = ANIMS.get(anim, [anim])
    for q in quiero:
        for a in acciones:
            if _limpio(a.name) == q:
                return a
    for q in quiero:
        for a in acciones:
            if q in _limpio(a.name):
                return a
    for a in acciones:
        if 'idle' in _limpio(a.name):
            return a
    return acciones[0] if acciones else None


def _suave(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def _angulo_corto(a, b):
    d = (b - a + math.pi) % math.tau - math.pi
    return a + d


class Actor:
    """{id, modelo, alto?, color?, en:[x,z], mira?, anim?, ir?: [x,z] | [[x,z],...], vel?: caminar|correr|m/s,
        sale?: segundo en que empieza a moverse, aparece?, acciones?: [{en, anim}]}"""

    def __init__(self, d, i, esc, mapa, pisos, total):
        self.d = d
        self.id = d.get('id', f'actor{i}')
        self.total = total
        self.pisos = pisos
        nombre = d['modelo']
        self.bloque = None
        if str(nombre).startswith('bloque:'):
            self._armar_bloque(d, i)
            self.mapa = mapa
            return
        antes = set(bpy.data.actions)
        self.raiz, nuevos = U.importar(nombre)
        U.colocar(self.raiz, nuevos, nombre, d.get('alto'), d.get('escala'))
        U.convertir_materiales(self.raiz, d.get('color'))
        self.alto = (U.caja_limite(nuevos)[1].z - U.caja_limite(nuevos)[0].z) or 1.0
        mn, mx = U.caja_limite(nuevos)
        self.radio = max(mx.x - mn.x, mx.y - mn.y) * 0.32
        # largo del CUERPO (cabeza y cola incluidas) para que los demás lo rodeen completo.
        # Va aparte de self.largo, que después es lo que camina: antes se pisaban y quien estaba quieto medía 0 (el cachorro atravesaba a la mamá)
        self.cuerpo_largo = max(mx.x - mn.x, mx.y - mn.y)
        self.largo = self.cuerpo_largo
        self.armadura = next((o for o in nuevos if o.type == 'ARMATURE'), None)
        # solo las animaciones que trajo este modelo
        self.acciones = [a for a in bpy.data.actions if a not in antes]
        self.cuadrupedo = any('gallop' in _limpio(a.name) for a in self.acciones)
        x, z = d.get('en', [0, 0])
        self.inicio = U.B(x, z)
        self.mapa = mapa
        if d.get('cachorro'):
            self._cachorro()

    def _armar_bloque(self, d, i):
        """Personaje de bloques propio (bloques.py): poses hechas por nosotros, cara 2D con expresiones."""
        tipo = str(d['modelo']).split(':', 1)[1] or 'perro'
        if d.get('cachorro') and tipo == 'perro':
            tipo = 'cachorro'
        alto = float(d.get('alto', {'perro': 0.5, 'cachorro': 0.2, 'gato': 0.3, 'humano': 1.7, 'nino': 1.2}.get(tipo, 0.5)))
        self.bloque = BQ.Bloque(tipo, alto, d.get('color'), d.get('colores'), nombre=self.id, semilla=i)
        self.raiz = self.bloque.raiz
        self.alto = alto
        dm = self.bloque.dims
        if tipo in BQ.CUADRUPEDOS:
            self.cuerpo_largo = dm['largo'] + dm['cab'] * 0.9
            self.radio = dm['ancho'] * 0.75
        else:
            self.cuerpo_largo = dm['ancho'] * 1.1
            self.radio = dm['ancho'] * 0.6
        self.largo = self.cuerpo_largo
        self.armadura = None
        self.acciones = []
        self.cuadrupedo = tipo in BQ.CUADRUPEDOS
        x, z = d.get('en', [0, 0])
        self.inicio = U.B(x, z)
        self.mapa = None

    def _cachorro(self):
        """Proporciones de cachorro: cabeza grande, cola corta, cuerpo gordito."""
        arm = self.armadura
        if not arm:
            return
        for pb in arm.pose.bones:
            n = pb.name.lower()
            if n == 'head':
                pb.scale = (1.5, 1.5, 1.5)
            elif n.startswith('tail'):
                pb.scale = (0.8, 0.8, 0.8)
            elif n in ('torso', 'body'):
                pb.scale = (1.12, 1.0, 1.12)
        self.sin_escala = {'head', 'tail1', 'tail2', 'tail3', 'tail', 'torso', 'body'}

    def planear(self, otros):
        """Calcula el camino rodeando muebles, paredes y a los demás personajes (los que están quietos al inicio)."""
        # cada quien que está quieto estorba con TODO su largo (antes un círculo chico: el cachorro le atravesaba la cabeza a la mamá)
        circulos = [(o.inicio.x, o.inicio.y, o.cuerpo_largo * 0.5) for o in otros if o is not self and not o.d.get('ir') and not o.d.get('junto')]
        # puede brincar cosas de hasta ~70% de su altura (un cachorro de 20 cm brinca una tablita de 12)
        self.salto = float(self.d.get('salto', self.alto * 0.7))
        self.mapa.con_otros(circulos, max(0.04, self.radio), self.salto, self.alto)
        self._planear()
        self.brincos = self.mapa.bajos()

    # --- trayecto ---
    def _planear(self):
        d = self.d
        destinos = d.get('ir')
        puntos = [(self.inicio.x, self.inicio.y)]
        if destinos:
            if isinstance(destinos[0], (int, float)):
                destinos = [destinos]
            for x, z in destinos:
                p = U.B(x, z)
                camino = self.mapa.camino(puntos[-1], (p.x, p.y))
                puntos.extend(camino[1:])
        self.puntos = puntos
        largo = sum(math.dist(puntos[k], puntos[k + 1]) for k in range(len(puntos) - 1))
        self.largo = largo
        vel = d.get('vel', 'caminar')
        base = {'caminar': 1.35 if self.cuadrupedo else 0.75, 'correr': 3.6 if self.cuadrupedo else 1.9}
        self.modo = 'correr' if vel == 'correr' else 'caminar'
        self.vel_base = base[self.modo] * self.alto
        self.vel = float(vel) if isinstance(vel, (int, float)) else self.vel_base
        if d.get('dura') and largo > 0:
            self.vel = largo / float(d['dura'])
        self.f_sale = int(round(float(d.get('sale', 0.25)) * 30)) + 1
        self.f_llega = self.f_sale + (int(math.ceil(largo / max(self.vel, 1e-3) * 30)) if largo > 0.01 else 0)

    def _punto_en(self, dist):
        p = self.puntos
        for k in range(len(p) - 1):
            seg = math.dist(p[k], p[k + 1])
            if dist <= seg or k == len(p) - 2:
                t = 0 if seg < 1e-6 else min(1, dist / seg)
                return (p[k][0] + (p[k + 1][0] - p[k][0]) * t, p[k][1] + (p[k + 1][1] - p[k][1]) * t), (p[k + 1][0] - p[k][0], p[k + 1][1] - p[k][1])
            dist -= seg
        return p[-1], (0, 0)

    def posicion(self, f):
        """(x, y, z) en Blender en el cuadro f."""
        if self.largo < 0.01 or f <= self.f_sale:
            x, y = self.puntos[0]
        elif f >= self.f_llega:
            x, y = self.puntos[-1]
        else:
            # acelera al arrancar y frena al llegar (0.3 s): perfil de velocidad en trapecio
            dur = self.f_llega - self.f_sale
            t = (f - self.f_sale) / dur
            r = min(9 / dur, 0.45)
            v = 1 / (1 - r)
            if t < r:
                s = v * t * t / (2 * r)
            elif t > 1 - r:
                s = 1 - v * (1 - t) ** 2 / (2 * r)
            else:
                s = v * (r / 2 + t - r)
            (x, y), _ = self._punto_en(max(0, min(1, s)) * self.largo)
        z = U.altura_piso(self.pisos, x, y)
        # brinco: al pasar sobre algo bajito sube en arco por encima
        for mn, mx in getattr(self, 'brincos', []):
            dx = max(mn.x - x, 0, x - mx.x)
            dy = max(mn.y - y, 0, y - mx.y)
            d = math.hypot(dx, dy)
            r = max(0.12, self.alto * 0.9)
            if d < r:
                t = 1 - d / r
                z = max(z, (mx.z + 0.03) * math.sin(t * math.pi / 2) ** 0.8)
        return Vector((x, y, z))

    def brincando(self, f):
        p = self.posicion(f)
        return p.z > U.altura_piso(self.pisos, p.x, p.y) + 0.02

    def giro_en(self, f):
        """Hacia dónde mira (radianes, 0 = hacia -Y) en el cuadro f. La cámara lo usa para ver la cara."""
        g = getattr(self, 'giros', None)
        return g[max(0, min(len(g), f) - 1)] if g else math.radians(self.d.get('mira', 0))

    def se_mueve(self, f):
        return self.largo > 0.01 and self.f_sale < f < self.f_llega

    # --- animación ---
    def animar(self):
        r = self.raiz
        mira0 = math.radians(self.d.get('mira', 0))
        giro = mira0
        z_suave = None
        prev = None
        self.giros = []
        for f in range(1, self.total + 1):
            p = self.posicion(f)
            z_suave = p.z if z_suave is None else z_suave + (p.z - z_suave) * 0.35
            r.location = (p.x, p.y, z_suave)
            r.keyframe_insert('location', frame=f)
            if prev is not None and (p.xy - prev.xy).length > 1e-4:
                dx, dy = p.x - prev.x, p.y - prev.y
                objetivo = math.atan2(dx, -dy)
                giro = _angulo_corto(giro, objetivo)
                giro = giro + (_angulo_corto(giro, objetivo) - giro) * 0.25
            elif f >= self.f_llega and 'mira_final' in self.d:
                objetivo = math.radians(self.d['mira_final'])
                giro = giro + (_angulo_corto(giro, objetivo) - giro) * 0.15
            r.rotation_euler = (0, 0, giro)
            r.keyframe_insert('rotation_euler', frame=f)
            self.giros.append(giro)
            prev = p
        if self.d.get('aparece'):
            U.aparecer(r, max(1, int(round(float(self.d['aparece']) * 30))))
        if self.bloque:
            self._animar_bloque()
        else:
            self._mezclar_animaciones()

    def _animar_bloque(self):
        recorrido = [0.0]
        prev = self.posicion(1)
        for f in range(2, self.total + 1):
            p = self.posicion(f)
            recorrido.append(recorrido[-1] + (p.xy - prev.xy).length)
            prev = p
        caras = [(1, self.d.get('cara', 'normal'))] + [(int(round(float(a['en']) * 30)) + 1, a['cara']) for a in self.d.get('acciones', []) if a.get('cara')]
        habla = [(int(round(float(a) * 30)) + 1, int(round(float(b) * 30)) + 1) for a, b in self.d.get('habla', [])]
        tramos = [t for t in self._tramos() if t[1]]
        self.bloque.animar(self.total, tramos, self.se_mueve, lambda f: recorrido[min(len(recorrido), f) - 1], caras=sorted(caras), habla=habla)

    def _tramos(self):
        """Lista de (cuadro_inicio, anim): quieto/acción → caminar → quieto/acción..."""
        quieta = self.d.get('anim', 'quieto')
        tramos = []
        if self.largo > 0.01:
            tramos.append((1, quieta if quieta not in UNA_VEZ else 'quieto'))
            tramos.append((self.f_sale, self.modo))
            tramos.append((self.f_llega, self.d.get('anim_final', 'quieto')))
        else:
            tramos.append((1, quieta))
        for a in self.d.get('acciones', []):
            if a.get('anim'):
                tramos.append((int(round(float(a['en']) * 30)) + 1, a['anim']))
        tramos.sort(key=lambda t: t[0])
        limpio = []
        for t in tramos:
            if limpio and limpio[-1][0] == t[0]:
                limpio[-1] = t
            elif not limpio or limpio[-1][1] != t[1]:
                limpio.append(t)
        return limpio

    def _mezclar_animaciones(self):
        """Hornea una sola animación cuadro por cuadro mezclando las acciones (sin NLA: es más estable)."""
        arm = self.armadura
        if not arm or not self.acciones:
            return
        ad = arm.animation_data or arm.animation_data_create()
        for t in list(ad.nla_tracks):
            ad.nla_tracks.remove(t)
        ad.action = None
        tramos = []
        for f0, anim in self._tramos():
            accion = buscar_accion(self.acciones, anim)
            if accion:
                a0, a1 = accion.frame_range
                escala = 1.0
                if anim in ('caminar', 'correr') and self.vel > 0:
                    escala = max(0.5, min(2.0, self.vel / max(self.vel_base, 1e-4)))
                tramos.append({'f0': f0, 'anim': anim, 'curvas': _curvas(accion), 'a0': a0, 'largo': max(1.0, a1 - a0), 'escala': escala,
                               'ya': anim == 'acostado' and f0 <= 1})
        if not tramos:
            return
        mezcla = 7

        def tiempo(tr, f):
            t = (f - tr['f0']) * tr['escala']
            if tr['anim'] in UNA_VEZ:
                return tr['a0'] + (tr['largo'] if tr['ya'] else min(t, tr['largo']))
            return tr['a0'] + (t % tr['largo'])

        canales = {}
        for tr in tramos:
            for clave in tr['curvas']:
                canales.setdefault(clave, None)
        valores = {clave: [] for clave in canales}
        for f in range(1, self.total + 1):
            k = max(i for i, tr in enumerate(tramos) if tr['f0'] <= f) if f >= tramos[0]['f0'] else 0
            tr = tramos[k]
            w = 1.0
            ant = None
            if k > 0 and f - tr['f0'] < mezcla:
                ant = tramos[k - 1]
                w = _suave((f - tr['f0']) / mezcla)
            ta = tiempo(tr, f)
            tb = tiempo(ant, f) if ant else None
            # cuaterniones: se mezclan juntos (por hueso) para que no giren raro
            hechos = set()
            for clave in canales:
                if clave in hechos:
                    continue
                ruta, idx = clave
                if ruta.endswith('rotation_quaternion'):
                    qa = [_valor(tr, (ruta, i), ta, ant, tb) for i in range(4)]
                    if ant:
                        qb = [_valor(ant, (ruta, i), tb, tr, ta) for i in range(4)]
                        if sum(x * y for x, y in zip(qa, qb)) < 0:
                            qb = [-x for x in qb]
                        q = [b + (a - b) * w for a, b in zip(qa, qb)]
                    else:
                        q = qa
                    n = math.sqrt(sum(x * x for x in q)) or 1
                    for i in range(4):
                        if (ruta, i) in valores:
                            valores[(ruta, i)].append(q[i] / n)
                        hechos.add((ruta, i))
                else:
                    va = _valor(tr, clave, ta, ant, tb)
                    v = _valor(ant, clave, tb, tr, ta) + (va - _valor(ant, clave, tb, tr, ta)) * w if ant else va
                    valores[clave].append(v)
                    hechos.add(clave)
        nueva = bpy.data.actions.new(f'horneada_{self.id}')
        ad.action = nueva
        try:
            if hasattr(ad, 'action_slot') and ad.action_slot is None:
                ad.action_slot = nueva.slots.new(id_type='OBJECT', name=arm.name)
        except Exception:
            pass
        quitar = getattr(self, 'sin_escala', set())
        for (ruta, idx), vals in valores.items():
            if len(vals) != self.total:
                continue
            if ruta.endswith('scale') and any(f'["{b}"]'.lower() in ruta.lower() for b in quitar):
                continue
            try:
                fc = nueva.fcurve_ensure_for_datablock(arm, ruta, index=idx)
            except Exception:
                fc = nueva.fcurves.new(ruta, index=idx)
            fc.keyframe_points.add(self.total)
            co = []
            for f, v in enumerate(vals, start=1):
                co.extend((f, v))
            fc.keyframe_points.foreach_set('co', co)
            for kp in fc.keyframe_points:
                kp.interpolation = 'LINEAR'
            fc.update()


def _curvas(accion):
    """{(data_path, index): fcurve} de una acción (sirve con acciones viejas y con las de capas de Blender 4.4+)."""
    out = {}
    try:
        for capa in accion.layers:
            for tira in capa.strips:
                for bolsa in tira.channelbags:
                    for fc in bolsa.fcurves:
                        out[(fc.data_path, fc.array_index)] = fc
    except Exception:
        pass
    if not out and hasattr(accion, 'fcurves'):
        for fc in accion.fcurves:
            out[(fc.data_path, fc.array_index)] = fc
    return out


def _valor(tr, clave, t, otro=None, t_otro=None):
    fc = tr['curvas'].get(clave) if tr else None
    if fc is not None:
        return fc.evaluate(t)
    fc = otro['curvas'].get(clave) if otro else None
    if fc is not None:
        return fc.evaluate(t_otro)
    return 1.0 if clave[0].endswith('scale') or (clave[0].endswith('rotation_quaternion') and clave[1] == 0) else 0.0
