# BIBLIOTECA 3D — mundo "costa": montaña nevada → río por el valle → playa → mar.
# Se renderiza UNA vez por toma y luz; los videos solo usan los clips ya hechos (pieza Toma3D).
# Uso: blender -b -P costa.py -- --toma costa-lejos --luz dia --frames 120 --res 1080x1920 --salida /tmp/out
#   o con el módulo bpy de Python:  python costa.py --toma ... (mismos argumentos)
# Todo con código: terreno, colores, árboles, agua. Nada de modelos externos.
import bpy, math, sys, os, argparse
from mathutils import Vector, noise

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
ap = argparse.ArgumentParser()
ap.add_argument('--toma', default='costa-lejos')
ap.add_argument('--luz', default='dia')
ap.add_argument('--frames', type=int, default=120)
ap.add_argument('--res', default='1080x1920')
ap.add_argument('--muestras', type=int, default=16)
ap.add_argument('--salida', default='/tmp/costa')
ap.add_argument('--hdri', default='', help='cielo de verdad de Poly Haven (CC0), archivo .hdr; si no, cielo calculado')
ap.add_argument('--solo', type=int, default=-1, help='renderiza solo ese cuadro (para revisar)')
A = ap.parse_args(argv)

# ---------- tomas: cámara inicio → fin (ubicación, a dónde mira, lente) ----------
TOMAS = {
    # vista general: se entiende todo el camino de la sal
    'costa-lejos': dict(desde=((16, -24, 11), (-6, 16, 4)), hasta=((13, -21, 10), (-6, 17, 4)), lente=24),
    # la montaña con nieve, de cerca
    'costa-montana': dict(desde=((4, 4, 12), (-15, 30, 13)), hasta=((2, 6, 13), (-15, 30, 13)), lente=30),
    # el río bajando por el valle (cámara siguiendo el río)
    'costa-rio': dict(desde=((-1, 6, 4.5), (-9, 20, 3)), hasta=((-3, 9, 5), (-10, 22, 4)), lente=24),
    # donde el río entra al mar (la desembocadura)
    'costa-desembocadura': dict(desde=((6, -10, 3.2), (-2, -2, 0.3)), hasta=((5, -9, 3), (-2, -2, 0.3)), lente=28),
    # mar abierto desde la playa: horizonte bajo, mucho cielo (para títulos y cierres)
    'costa-mar': dict(desde=((0, -4, 1.6), (0, -60, 2.5)), hasta=((0, -5, 1.6), (0, -60, 2.5)), lente=26),
    # la ladera rocosa donde la lluvia gasta la roca (primer paso del mecanismo)
    'costa-roca': dict(desde=((-4, 18, 9), (-14, 30, 10)), hasta=((-5, 19, 9.5), (-14, 30, 10.5)), lente=32),
    # pegado a la superficie del mar: aquí se ve el vapor subir y la sal quedarse
    'costa-superficie': dict(desde=((3, -14, 1.1), (-4, -40, 0.6)), hasta=((2, -15, 1.0), (-4, -40, 0.6)), lente=30),
    # la tierra desde arriba, para medir la capa de sal "sobre la tierra"
    'costa-llanura': dict(desde=((22, -2, 14), (2, 10, 1)), hasta=((20, -1, 13), (2, 10, 1)), lente=26),
}
T = TOMAS[A.toma]

bpy.ops.wm.read_factory_settings(use_empty=True)
noise.seed_set(7)
sc = bpy.context.scene
RW, RH = (int(v) for v in A.res.split('x'))

def ruido(x, y, s=1.0):
    return noise.fractal(Vector((x * s, y * s, 0.3)), 0.5, 2.0, 5)

RIO = [(-13, 26), (-10, 23), (-11, 19), (-6, 14), (-7, 8), (-2, 4), (-3, -1), (-1.5, -5.2), (-1, -8)]
def dist_rio(x, y):
    best = 1e9
    for (ax, ay), (bx, by) in zip(RIO, RIO[1:]):
        vx, vy = bx - ax, by - ay
        t = max(0, min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy)))
        best = min(best, math.hypot(x - ax - vx * t, y - ay - vy * t))
    return best

