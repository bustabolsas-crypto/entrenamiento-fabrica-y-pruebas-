# Efectos del cine 3D: nubes de polvo ("puf"), chispas, corazones, chorro de agua, humo y confeti.
# {"tipo": "puf", "en": [x, z, y] o "id del actor", "t": segundo, "tam": 1, "color": "#ffffff"}
import bpy
import math
from mathutils import Vector
import utiles as U


def _donde(e, actores, f):
    en = e.get('en', [0, 0, 0.3])
    if isinstance(en, str):
        a = next((a for a in actores if a.id == en), None)
        if a:
            p = a.posicion(f)
            return Vector((p.x, p.y, p.z + a.alto * 0.5))
        en = [0, 0, 0.3]
    x, z = en[0], en[1]
    y = en[2] if len(en) > 2 else 0.3
    return U.B(x, z, y)


def _ocultar_hasta(o, f0, f_fin=None):
    o.hide_render = True
    o.keyframe_insert('hide_render', frame=max(0, f0 - 1))
    o.hide_render = False
    o.keyframe_insert('hide_render', frame=f0)
    if f_fin:
        o.hide_render = True
        o.keyframe_insert('hide_render', frame=f_fin)


def _corazon(nombre, color):
    cu = bpy.data.curves.new(nombre, 'CURVE')
    cu.dimensions = '2D'
    cu.fill_mode = 'BOTH'
    cu.extrude = 0.08
    cu.bevel_depth = 0.02
    sp = cu.splines.new('BEZIER')
    pts = [(0, -1), (1, 0.2), (0.5, 0.95), (0, 0.45), (-0.5, 0.95), (-1, 0.2)]
    sp.bezier_points.add(len(pts) - 1)
    for bp, (x, y) in zip(sp.bezier_points, pts):
        bp.co = (x, y, 0)
        bp.handle_left_type = bp.handle_right_type = 'AUTO'
    sp.use_cyclic_u = True
    o = bpy.data.objects.new(nombre, cu)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(U.material(color, brillo=1.1))
    o.rotation_euler = (math.radians(90), 0, 0)
    o['mira_camara'] = True  # siempre de frente a la cámara (de lado se veían como rebanadas)
    U.con_linea(o)
    return o


