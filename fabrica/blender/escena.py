# Cine 3D: arma y renderiza una escena en Blender a partir de un JSON.
#
# Se corre así (lo hace fabrica/lib/blender.js, no tú):
#   blender -b --factory-startup --python fabrica/blender/escena.py -- --spec escena.json --salida carpeta/ [--cuadros 10,45] [--escala 0.5]
#   (o con Python + el módulo bpy:  python fabrica/blender/escena.py -- ...)
#
# Coordenadas del JSON (iguales que Mundo3D): x = izquierda/derecha, z = hacia la cámara, y = altura. En metros.
# Todo es determinista: el mismo JSON da siempre los mismos cuadros.
import bpy
import json
import math
import os
import sys
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import escenarios  # noqa: E402
import utiles as U  # noqa: E402
from camaras import armar_camara  # noqa: E402
from efectos import armar_efecto  # noqa: E402
from actores import Actor, ANIMS  # noqa: E402


def argumentos():
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    op = {'escala': 1.0, 'cuadros': None, 'motor': 'auto', 'muestras': 0}
    i = 0
    while i < len(a):
        k = a[i].lstrip('-')
        v = a[i + 1] if i + 1 < len(a) else None
        if k in ('spec', 'salida', 'motor', 'raiz'):
            op[k] = v
        elif k == 'escala':
            op[k] = float(v)
        elif k == 'muestras':
            op[k] = int(v)
        elif k == 'cuadros':
            op[k] = [int(x) for x in v.split(',') if x.strip()]
        i += 2
    return op


def preparar_render(sc, spec, op):
    r = sc.render
    r.resolution_x, r.resolution_y = 1080, 1920
    r.resolution_percentage = max(10, int(round(op['escala'] * 100)))
    r.fps = 30
    r.image_settings.file_format = 'PNG'
    r.image_settings.color_mode = 'RGB'
    r.film_transparent = False
    try:
        sc.view_settings.view_transform = 'Standard'
        sc.view_settings.look = 'None'
    except Exception:
        pass
    motores = [e.identifier for e in r.bl_rna.properties['engine'].enum_items]
    pedido = op.get('motor', 'auto')
    eevee = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in motores else 'BLENDER_EEVEE'
    motor = 'CYCLES' if pedido == 'cycles' else eevee
    r.engine = motor
    if motor == 'CYCLES':
        sc.cycles.samples = op['muestras'] or 24
        sc.cycles.use_denoising = True
        sc.cycles.max_bounces = 4
        try:
            prefs = bpy.context.preferences.addons['cycles'].preferences
            for tipo in ('OPTIX', 'CUDA', 'HIP', 'METAL', 'ONEAPI'):
                try:
                    prefs.compute_device_type = tipo
                    prefs.get_devices()
                    if any(d.type == tipo for d in prefs.devices):
                        for d in prefs.devices:
                            d.use = True
                        sc.cycles.device = 'GPU'
                        break
                except Exception:
                    continue
        except Exception:
            pass
    else:
        ee = sc.eevee
        for k, v in (('taa_render_samples', op['muestras'] or 32), ('use_shadows', True), ('shadow_ray_count', 2), ('shadow_step_count', 6), ('use_gtao', True)):
            if hasattr(ee, k):
                try:
                    setattr(ee, k, v)
                except Exception:
                    pass
    U.MOTOR = 'cycles' if motor == 'CYCLES' else 'eevee'
    # Contorno de caricatura (Freestyle: líneas negras en siluetas y orillas)
    look = spec.get('look', 'caricatura')
    if look in ('caricatura', 'comic'):
        r.use_freestyle = True
        bpy.context.view_layer.use_freestyle = True
        r.line_thickness_mode = 'ABSOLUTE'
        r.line_thickness = (3.4 if look == 'caricatura' else 4.6) * op['escala']
        vl = bpy.context.view_layer
        fs = vl.freestyle_settings
        fs.crease_angle = math.radians(128)
        ls = fs.linesets[0] if len(fs.linesets) else fs.linesets.new('tinta')
        ls.select_by_visibility = True
        ls.select_by_edge_types = True
        ls.select_silhouette = ls.select_border = ls.select_crease = True
        ls.select_external_contour = True
        ls.select_by_collection = True
        ls.collection = U.coleccion('con_linea')
        ls.collection_negation = 'INCLUSIVE'
        st = ls.linestyle or bpy.data.linestyles.new('tinta')
        ls.linestyle = st
        st.color = U.hex_rgb(spec.get('colorLinea', '#2b2119'))
        st.thickness = 1.0
    else:
        r.use_freestyle = False


