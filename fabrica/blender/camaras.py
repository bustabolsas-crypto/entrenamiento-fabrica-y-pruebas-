# Cámaras de cine para el cine 3D. Todas se mueven suave (con aceleración) y nunca atraviesan las paredes.
#
#   deslizar     pasa de lado despacio (riel de cine)          orbita      gira alrededor
#   empuje       se acerca de frente                           revelar     empieza pegada y se aleja
#   grua         sube desde el piso                            picada      desde arriba en diagonal
#   contrapicada desde abajo (se ve grande/heroico)            cenital     desde arriba, girando tantito
#   lateral      de lado, avanzando                            seguir      sigue al personaje "foco"
#   detalle      muy cerca de algo chiquito (con fondo borroso) fija       quieta, solo "respira"
# Extras: {"mano": true} = temblor de cámara en mano, {"enfoque": true} = fondo borroso.
import bpy
import math
from mathutils import Vector
import utiles as U

TIPOS = ['deslizar', 'orbita', 'empuje', 'revelar', 'grua', 'picada', 'contrapicada', 'cenital', 'lateral', 'seguir', 'detalle', 'fija']


def _ease(p):
    p = max(0.0, min(1.0, p))
    return p * p * (3 - 2 * p) if p < 1 else 1.0


def _ease_lento(p):
    # sale y llega muy suave (como un operador de grúa)
    p = max(0.0, min(1.0, p))
    return 0.5 - 0.5 * math.cos(math.pi * p)


def _ruido(f, semilla, amp):
    t = f / 30.0
    return amp * (math.sin(t * 1.7 + semilla) * 0.6 + math.sin(t * 3.1 + semilla * 2.3) * 0.3 + math.sin(t * 7.3 + semilla * 0.7) * 0.1)