def altura(x, y):
    m = 16 * math.exp(-(((x + 16) / 10) ** 2 + ((y - 34) / 10) ** 2))
    m += 9 * math.exp(-(((x - 8) / 9) ** 2 + ((y - 38) / 8) ** 2))
    m += 6 * math.exp(-(((x - 26) / 8) ** 2 + ((y - 26) / 9) ** 2))
    h = 2.2 + 0.12 * y + m + 0.8 * ruido(x, y, 0.08) + 0.15 * ruido(x, y, 0.4)
    h -= 1.2 * math.exp(-(dist_rio(x, y) / 1.6) ** 2)
    costa = min(1, max(0, (y + 6) / 8))
    return h * costa - 1.2 * (1 - costa)

# ---------- terreno con colores por altura ----------
bpy.ops.mesh.primitive_grid_add(x_subdivisions=260, y_subdivisions=260, size=1)
ter = bpy.context.object
ter.scale = (110, 110, 1); bpy.ops.object.transform_apply(scale=True)
me = ter.data
for v in me.vertices: v.co.z = altura(v.co.x, v.co.y)
col = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT')
for i, v in enumerate(me.vertices):
    z = v.co.z
    if z < 0.35: c = (0.80, 0.71, 0.52)
    elif z < 4: c = (0.13, 0.33, 0.09)
    elif z < 8: c = (0.30, 0.27, 0.19)
    elif z < 12.5: c = (0.42, 0.40, 0.39)
    else: c = (0.95, 0.96, 0.99)
    j = 0.07 * ruido(v.co.x, v.co.y, 0.9)
    col.data[i].color = (max(0, c[0] + j), max(0, c[1] + j), max(0, c[2] + j), 1)
for p in me.polygons: p.use_smooth = True
mt = bpy.data.materials.new('tierra'); mt.use_nodes = True
b = mt.node_tree.nodes['Principled BSDF']
a = mt.node_tree.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'col'
mt.node_tree.links.new(a.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = 0.92
me.materials.append(mt)

# ---------- árboles (pinos low-poly, duplicados enlazados: baratos) ----------
bpy.ops.mesh.primitive_cone_add(vertices=7, radius1=0.45, depth=1.6, location=(0, 0, 0.95))
copa = bpy.context.object
bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.09, depth=0.4, location=(0, 0, 0.2))
tronco = bpy.context.object
for o in (copa, tronco): o.select_set(True)
bpy.context.view_layer.objects.active = copa
mc = bpy.data.materials.new('pino'); mc.use_nodes = True; mc.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.04, 0.16, 0.05, 1)
mtr = bpy.data.materials.new('tronco'); mtr.use_nodes = True; mtr.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.18, 0.1, 0.05, 1)
copa.data.materials.append(mc); tronco.data.materials.append(mtr)
bpy.ops.object.join(); pino = bpy.context.object; pino.location = (0, 0, -100)
k = 0
for i in range(2600):
    x = (noise.random() - 0.5) * 100; y = (noise.random() - 0.3) * 70
    z = altura(x, y)
    if not (0.7 < z < 7) or dist_rio(x, y) < 1.4: continue
    if ruido(x, y, 0.15) < -0.05: continue  # bosques en manchones, no parejo
    if any(math.hypot(x - c[0][0], y - c[0][1]) < 6 for c in (T['desde'], T['hasta'])): continue  # nada pegado a la cámara
    d = bpy.data.objects.new(f'p{k}', pino.data); sc.collection.objects.link(d)
    s = 0.6 + noise.random() * 0.7
    d.location = (x, y, z - 0.05); d.scale = (s, s, s * (0.9 + noise.random() * 0.4)); d.rotation_euler[2] = noise.random() * 6.28
    k += 1

# ---------- piedras en la ladera (la roca que la lluvia va gastando) ----------
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.5, location=(0, 0, -100))
piedra = bpy.context.object
for v in piedra.data.vertices: v.co *= 0.75 + 0.5 * noise.random()
mp = bpy.data.materials.new('piedra'); mp.use_nodes = True
mp.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.36, 0.33, 0.3, 1)
mp.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.95
piedra.data.materials.append(mp)
for i in range(1400):
    x = (noise.random() - 0.5) * 70; y = 8 + noise.random() * 42
    z = altura(x, y)
    if not (5 < z < 13): continue
    d = bpy.data.objects.new(f'r{i}', piedra.data); sc.collection.objects.link(d)
    s_ = 0.4 + noise.random() * 1.2
    d.location = (x, y, z - 0.1); d.scale = (s_, s_ * (0.7 + noise.random() * 0.6), s_ * 0.6); d.rotation_euler = (noise.random(), noise.random(), noise.random() * 6.28)