def acomodar_juntos(actores):
    """{"junto": "mama"}: el cachorro se pega a la panza de la mamá acostada de lado, mirándola, y mama.
    Si son varios, se reparten a lo largo de la panza."""
    grupos = {}
    for a in actores:
        if a.d.get('junto'):
            grupos.setdefault(a.d['junto'], []).append(a)
    for mid, hijos in grupos.items():
        m = next((x for x in actores if x.id == mid), None)
        if not m:
            continue
        g = math.radians(m.d.get('mira', 0))
        frente = Vector((math.sin(g), -math.cos(g), 0))
        panza = Vector((-math.cos(g), -math.sin(g), 0))  # de lado, la panza queda hacia su -X
        alto_c = m.bloque.dims['alto_c'] if m.bloque else m.alto * 0.5
        for k, h in enumerate(hijos):
            # se reparten a lo largo de la panza (entre las patas de adelante y las de atrás), un poco escalonados
            paso = min(h.radio * 2.2, m.cuerpo_largo * 0.55 / max(1, len(hijos) - 1)) if len(hijos) > 1 else 0
            lugar = (k - (len(hijos) - 1) / 2) * paso
            p = m.inicio + panza * (alto_c * 0.62 + h.cuerpo_largo * 0.5 + (k % 2) * h.radio * 0.5) + frente * (lugar - m.cuerpo_largo * 0.05)
            h.inicio = Vector((p.x, p.y, 0))
            h.d['mira'] = math.degrees(math.atan2(-panza.x, panza.y))  # mirando hacia la mamá
            h.d.setdefault('anim', 'mamar')


def armar_tomas(spec, esc, actores, total):
    """DIRECTOR 3D: si la escena dura más de ~2.5 s, la parte en tomas de ~2 s (general → detalle → otra) y Blender
    cambia de cámara en cada corte (marcadores). Se puede dar a mano: "tomas": [{"desde": 0, "tipo": "deslizar"}, ...]."""
    sc = bpy.context.scene
    base = spec.get('camara', 'deslizar')
    base = {'tipo': base} if isinstance(base, str) else dict(base)
    tomas = spec.get('tomas')
    if not tomas and spec.get('cortes', True) and total > 80:
        foco = base.get('foco') or next((a.id for a in actores if a.d.get('ir')), None) or (actores[0].id if actores else None)
        # si el del acercamiento come o bebe, de lado (de frente, el tazón queda enorme y borroso en primer plano)
        fa = next((a for a in actores if a.id == foco), None)
        come = fa is not None and any(x in ('comer', 'beber') for x in (fa.d.get('anim'), fa.d.get('anim_final')))
        ang1, ang2 = (75, -75) if come else (30, -40)
        n = max(2, round(total / 60))
        ciclo = [base,
                 {'tipo': 'detalle', 'foco': foco, 'angulo': ang1} if foco else {**base, 'tipo': 'empuje'},
                 # acercamiento lento (las órbitas continuas marean: guía de cine en Blender con código)
                 {'tipo': 'empuje' if base.get('tipo') != 'empuje' else 'lateral', **({'en': base['en']} if base.get('en') is not None else {})},
                 {'tipo': 'detalle', 'foco': foco, 'angulo': ang2} if foco else {**base, 'tipo': 'picada'}]
        tomas = [{**ciclo[i % len(ciclo)], 'desde': round(i * total / n / 30, 2)} for i in range(n)]
    if not tomas:
        armar_camara(base, esc, actores, total, spec)
        voltear_a_camara(total)
        return
    tomas = sorted(tomas, key=lambda x: float(x.get('desde', 0)))
    for i, t in enumerate(tomas):
        f0 = max(1, int(round(float(t.get('desde', 0)) * 30)) + 1)
        f1 = max(f0, int(round(float(tomas[i + 1].get('desde', 0)) * 30)) if i + 1 < len(tomas) else total)
        cam = armar_camara({**{k: v for k, v in t.items() if k != 'desde'}, '_rango': (f0, f1)}, esc, actores, total, spec)
        m = sc.timeline_markers.new(f'toma{i}', frame=f0)
        m.camera = cam
        if i == 0:
            sc.camera = cam
    voltear_a_camara(total)