def armar_efecto(e, i, actores, total):
    tipo = e.get('tipo', 'puf')
    f0 = max(1, int(round(float(e.get('t', 0.5)) * 30)) + 1)
    p = _donde(e, actores, f0)
    tam = float(e.get('tam', 1.0))
    if tipo in ('puf', 'humo'):
        n = 7 if tipo == 'puf' else 5
        color = e.get('color', '#ffffff' if tipo == 'puf' else '#9aa0a8')
        for k in range(n):
            a = k / n * math.tau + i
            r = (0.18 + U.azar(k + i * 7) * 0.12) * tam
            centro = p + Vector((math.cos(a) * r, math.sin(a) * r * 0.6, U.azar(k * 3 + i) * 0.1 * tam))
            o = U.esfera(f'{tipo}{i}_{k}', centro, 0.13 * tam * (0.8 + U.azar(k + 11) * 0.5), color)
            dur = 14 if tipo == 'puf' else 40
            base = o.scale.copy()
            for df, s in ((0, 0.1), (4, 1.0), (9, 1.15), (dur, 0.01)):
                o.scale = base * s
                o.keyframe_insert('scale', frame=f0 + df + k % 3)
            if tipo == 'humo':
                for df in (0, dur):
                    o.location = centro + Vector((0, 0, df / 30 * 0.6 * tam))
                    o.keyframe_insert('location', frame=f0 + df)
            _ocultar_hasta(o, f0, f0 + dur + 4)
    elif tipo == 'chispas':
        color = e.get('color', '#ffd23f')
        for k in range(9):
            a = k / 9 * math.tau
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.035 * tam, location=p)
            o = bpy.context.object
            o.name = f'chispa{i}_{k}'
            o.data.materials.append(U.material(color, brillo=1.4))
            U.con_linea(o)
            fin = p + Vector((math.cos(a) * 0.45 * tam, math.sin(a) * 0.25 * tam, (0.25 + U.azar(k) * 0.3) * tam))
            for df, t in ((0, 0.0), (6, 0.7), (16, 1.0)):
                o.location = p.lerp(fin, t)
                o.keyframe_insert('location', frame=f0 + df)
            for df, s in ((0, 1.2), (10, 1.0), (18, 0.01)):
                o.scale = (s, s, s)
                o.keyframe_insert('scale', frame=f0 + df)
            _ocultar_hasta(o, f0, f0 + 20)
    elif tipo == 'corazones':
        # del tamaño de quien los suelta (en un cachorro eran enormes y se salían del cuadro)
        quien = next((a for a in actores if a.id == e.get('en')), None)
        m = min(1.0, quien.alto / 0.4) if quien else 1.0
        for k in range(4):
            o = _corazon(f'corazon{i}_{k}', e.get('color', '#ff4d6d'))
            base = 0.055 * tam * m
            ini = p + Vector(((k - 1.5) * 0.08 * tam * m, 0, 0.05 * m))
            for df in (0, 40):
                o.location = ini + Vector((math.sin(k + df / 10) * 0.04 * m, 0, df / 40 * 0.35 * tam * m))
                o.keyframe_insert('location', frame=f0 + k * 5 + df)
            for df, s in ((0, 0.01), (6, base * 1.2), (10, base), (36, base), (44, 0.001)):
                o.scale = (s, s, s)
                o.keyframe_insert('scale', frame=f0 + k * 5 + df)
            _ocultar_hasta(o, f0 + k * 5, f0 + k * 5 + 46)
    elif tipo == 'chorro':
        # agua (o lo que sea) cayendo desde "desde" hasta el punto "en"
        dx, dz = e.get('desde', [0, 0, 1.0])[:2]
        dy = e.get('desde', [0, 0, 1.0])[2] if len(e.get('desde', [])) > 2 else 1.0
        arriba = U.B(dx, dz, dy)
        abajo = p
        largo = (arriba - abajo).length
        o = U.cilindro(f'chorro{i}', (arriba + abajo) / 2, 0.025 * tam, largo, e.get('color', '#9fd2f5'), solido=False)
        o.rotation_mode = 'QUATERNION'
        o.rotation_quaternion = (arriba - abajo).to_track_quat('Z', 'Y')
        dur = int(float(e.get('dura', 1.5)) * 30)
        for df, s in ((0, 0.0), (6, 1.0), (dur, 1.0), (dur + 6, 0.0)):
            o.scale = (1, 1, max(s, 0.001))
            o.keyframe_insert('scale', frame=f0 + df)
        _ocultar_hasta(o, f0, f0 + dur + 7)
        armar_efecto({'tipo': 'chispas', 'en': e.get('en'), 't': (f0 + 6) / 30, 'color': e.get('color', '#cfeaff'), 'tam': 0.6 * tam}, i + 50, actores, total)
    elif tipo == 'flecha':
        # flecha que señala algo (rebota arriba de "en")
        color = e.get('color', '#ffd23f')
        quien = next((a for a in actores if a.id == e.get('en')), None)
        tam = tam * (max(0.45, min(1.0, quien.alto / 0.35)) if quien else 1.0)  # chica si señala a un cachorro
        cuerpo = U.cilindro(f'flecha{i}', p + Vector((0, 0, 0.24 * tam)), 0.03 * tam, 0.14 * tam, color, solido=False)
        punta = U.cilindro(f'punta{i}', p + Vector((0, 0, 0.13 * tam)), 0.07 * tam, 0.09 * tam, color, radio2=0.0, solido=False)
        punta.rotation_euler = (math.radians(180), 0, 0)
        raiz = bpy.data.objects.new(f'flecha_raiz{i}', None)
        bpy.context.scene.collection.objects.link(raiz)
        for o in (cuerpo, punta):
            o.parent = raiz
        for k, df in enumerate(range(0, 300, 6)):
            raiz.location = (0, 0, abs(math.sin(df / 30 * 4)) * 0.06 * tam)
            raiz.keyframe_insert('location', frame=f0 + df)
        for o in (cuerpo, punta):
            _ocultar_hasta(o, f0, int(f0 + float(e.get('dura', 3)) * 30))
    elif tipo == 'confeti':
        cols = ['#ff4d6d', '#ffd23f', '#3ec1d3', '#7bd389', '#a77be0']
        for k in range(24):
            ini = p + Vector(((U.azar(k) - 0.5) * 1.2 * tam, (U.azar(k + 50) - 0.5) * 0.6 * tam, 1.4 * tam + U.azar(k + 9) * 0.4))
            o = U.caja(f'confeti{i}_{k}', ini, (0.04 * tam, 0.02 * tam, 0.003), cols[k % 5], solido=False, linea=False)
            for df in (0, 60):
                o.location = ini + Vector((math.sin(k + df / 9) * 0.1, 0, -df / 60 * 1.5 * tam))
                o.rotation_euler = (df / 7 + k, df / 5, k)
                o.keyframe_insert('location', frame=f0 + df)
                o.keyframe_insert('rotation_euler', frame=f0 + df)
            _ocultar_hasta(o, f0)