# ---------- agua animada (mar y río) ----------
def agua(nombre, color, escala, fuerza, vel):
    m = bpy.data.materials.new(nombre); m.use_nodes = True
    nt = m.node_tree; bs = nt.nodes['Principled BSDF']
    bs.inputs['Base Color'].default_value = color; bs.inputs['Roughness'].default_value = 0.05
    bs.inputs['IOR'].default_value = 1.33
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.noise_dimensions = '4D'; nz.inputs['Scale'].default_value = escala
    bu = nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = fuerza
    nt.links.new(nz.outputs['Fac'], bu.inputs['Height']); nt.links.new(bu.outputs['Normal'], bs.inputs['Normal'])
    nz.inputs['W'].default_value = 0; nz.inputs['W'].keyframe_insert('default_value', frame=1)
    nz.inputs['W'].default_value = vel; nz.inputs['W'].keyframe_insert('default_value', frame=A.frames)
    for fc in (m.node_tree.animation_data.action.fcurves if hasattr(m.node_tree.animation_data.action, 'fcurves') else []):
        for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
    return m
bpy.ops.mesh.primitive_plane_add(size=600)
bpy.context.object.data.materials.append(agua('mar', (0.01, 0.14, 0.3, 1), 30, 0.18, 1.2))

pts = []
for (ax, ay), (bx, by) in zip(RIO, RIO[1:]):
    for q in range(30): s = q / 30; pts.append((ax + (bx - ax) * s, ay + (by - ay) * s))
pts.append(RIO[-1])
pts = [p for p in pts if altura(*p) > 0.12]  # el río termina en la playa, no flota sobre el mar
vs, fs = [], []
for i, (x, y) in enumerate(pts):
    p0, p1 = pts[max(i - 1, 0)], pts[min(i + 1, len(pts) - 1)]
    nx, ny = p1[0] - p0[0], p1[1] - p0[1]; L = math.hypot(nx, ny) or 1
    w = 0.25 + 0.45 * (1 - y / 30)
    for sg in (-1, 1):
        xx, yy = x - ny / L * w * sg, y + nx / L * w * sg
        vs.append((xx, yy, max(0.03, altura(xx, yy) + 0.06)))
for i in range(len(pts) - 1): fs.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
rm = bpy.data.meshes.new('rio'); rm.from_pydata(vs, [], fs)
rio = bpy.data.objects.new('rio', rm); sc.collection.objects.link(rio)
for pg in rm.polygons: pg.use_smooth = True
rio.data.materials.append(agua('rioM', (0.08, 0.36, 0.6, 1), 60, 0.3, 3.0))

# ---------- luz ----------
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
bg = w.node_tree.nodes['Background']
if A.hdri and os.path.exists(A.hdri):
    # cielo real (Poly Haven, CC0): nubes y luz de verdad; el sol de la lámpara solo afina las sombras
    env = w.node_tree.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(A.hdri)
    mp = w.node_tree.nodes.new('ShaderNodeMapping'); tc = w.node_tree.nodes.new('ShaderNodeTexCoord')
    mp.inputs['Rotation'].default_value[2] = math.radians(200)
    w.node_tree.links.new(tc.outputs['Generated'], mp.inputs['Vector']); w.node_tree.links.new(mp.outputs['Vector'], env.inputs['Vector'])
    w.node_tree.links.new(env.outputs['Color'], bg.inputs['Color']); bg.inputs['Strength'].default_value = 1.0
    bpy.ops.object.light_add(type='SUN', rotation=(math.radians(55), 0, math.radians(200)))
    bpy.context.object.data.energy = 1.5 if A.luz != 'atardecer' else 0.8
    if A.luz == 'atardecer': bpy.context.object.data.color = (1, 0.62, 0.35)
elif A.luz == 'noche':
    bg.inputs['Color'].default_value = (0.004, 0.008, 0.03, 1); bg.inputs['Strength'].default_value = 1
    bpy.ops.object.light_add(type='SUN', rotation=(math.radians(60), 0, math.radians(160)))
    bpy.context.object.data.energy = 0.25; bpy.context.object.data.color = (0.6, 0.7, 1)
