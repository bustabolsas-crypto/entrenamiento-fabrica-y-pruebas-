# Fondos fijos para videos largos de monitos (EscenaMonitos): UNA imagen 1920×1080 por lugar, con luz suave.
# Remotion le pone encima los monitos y el desenfoque de cine; así "parece 3D" sin animar nada en 3D.
#
#   python fabrica/blender/fondo.py -- --lugar sala --luz dia --salida remotion-app/public/fondos-yt/sala.jpg [--escala 0.5] [--muestras 64]
#   (o todos:  npm run fondos-yt)
import bpy
import math
import os
import sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import escenarios  # noqa: E402
import utiles as U  # noqa: E402

# Cámara de cada lugar: a la altura de los ojos, de frente, con el piso en el tercio de abajo (ahí pisan los monitos)
CAMARAS = {
    'sala': {'en': (0.1, -4.6, 1.15), 'mira': (0.1, 1.6, 1.05), 'lente': 26},
    'cocina': {'en': (0.0, -4.6, 1.15), 'mira': (0.0, 1.6, 1.05), 'lente': 26},
    'recamara': {'en': (0.2, -4.4, 1.15), 'mira': (0.2, 1.6, 1.0), 'lente': 26},
    'lavanderia': {'en': (0.0, -4.4, 1.15), 'mira': (0.0, 1.6, 1.05), 'lente': 26},
    'parque': {'en': (0.0, -11.0, 1.9), 'mira': (0.0, 4.0, 1.6), 'lente': 30},
    'calle': {'en': (0.0, -12.5, 2.3), 'mira': (0.0, 3.6, 2.3), 'lente': 30},
    'fonda': {'en': (0.0, -4.9, 1.2), 'mira': (0.0, 2.0, 1.05), 'lente': 24},
}


LUZ_ACTUAL = ['dia']


def cerrar_cuarto():
    """En cuartos: pone techo y la pared que falte (en el cine 3D se dejan abiertos para mover la cámara;
    en una foto fija se veía el cielo gris por arriba y por un lado)."""
    fondo = bpy.data.objects.get('pared_fondo')
    if not fondo:
        return
    bpy.context.view_layer.update()
    mn, mx = U.caja_limite([fondo])
    ancho, alto, y = mx.x - mn.x, mx.z - mn.z, mx.y
    color = '#efe3cf'
    try:
        bsdf = [n for n in fondo.active_material.node_tree.nodes if n.type in ('RGB',)]
        if bsdf:
            c = bsdf[0].outputs[0].default_value
            color = '#%02x%02x%02x' % tuple(int(max(0, min(1, v)) ** (1 / 2.2) * 255) for v in c[:3])
    except Exception:
        pass
    U.caja('techo', ((mn.x + mx.x) / 2, y - 6, alto + 0.03), (ancho + 0.6, 16, 0.06), '#f6f1e8', solido=False, linea=False)
    if not bpy.data.objects.get('pared_der'):
        U.caja('pared_der', (mx.x + 0.06, y - 6, alto / 2), (0.12, 16, alto), color, solido=False, linea=False)
    if not bpy.data.objects.get('pared_izq'):
        U.caja('pared_izq', (mn.x - 0.06, y - 6, alto / 2), (0.12, 16, alto), color, solido=False, linea=False)
    # con techo ya no entra el sol: luz de plafón suave (como en las ilustraciones) + rebote cálido desde la cámara
    luz = LUZ_ACTUAL[0]
    bpy.ops.object.light_add(type='AREA', location=((mn.x + mx.x) / 2, y - 2.2, alto - 0.05))
    a = bpy.context.object
    a.data.shape = 'RECTANGLE'
    a.data.size, a.data.size_y = ancho * 0.8, 4.0
    a.data.energy = {'dia': 430, 'tarde': 360, 'noche': 110}.get(luz, 430)
    a.data.color = U.hex_rgb({'dia': '#fff4e2', 'tarde': '#ffd9b0', 'noche': '#ffb978'}.get(luz, '#fff4e2'))
    bpy.ops.object.light_add(type='AREA', location=((mn.x + mx.x) / 2, y - 7, 1.4), rotation=(math.radians(90), 0, 0))
    r = bpy.context.object
    r.data.size, r.data.size_y = ancho, 2.0
    r.data.energy = {'dia': 230, 'tarde': 190, 'noche': 50}.get(luz, 230)
    r.data.color = U.hex_rgb('#ffe9d2' if luz != 'noche' else '#8fa2ff')
    r.data.use_shadow = False


def argumentos():
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    op = {'lugar': 'sala', 'luz': 'dia', 'salida': 'fondo.jpg', 'escala': 1.0, 'muestras': 48, 'raiz': os.getcwd()}
    for i in range(0, len(a) - 1, 2):
        k, v = a[i].lstrip('-'), a[i + 1]
        op[k] = float(v) if k == 'escala' else int(v) if k == 'muestras' else v
    return op


def main():
    op = argumentos()
    U.RAIZ = op['raiz']
    U.LOOK = 'suave'  # sin contorno: luz suave como ilustración
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    r = sc.render
    r.resolution_x, r.resolution_y = 1920, 1080
    r.resolution_percentage = max(10, int(round(op['escala'] * 100)))
    motores = [e.identifier for e in r.bl_rna.properties['engine'].enum_items]
    r.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in motores else 'BLENDER_EEVEE'
    U.MOTOR = 'eevee'
    for k, v in (('taa_render_samples', op['muestras']), ('use_shadows', True), ('use_gtao', True), ('use_raytracing', True), ('shadow_ray_count', 2)):
        if hasattr(sc.eevee, k):
            try:
                setattr(sc.eevee, k, v)
            except Exception:
                pass
    try:
        sc.view_settings.view_transform = 'AgX'
        sc.view_settings.look = 'AgX - Punchy'
    except Exception:
        try:
            sc.view_settings.view_transform = 'Filmic'
        except Exception:
            pass
    r.image_settings.file_format = 'JPEG'
    r.image_settings.quality = 90

    spec = {'luz': op['luz']}
    esc = escenarios.armar(op['lugar'], spec)
    U.luces(op['luz'], esc)
    LUZ_ACTUAL[0] = op['luz']
    cerrar_cuarto()
    if op['luz'] == 'noche':
        # de noche la luz es de las lámparas: más fuertes y cálidas (si no, sale todo negro)
        for o in bpy.data.objects:
            if o.type == 'LIGHT' and o.data.type == 'POINT':
                o.data.energy *= 5
                o.data.shadow_soft_size = 0.5
        # adentro el cielo casi no se ve (techo): luz ambiente media; afuera, cielo oscuro de verdad
        bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value = 0.45 if bpy.data.objects.get('pared_fondo') else 0.06

    c = CAMARAS.get(op['lugar'], CAMARAS['sala'])
    cam_d = bpy.data.cameras.new('cam')
    cam_d.lens = c['lente']
    cam = bpy.data.objects.new('cam', cam_d)
    sc.collection.objects.link(cam)
    cam.location = Vector(c['en'])
    d = Vector(c['mira']) - cam.location
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam

    os.makedirs(os.path.dirname(os.path.abspath(op['salida'])), exist_ok=True)
    r.filepath = os.path.abspath(op['salida'])
    bpy.ops.render.render(write_still=True)
    print('FONDO', op['lugar'], op['luz'], r.filepath)


main()