def voltear_a_camara(total):
    """Lo marcado 'mira_camara' (corazones) gira para verse siempre de frente, aunque la cámara cambie en cada corte."""
    sc = bpy.context.scene
    planos = [o for o in sc.objects if o.get('mira_camara')]
    if not planos:
        return
    ojo = bpy.data.objects.new('ojo_camara', None)
    sc.collection.objects.link(ojo)
    marcas = sorted((m.frame, m.camera) for m in sc.timeline_markers if m.camera)
    for f in range(1, total + 1):
        cam = sc.camera
        for fm, cm in marcas:
            if fm <= f:
                cam = cm
        sc.frame_set(f)
        ojo.location = cam.matrix_world.translation.copy()
        ojo.keyframe_insert('location', frame=f)
    for o in planos:
        o.rotation_euler = (0, 0, 0)
        tr = o.constraints.new('TRACK_TO')
        tr.target = ojo
        tr.track_axis = 'TRACK_Z'
        tr.up_axis = 'UP_Y'


def main():
    op = argumentos()
    with open(op['spec'], encoding='utf-8') as f:
        spec = json.load(f)
    U.RAIZ = op.get('raiz') or spec.get('_raiz') or os.getcwd()
    U.ARCHIVOS = spec.get('_archivos', {})
    U.LOOK = spec.get('look', 'caricatura')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    duracion = float(spec.get('duracionSeg', 4))
    total = max(2, int(round(duracion * 30)))
    sc.frame_start, sc.frame_end = 1, total
    preparar_render(sc, spec, op)

    # 1. Escenario (cuarto/exterior) + luz
    esc = escenarios.armar(spec.get('escenario', 'estudio'), spec)
    U.luces(spec.get('luz', esc.get('luz', 'dia')), esc)

    # Lugares con nombre ("tazones", "caja", "sillon"...) → coordenadas, para que el guion no adivine números
    lugares = esc.get('lugares', {})

    def lugar(v):
        if isinstance(v, str):
            base, _, ajuste = v.partition('+')
            p = list(lugares.get(base.strip(), [0, 0]))
            if ajuste:
                dx, _, dz = ajuste.partition(',')
                p[0] += float(dx or 0)
                p[1] += float(dz or 0)
            return p
        if isinstance(v, list) and v and isinstance(v[0], (str, list)):
            return [lugar(x) for x in v]
        return v
    for grupo in ('actores', 'objetos'):
        for x in spec.get(grupo, []):
            for k in ('en', 'ir'):
                if k in x:
                    x[k] = lugar(x[k])
    cam = spec.get('camara')
    if isinstance(cam, dict) and cam.get('en') is not None:
        cam['en'] = lugar(cam['en'])
    for e in spec.get('efectos', []):
        if isinstance(e.get('en'), str) and e['en'].split('+')[0] in lugares:
            e['en'] = lugar(e['en']) + [0.3]

    # 2. Objetos (muebles, cosas que caen) con físicas
    U.mundo_fisico(sc, total)
    for i, o in enumerate(spec.get('objetos', [])):
        U.poner_objeto(o, i, esc)

    # 3. Personajes: caminan por donde se puede (sin atravesar paredes ni muebles) y pisan el piso
    pisos = U.bvh_pisos()
    mapa = U.MapaPaso(esc, margen=0.06)
    actores = []
    for i, a in enumerate(spec.get('actores', [])):
        act = Actor(a, i, esc, mapa, pisos, total)
        actores.append(act)
    # los que van "junto" a otro (cachorros mamando) se acomodan pegados a su panza
    acomodar_juntos(actores)
    # nadie empieza encimado: si dos personajes se tocan, el más chico se hace a un lado
    for _ in range(6):
        for a in actores:
            for b in actores:
                if a is b or a.d.get('junto') or b.d.get('junto'):
                    continue
                d = (a.inicio.xy - b.inicio.xy)
                minimo = (a.radio + b.radio) * 0.9
                if d.length < minimo:
                    chico = a if a.alto <= b.alto else b
                    otro = b if chico is a else a
                    v = (chico.inicio.xy - otro.inicio.xy)
                    v = v.normalized() if v.length > 1e-4 else Vector((1, 0))
                    nuevo = otro.inicio.xy + v * minimo
                    chico.inicio = Vector((nuevo.x, nuevo.y, 0))
    for act in actores:
        act.planear(actores)
    for act in actores:
        act.animar()

    # 4. Efectos (nubes de polvo, chispas, chorro de agua...)
    for i, e in enumerate(spec.get('efectos', [])):
        armar_efecto(e, i, actores, total)

    # 5. Cámara: una o varias tomas con cortes (director 3D)
    armar_tomas(spec, esc, actores, total)

    if os.environ.get('CINE_DEBUG') == '4':
        for a in actores:
            print('CAMINO', a.id, [(round(x, 2), round(y, 2)) for x, y in a.puntos], 'salto', round(a.salto, 2), 'brincos', len(a.brincos))
            print('Z', a.id, [(f, round(a.posicion(f).y, 2), round(a.posicion(f).z, 3)) for f in range(1, total + 1, 4)])
    if os.environ.get('CINE_DEBUG') == '3':
        cuerpos = [o for o in sc.objects if o.rigid_body and o.rigid_body.type == 'ACTIVE']
        for o in sc.objects:
            if o.rigid_body and o.rigid_body.type == 'PASSIVE':
                mn, mx = U.caja_limite([o])
                print('PAS', o.name, o.rigid_body.collision_shape, [round(v, 2) for v in mn], [round(v, 2) for v in mx], [round(v, 2) for v in o.location])
        for f in range(1, total + 1):
            sc.frame_set(f)
            if f % 6 == 1:
                print('RB', f, [(o.name, [round(v, 2) for v in o.matrix_world.translation], o.rigid_body.kinematic, o.hide_render) for o in cuerpos])
    if os.environ.get('CINE_DEBUG') == '2':
        for f in (1, 10, 30, 59):
            sc.frame_set(f)
            for o in sc.objects:
                if o.type == 'MESH' and o.parent and o.parent.type == 'ARMATURE':
                    dg = bpy.context.evaluated_depsgraph_get()
                    ev = o.evaluated_get(dg)
                    me = ev.to_mesh()
                    zs = [(o.matrix_world @ v.co) for v in me.vertices]
                    print('POSE', f, o.name, round(max(v.z for v in zs) - min(v.z for v in zs), 2), round(max(v.x for v in zs) - min(v.x for v in zs), 2))
                    ev.to_mesh_clear()
            arm = [x for x in sc.objects if x.type == 'ARMATURE']
            for x in arm:
                ad = x.animation_data
                print('NLA', f, x.name, [(t.strips[0].name, t.strips[0].action.name, getattr(t.strips[0], 'action_slot', None) and t.strips[0].action_slot.identifier) for t in ad.nla_tracks] if ad else None)
    if os.environ.get('CINE_DEBUG'):
        bpy.context.view_layer.update()
        for o in sc.objects:
            if o.type == 'MESH':
                mn, mx = U.caja_limite([o])
                print('OBJ', o.name, [round(v, 2) for v in (mx - mn)], [round(v, 2) for v in (mn + mx) / 2], o.parent.name if o.parent else '-')

    # 6. Render (en orden, para que las físicas se calculen bien)
    salida = op['salida']
    os.makedirs(salida, exist_ok=True)
    cuadros = op['cuadros'] or list(range(1, total + 1))
    cuadros = sorted(set(min(total, max(1, c)) for c in cuadros))
    hecho = 0
    for f in range(1, cuadros[-1] + 1):
        sc.frame_set(f)
        if f in cuadros:
            sc.render.filepath = os.path.join(salida, 'f%04d.png' % f)
            bpy.ops.render.render(write_still=True)
            hecho += 1
            print('CUADRO %d/%d' % (hecho, len(cuadros)), flush=True)
    print('LISTO', U.MOTOR, flush=True)


if __name__ == '__main__':
    main()