else:
    sky = w.node_tree.nodes.new('ShaderNodeTexSky')
    elev, rot, sol = {'dia': (32, 200, 3.5), 'atardecer': (4, 175, 2.2), 'tormenta': (25, 200, 0.6)}.get(A.luz, (32, 200, 3.5))
    sky.sun_elevation = math.radians(elev); sky.sun_rotation = math.radians(rot)
    w.node_tree.links.new(sky.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = 0.05 if A.luz == 'tormenta' else 0.12
    bpy.ops.object.light_add(type='SUN', rotation=(math.radians(90 - elev), 0, math.radians(rot)))
    bpy.context.object.data.energy = sol
    if A.luz == 'atardecer': bpy.context.object.data.color = (1, 0.62, 0.35)

# ---------- cámara ----------
bpy.ops.object.camera_add(); cam = bpy.context.object; sc.camera = cam
cam.data.lens = T['lente']
mira = bpy.data.objects.new('mira', None); sc.collection.objects.link(mira)
tr = cam.constraints.new('TRACK_TO'); tr.target = mira; tr.track_axis = 'TRACK_NEGATIVE_Z'; tr.up_axis = 'UP_Y'
for fr, (pos, obj) in ((1, T['desde']), (A.frames, T['hasta'])):
    cam.location = pos; cam.keyframe_insert('location', frame=fr)
    mira.location = obj; mira.keyframe_insert('location', frame=fr)

sc.frame_start, sc.frame_end = 1, A.frames

# ---------- puntos clave en pantalla (para que Remotion ponga placas, sal y flechas EXACTO encima) ----------
import json
from bpy_extras.object_utils import world_to_camera_view
PUNTOS = {'pico': (-16, 34, 16.5), 'mar': (4, -11, 0), 'playa': (-4, -5.5, 0.3), 'desembocadura': (-1.5, -5.2, 0.1), 'valle': (-6, 14, altura(-6, 14))}
rio3d = [(x, y, altura(x, y) + 0.1) for x, y in RIO if altura(x, y) > 0.12]
def proyectar(fr):
    sc.frame_set(fr); bpy.context.view_layer.update()
    pt = lambda p: [round(v, 4) for v in (lambda c: (c.x, 1 - c.y, c.z))(world_to_camera_view(sc, cam, Vector(p)))]
    # zonas: muestras del mar y de la montaña, para que los efectos (vapor, lluvia, sal) salgan del lugar correcto
    vis = lambda q: 0 <= q[0] <= 1 and 0 <= q[1] <= 1 and q[2] > 0
    mar = [pt((x, y, 0.05)) for x in range(-40, 41, 4) for y in range(-60, -6, 3)]
    mont = [pt((x, y, altura(x, y))) for x in range(-30, 31, 2) for y in range(10, 50, 2) if altura(x, y) > 8]
    tierra = [pt((x, y, altura(x, y))) for x in range(-20, 31, 3) for y in range(-4, 24, 3) if 0.5 < altura(x, y) < 6]
    return {'puntos': {k: pt(p) for k, p in PUNTOS.items()}, 'rio': [pt(p) for p in rio3d],
            'zonas': {'mar': [q for q in mar if vis(q)], 'montana': [q for q in mont if vis(q)], 'tierra': [q for q in tierra if vis(q)]}}
os.makedirs(A.salida, exist_ok=True)
json.dump({'toma': A.toma, 'frames': A.frames, 'inicio': proyectar(1), 'fin': proyectar(A.frames)}, open(os.path.join(A.salida, f'{A.toma}.json'), 'w'))
sc.render.fps = 30
sc.render.engine = 'CYCLES'; sc.cycles.samples = A.muestras; sc.cycles.use_denoising = True
sc.render.use_persistent_data = True  # no rearma la escena en cada cuadro
sc.cycles.use_adaptive_sampling = True
sc.render.resolution_x, sc.render.resolution_y = RW, RH
sc.view_settings.view_transform = 'AgX'
try: sc.view_settings.look = 'AgX - Punchy'
except Exception: pass
os.makedirs(A.salida, exist_ok=True)
if A.solo >= 0:
    sc.frame_set(A.solo); sc.render.filepath = os.path.join(A.salida, f'{A.toma}-{A.luz}-prueba.png')
    bpy.ops.render.render(write_still=True)
else:
    sc.render.filepath = os.path.join(A.salida, f'{A.toma}-{A.luz}-')
    sc.render.image_settings.file_format = 'PNG'
    bpy.ops.render.render(animation=True)
print('listo', A.toma, A.luz)