def armar_camara(c, esc, actores, total, spec):
    if isinstance(c, str):
        c = {'tipo': c}
    tipo = c.get('tipo', 'deslizar')
    sc = bpy.context.scene
    cam_data = bpy.data.cameras.new('camara')
    cam = bpy.data.objects.new('camara', cam_data)
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam_data.sensor_fit = 'VERTICAL'
    cam_data.sensor_height = 36
    cam_data.clip_start = 0.02
    cam_data.clip_end = 300
    mira = bpy.data.objects.new('mira_camara', None)
    sc.collection.objects.link(mira)
    tr = cam.constraints.new('TRACK_TO')
    tr.target = mira
    tr.track_axis = 'TRACK_NEGATIVE_Z'
    tr.up_axis = 'UP_Y'

    foco_actor = next((a for a in actores if a.id == c.get('foco')), None)
    if foco_actor is None and tipo in ('seguir', 'detalle') and actores:
        foco_actor = actores[0]
    centro0 = Vector(esc.get('foco', (0, 0, 0.3)))
    if c.get('en') is None and actores and not esc.get('foco_fijo'):
        # sin lugar pedido, la cámara mira a los personajes (no al centro del escenario)
        mitad = max(1, total // 2)
        ps = [a.posicion(mitad) for a in actores]
        centro0 = Vector((sum(p.x for p in ps) / len(ps), sum(p.y for p in ps) / len(ps), max(a.alto for a in actores) * 0.35))
        abierto = max(max((p - centro0).xy.length for p in ps) * 2 + max(getattr(a, 'cuerpo_largo', a.alto) for a in actores), 0.3)
    else:
        abierto = None
    if c.get('en') is not None:  # la cámara mira a un lugar ("riel", "tazones" o [x, z])
        x, z = c['en'][:2]
        centro0 = U.B(x, z, c['en'][2] if len(c['en']) > 2 else 0.22)
    S = float(esc.get('tam', 1.5))
    if abierto:  # los personajes llenan el cuadro: la toma se cierra al tamaño del grupo (sin pasarse del cuarto)
        S = min(S, max(0.4, abierto * 0.62))
    S *= float(c.get('distancia', 1.0))
    H = float(c.get('altura', 1.0))
    lente = float(c.get('lente', {'detalle': 55, 'cenital': 30, 'seguir': 40, 'contrapicada': 24}.get(tipo, 32)))
    cam_data.lens = lente
    lim = esc.get('camara_lim')
    suave_obj = None
    vel = float(c.get('velocidad', 1.0))

    def objetivo_actor(f):
        p = foco_actor.posicion(f)
        o = Vector((p.x, p.y, p.z + foco_actor.alto * 0.45))
        if getattr(foco_actor, 'cuadrupedo', False) and tipo in ('detalle', 'seguir'):
            # en un animal lo importante es la cara: la mira se corre hacia la cabeza
            g = foco_actor.giro_en(f)
            o += Vector((math.sin(g), -math.cos(g), 0)) * getattr(foco_actor, 'cuerpo_largo', 0) * 0.3
        return o


    def punto(f, H, suave_obj):
        p = min(1.0, (f - 1) / max(1, total - 1) * vel)
        e = _ease_lento(p)
        L = lambda a, b: a + (b - a) * e  # noqa: E731
        C = centro0.copy()
        if foco_actor and (c.get('foco') is not None or tipo in ('seguir', 'detalle')):
            obj = objetivo_actor(f)
            suave_obj = obj if suave_obj is None else suave_obj.lerp(obj, 0.12)
            C = suave_obj
        # tamaño de lo que se enfoca: un perro acostado es más largo que alto y en vertical (9:16) no cabría de lado
        a = max(foco_actor.alto, getattr(foco_actor, 'cuerpo_largo', 0) * 0.6) if foco_actor else (0.25 if c.get('en') is not None else S * 0.4)
        if tipo == 'deslizar':
            pos = C + Vector((L(-0.8, 0.8) * S, -1.75 * S, 1.05 * S * H))
            tgt = C + Vector((L(-0.35, 0.35) * S, 0, -0.05 * S))
        elif tipo == 'orbita':
            ang = math.radians(L(-28, 28))
            pos = C + Vector((math.sin(ang) * 1.9 * S, -math.cos(ang) * 1.9 * S, 1.0 * S * H))
            tgt = C.copy()
        elif tipo == 'empuje':
            pos = C + Vector((0.2 * S, L(-2.4, -1.25) * S, L(1.25, 0.75) * S * H))
            tgt = C.copy()
        elif tipo == 'revelar':
            pos = C + Vector((L(0.1, 0.4) * S, L(-0.6, -2.3) * S, L(0.45, 1.5) * S * H))
            tgt = C + Vector((0, 0, L(0, -0.1) * S))
        elif tipo == 'grua':
            pos = C + Vector((L(-0.2, 0.2) * S, -1.9 * S, L(0.15, 2.0) * S * H))
            tgt = C + Vector((0, 0, L(0.25, -0.1) * S))
        elif tipo == 'picada':
            pos = C + Vector((L(-0.2, 0.2) * S, L(-1.6, -1.35) * S, L(1.9, 1.65) * S * H))
            tgt = C.copy()
        elif tipo == 'contrapicada':
            pos = C + Vector((L(0.5, 0.2) * S, L(-1.9, -1.6) * S, 0.12 * S))
            tgt = C + Vector((0, 0, 0.55 * S))
        elif tipo == 'cenital':
            ang = math.radians(L(-28, 28))
            pos = C + Vector((math.sin(ang) * 0.3 * S, -math.cos(ang) * 0.3 * S, L(2.7, 1.9) * S * H))
            tgt = C.copy()
        elif tipo == 'lateral':
            pos = C + Vector((1.9 * S, L(-1.0, 0.5) * S, 0.85 * S * H))
            tgt = C + Vector((0, L(-0.4, 0.4) * S, 0))
        elif tipo == 'seguir':
            d = (3.6 * a + 0.6) * float(c.get('distancia', 1.0))
            g = math.radians(c.get('angulo', 24))
            pos = C + Vector((math.sin(g) * d, -math.cos(g) * d, 0.65 * d * H))
            tgt = C.copy()
        elif tipo == 'detalle':
            d = (L(3.6, 2.0) * a + 0.15) * float(c.get('distancia', 1.0))
            g = math.radians(c.get('angulo', 35) + L(-18, 18))
            pos = C + Vector((math.sin(g) * d, -math.cos(g) * d, (0.55 * d + a * 0.4) * H))
            tgt = C.copy()
        else:  # fija
            pos = C + Vector((0.25 * S, -2.0 * S, 1.1 * S * H))
            tgt = C.copy()
            pos.z += math.sin(f / 30 * 0.9) * 0.01 * S
        return pos, tgt, suave_obj

    # Que nada tape lo importante (la caja, un mueble, otro personaje)
    # si es una toma dentro de varias (cortes), solo importa su pedazo de tiempo
    f0, f1 = c.get('_rango', (1, total))
    mitad = max(1, (f0 + f1) // 2)
    sc.frame_set(mitad)
    dg = bpy.context.evaluated_depsgraph_get()

    def partes(ac):
        return set(ac.raiz.children_recursive) | {ac.raiz}

    def tapado(cuadro, quienes, propios, H, alturas=(0.75,)):
        pos, _t, _s = punto(cuadro, H, None)
        for ac in quienes:
            pa = ac.posicion(cuadro)
            for alt in alturas:
                obj = Vector((pa.x, pa.y, pa.z + ac.alto * alt))
                dirv = pos - obj
                hit, _l, _n, _i, quien, _m = sc.ray_cast(dg, obj + dirv.normalized() * 0.03, dirv.normalized(), distance=dirv.length)
                if hit and quien not in propios and not quien.hide_render:
                    return True
        return False

    if tipo in ('detalle', 'seguir') and foco_actor:
        # el ángulo es RELATIVO a la cara del personaje (0 = de frente, 90 = de lado): así nunca sale de espaldas
        # si ya llegó a su lugar al final de la toma, manda hacia dónde mira AL FINAL (el que va al tazón y luego come)
        g_ref = foco_actor.giro_en(f1) if not foco_actor.se_mueve(f1) else foco_actor.giro_en(mitad)
        base = math.degrees(g_ref) + float(c.get('angulo', 30 if tipo == 'detalle' else 40))
        propios = partes(foco_actor)
        # primero busca un ángulo sin NADA enfrente (ni un tazón borroso en primer plano); si no hay, que al menos se vea la cara
        elegido = None
        for alturas in ((0.75, 0.3), (0.75,)):
            for extra in (0, 30, -30, 60, -60, 95, -95):
                c = {**c, 'angulo': base + extra}
                if not any(tapado(q, [foco_actor], propios, H, alturas) for q in (f0, mitad, f1)):
                    elegido = base + extra
                    break
            if elegido is not None:
                break
        c = {**c, 'angulo': base if elegido is None else elegido}
    elif actores and tipo != 'cenital':
        # si algo estorba, la cámara sube
        propios = set()
        for ac in actores:
            propios |= partes(ac)
        # sube solo si a la mayoría no se les ve (uno escondido bajo un palo no debe mandar la cámara al cielo)
        for _ in range(3):
            tapados = sum(any(tapado(q, [ac], propios, H) for q in (f0, mitad, f1)) for ac in actores)
            if tapados * 2 <= len(actores):
                break
            H *= 1.3

    for f in range(1, total + 1):
        pos, tgt, suave_obj = punto(f, H, suave_obj)
        if c.get('mano'):
            pos += Vector((_ruido(f, 1.3, 0.012 * S), _ruido(f, 4.1, 0.008 * S), _ruido(f, 2.7, 0.01 * S)))
            tgt += Vector((_ruido(f, 7.7, 0.006 * S), 0, _ruido(f, 5.2, 0.006 * S)))
        if lim:
            x0, x1, y0, y1, zmax = lim
            pos.x = max(x0, min(x1, pos.x))
            pos.y = max(y0, min(y1, pos.y))
            pos.z = max(0.05, min(zmax, pos.z))
        cam.location = pos
        cam.keyframe_insert('location', frame=f)
        mira.location = tgt
        mira.keyframe_insert('location', frame=f)

    # Fondo borroso (profundidad de campo) en tomas de detalle o si se pide
    if c.get('enfoque', tipo == 'detalle'):
        cam_data.dof.use_dof = True
        cam_data.dof.focus_object = mira
        cam_data.dof.aperture_fstop = float(c.get('fstop', 4.0 if tipo == 'detalle' else 5.6))
    return cam
