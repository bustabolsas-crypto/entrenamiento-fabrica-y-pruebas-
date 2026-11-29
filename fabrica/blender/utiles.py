# Utilidades del cine 3D: materiales, importar modelos, físicas, luces y el mapa por donde se puede caminar.
import bpy
import heapq
import math
import os
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

RAIZ = os.getcwd()
ARCHIVOS = {}
MOTOR = 'eevee'
LOOK = 'caricatura'

# Escala de cada fuente para que todo quede en metros reales
ESCALA_FUENTE = {'muebles': 0.7, 'cocina': 0.7, 'ciudad': 1.0, 'halloween': 0.7, 'prototipo': 0.7, 'aventureros': 0.55}
# Altos reales (m) de los modelos low poly (cuando no traen un alto en el guion)
ALTOS = {
    'cat': 0.3, 'pug': 0.32, 'shiba': 0.5, 'husky': 0.6, 'fox': 0.4, 'wolf': 0.8, 'wolf_cartoon': 0.8, 'deer': 1.3, 'stag': 1.6,
    'frog': 0.12, 'crab': 0.15, 'fish': 0.25, 'bat': 0.3, 'bee': 0.15, 'dino': 2.5, 'trex': 4.5, 'raptor': 1.6,
    'apple': 0.09, 'banana': 0.2, 'burger': 0.12, 'cake': 0.2, 'carrot': 0.2, 'cheese': 0.12, 'cookie': 0.08, 'cupcake': 0.1,
    'donut': 0.1, 'fries': 0.15, 'hot_dog': 0.18, 'ice_cream': 0.2, 'pizza': 0.35, 'sushi': 0.08, 'taco': 0.15, 'watermelon': 0.3,
    'barrel': 0.9, 'crate': 0.6, 'chest': 0.6, 'coin': 0.05, 'pumpkin': 0.35, 'bush': 0.7, 'tree_oak': 4, 'tree_pine': 5,
    'sedan': 1.4, 'suv': 1.7, 'taxi': 1.4, 'van': 2.2, 'truck': 3, 'rocket': 6,
}
COMIDA = {'apple', 'banana', 'burger', 'cake', 'carrot', 'cheese', 'cookie', 'cupcake', 'donut', 'fries', 'hot_dog', 'ice_cream', 'pizza', 'sushi', 'taco', 'watermelon', 'coin'}
PREFIJOS_ALTO = [('blocky_', 1.7), ('mini_', 1.7), ('building_', 8), ('skyscraper_', 30), ('tree_', 4.5), ('rock_', 1)]


def hex_rgb(h, a=None):
    h = h.lstrip('#')
    if len(h) == 3:
        h = ''.join(c * 2 for c in h)
    rgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    return (*lin, a) if a is not None else tuple(lin)


def hex_srgb(h):
    """Color tal cual (sin pasar a lineal): para pintar pixeles de imágenes."""
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def B(x, z, y=0.0):
    """Del JSON (x, z hacia la cámara, y altura) a Blender (x, y, z arriba)."""
    return Vector((x, -z, y))


def coleccion(nombre):
    c = bpy.data.collections.get(nombre)
    if not c:
        c = bpy.data.collections.new(nombre)
        bpy.context.scene.collection.children.link(c)
    return c


def con_linea(o):
    """Mete el objeto a la colección que lleva contorno."""
    c = coleccion('con_linea')
    if o.name not in c.objects:
        c.objects.link(o)


# ---------------- Materiales ----------------
def _nodos_caricatura(m, color_out, tex_socket=None, brillo=1.0):
    """Arma en el material m el sombreado caricatura. color_out: tupla RGB o None si viene de tex_socket."""
    nt = m.node_tree
    n, l = nt.nodes, nt.links
    out = n.new('ShaderNodeOutputMaterial')
    if tex_socket is not None:
        albedo = tex_socket
    else:
        rgb = n.new('ShaderNodeRGB')
        rgb.outputs[0].default_value = (*color_out, 1)
        albedo = rgb.outputs[0]
    if LOOK == 'suave':
        p = n.new('ShaderNodeBsdfPrincipled')
        l.new(albedo, p.inputs['Base Color'])
        p.inputs['Roughness'].default_value = 0.75
        l.new(p.outputs[0], out.inputs[0])
        return
    if MOTOR == 'eevee':
        dif = n.new('ShaderNodeBsdfDiffuse')
        dif.inputs[0].default_value = (1, 1, 1, 1)
        s2r = n.new('ShaderNodeShaderToRGB')
        ramp = n.new('ShaderNodeValToRGB')
        ramp.color_ramp.interpolation = 'CONSTANT'
        els = ramp.color_ramp.elements
        # sombras un poco moradas-cálidas (como caricatura de cine), no grises
        els[0].position, els[0].color = 0.0, (0.58, 0.52, 0.64, 1)
        els[1].position, els[1].color = 0.42, (0.86, 0.8, 0.84, 1)
        e3 = els.new(0.78)
        e3.color = (1.0, 1.0, 1.0, 1)
        mul = n.new('ShaderNodeMix')
        mul.data_type = 'RGBA'
        mul.blend_type = 'MULTIPLY'
        mul.inputs['Factor'].default_value = 1.0
        emi = n.new('ShaderNodeEmission')
        emi.inputs['Strength'].default_value = brillo
        l.new(dif.outputs[0], s2r.inputs[0])
        bw = n.new('ShaderNodeRGBToBW')
        l.new(s2r.outputs[0], bw.inputs[0])
        l.new(bw.outputs[0], ramp.inputs[0])
        l.new(albedo, mul.inputs['A'])
        l.new(ramp.outputs[0], mul.inputs['B'])
        l.new(mul.outputs['Result'], emi.inputs[0])
        l.new(emi.outputs[0], out.inputs[0])
    else:
        # Cycles no tiene "Shader to RGB": sombra = emisión tenue + Toon BSDF (corte duro de luz)
        sombra = n.new('ShaderNodeMix')
        sombra.data_type = 'RGBA'
        sombra.blend_type = 'MULTIPLY'
        sombra.inputs['Factor'].default_value = 1.0
        sombra.inputs['B'].default_value = (0.6, 0.6, 0.66, 1)
        l.new(albedo, sombra.inputs['A'])
        emi = n.new('ShaderNodeEmission')
        l.new(sombra.outputs['Result'], emi.inputs[0])
        toon = n.new('ShaderNodeBsdfToon')
        toon.component = 'DIFFUSE'
        toon.inputs['Size'].default_value = 0.6
        toon.inputs['Smooth'].default_value = 0.04
        luz = n.new('ShaderNodeMix')
        luz.data_type = 'RGBA'
        luz.blend_type = 'MULTIPLY'
        luz.inputs['Factor'].default_value = 1.0
        luz.inputs['B'].default_value = (0.45, 0.45, 0.45, 1)
        l.new(albedo, luz.inputs['A'])
        l.new(luz.outputs['Result'], toon.inputs['Color'])
        add = n.new('ShaderNodeAddShader')
        l.new(emi.outputs[0], add.inputs[0])
        l.new(toon.outputs[0], add.inputs[1])
        l.new(add.outputs[0], out.inputs[0])


_cache_mat = {}


def material(color, nombre=None, brillo=1.0):
    clave = (color, nombre, brillo, LOOK, MOTOR)
    if clave in _cache_mat:
        return _cache_mat[clave]
    m = bpy.data.materials.new(nombre or 'm_' + color.lstrip('#'))
    m.use_nodes = True
    for x in list(m.node_tree.nodes):
        m.node_tree.nodes.remove(x)
    _nodos_caricatura(m, hex_rgb(color), brillo=brillo)
    _cache_mat[clave] = m
    return m


def material_textura(nombre, imagen, escala=(1, 1)):
    """Material caricatura con una imagen (piso, madera, tapete)."""
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    nt = m.node_tree
    for x in list(nt.nodes):
        nt.nodes.remove(x)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (escala[0], escala[1], 1)
    tx = nt.nodes.new('ShaderNodeTexImage')
    tx.image = imagen
    tx.interpolation = 'Closest' if imagen.size[0] <= 64 else 'Linear'
    nt.links.new(tc.outputs['UV'], mp.inputs[0])
    nt.links.new(mp.outputs[0], tx.inputs[0])
    _nodos_caricatura(m, None, tex_socket=tx.outputs['Color'])
    return m


def convertir_materiales(obj, color=None):
    """Pasa los materiales de un modelo importado a caricatura, conservando su textura o color."""
    hechos = {}
    for o in [obj] + list(obj.children_recursive):
        if o.type != 'MESH':
            continue
        for slot in o.material_slots:
            m = slot.material
            if not m:
                continue
            if m.name in hechos:
                slot.material = hechos[m.name]
                continue
            nuevo = m.copy()
            nuevo.use_nodes = True
            nt = nuevo.node_tree
            pr = next((x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'), None)
            tex = None
            base = (0.8, 0.8, 0.8)
            if pr:
                bc = pr.inputs['Base Color']
                if bc.is_linked:
                    tex = bc.links[0].from_socket
                else:
                    base = tuple(bc.default_value[:3])
            else:
                base = tuple(m.diffuse_color[:3])
            # pelaje de animales: "Main" toma el color pedido, "Main_Light" una versión clarita
            if color:
                c = hex_rgb(color)
                if m.name.lower() in ('main', 'material') or m.name.lower().startswith('main.'):
                    base, tex = c, None
                elif 'light' in m.name.lower():
                    base, tex = tuple(x + (1 - x) * 0.6 for x in c), None
            # conservar solo la textura y lo que la alimenta (coordenadas, mapeo); lo demás se rehace
            guardar = set()
            if tex is not None:
                pila = [tex.node]
                while pila:
                    nd = pila.pop()
                    if nd in guardar:
                        continue
                    guardar.add(nd)
                    for entrada in nd.inputs:
                        for lk in entrada.links:
                            pila.append(lk.from_node)
            for x in list(nt.nodes):
                if x not in guardar:
                    nt.nodes.remove(x)
            _nodos_caricatura(nuevo, base, tex_socket=tex)
            hechos[m.name] = nuevo
            slot.material = nuevo


# ---------------- Importar modelos ----------------
_indice = None


def ruta_modelo(nombre):
    global _indice
    if nombre in ARCHIVOS:
        return ARCHIVOS[nombre]
    if _indice is None:
        import json
        f = os.path.join(RAIZ, 'contenido', 'modelos-cine', 'indice.json')
        _indice = json.load(open(f, encoding='utf-8')) if os.path.exists(f) else {}
    if nombre in _indice:
        return os.path.join(RAIZ, 'contenido', 'modelos-cine', _indice[nombre])
    raise FileNotFoundError(f'No encontré el modelo "{nombre}" (corre: npm run modelos-cine)')


def importar(nombre):
    """Importa un modelo y regresa un vacío padre (raíz) que se puede mover, girar y escalar."""
    antes = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=ruta_modelo(nombre), import_shading='NORMALS', guess_original_bind_pose=False)
    nuevos = [o for o in bpy.data.objects if o not in antes]
    # algunos modelos con huesos traen figuras de ayuda escondidas (Icosphere, Cube...): fuera
    if any(o.type == 'ARMATURE' for o in nuevos):
        import re as _re
        basura = [o for o in nuevos if o.type == 'MESH' and _re.match(r'^(Icosphere|Sphere|Cube|Plane|Cylinder)(\.\d+)?$', o.name)
                  and not (o.parent and o.parent.type == 'ARMATURE')]
        for o in basura:
            nuevos.remove(o)
            bpy.data.objects.remove(o, do_unlink=True)
    raiz = bpy.data.objects.new('m_' + nombre.replace('/', '_'), None)
    bpy.context.scene.collection.objects.link(raiz)
    for o in nuevos:
        if o.parent is None:
            o.parent = raiz
    for o in nuevos:
        if o.type == 'MESH':
            con_linea(o)
    return raiz, nuevos


def caja_limite(objs):
    pts = [o.matrix_world @ Vector(c) for o in objs if o.type == 'MESH' for c in o.bound_box]
    if not pts:
        return Vector((0, 0, 0)), Vector((0, 0, 0))
    mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return mn, mx


def alto_de(nombre):
    corto = nombre.split('/')[-1]
    if corto in ALTOS:
        return ALTOS[corto]
    for p, h in PREFIJOS_ALTO:
        if corto.startswith(p):
            return h
    return None


def colocar(raiz, nuevos, nombre, alto=None, escala=None):
    """Escala el modelo a metros reales y lo deja con la base en el piso y centrado en su raíz."""
    bpy.context.view_layer.update()
    mn, mx = caja_limite(nuevos)
    fuente = nombre.split('/')[0] if '/' in nombre else None
    h = mx.z - mn.z
    lado = max(mx.x - mn.x, mx.y - mn.y, h)
    corto = nombre.split('/')[-1]
    # la comida y las cosas planas se miden por su lado más largo (una pizza es ancha, no alta)
    medida = lado if (corto in COMIDA or h < 0.25 * max(mx.x - mn.x, mx.y - mn.y)) else h
    if escala:
        s = escala
    elif alto or alto_de(nombre):
        s = (alto or alto_de(nombre)) / max(medida, 1e-4)
    elif fuente in ESCALA_FUENTE:
        s = ESCALA_FUENTE[fuente]
    else:
        # KayKit sin prefijo (muebles, cocina...): misma escala que su paquete
        ruta = ruta_modelo(nombre).replace('\\', '/')
        s = 0.7 if 'KayKit' in ruta else 1.0
    centro = (mn + mx) / 2
    for o in nuevos:
        if o.parent == raiz:
            o.location -= Vector((centro.x, centro.y, mn.z))
    raiz.scale = (s, s, s)
    bpy.context.view_layer.update()
    return s


# ---------------- Primitivas con contorno ----------------
def caja(nombre, centro, tam, color=None, mat=None, solido=True, piso=False, linea=True, bisel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=centro)
    o = bpy.context.object
    o.name = nombre
    o.scale = tam
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bisel:
        md = o.modifiers.new('bisel', 'BEVEL')
        md.width = bisel
        md.segments = 2
    o.data.materials.append(mat or material(color or '#cccccc'))
    if linea:
        con_linea(o)
    o['solido'] = bool(solido)
    o['piso'] = bool(piso)
    return o


def cilindro(nombre, centro, radio, alto, color=None, mat=None, lados=32, solido=True, linea=True, radio2=None, abierto=False):
    if radio2 is not None:
        bpy.ops.mesh.primitive_cone_add(vertices=lados, radius1=radio, radius2=radio2, depth=alto, location=centro, end_fill_type='NOTHING' if abierto else 'NGON')
    else:
        bpy.ops.mesh.primitive_cylinder_add(vertices=lados, radius=radio, depth=alto, location=centro, end_fill_type='NOTHING' if abierto else 'NGON')
    o = bpy.context.object
    o.name = nombre
    bpy.ops.object.shade_smooth()
    o.data.materials.append(mat or material(color or '#cccccc'))
    if abierto:
        sol = o.modifiers.new('grosor', 'SOLIDIFY')
        sol.thickness = 0.01
    if linea:
        con_linea(o)
    o['solido'] = bool(solido)
    return o


def esfera(nombre, centro, radio, color=None, mat=None, linea=True):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radio, location=centro, segments=24, ring_count=12)
    o = bpy.context.object
    o.name = nombre
    bpy.ops.object.shade_smooth()
    o.data.materials.append(mat or material(color or '#ffffff'))
    if linea:
        con_linea(o)
    return o


def plano(nombre, centro, tam, mat, piso=True, linea=False):
    bpy.ops.mesh.primitive_plane_add(size=1, location=centro)
    o = bpy.context.object
    o.name = nombre
    o.scale = (tam[0], tam[1], 1)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(mat)
    o['piso'] = piso
    if linea:
        con_linea(o)
    return o


# ---------------- Imágenes hechas con código ----------------
def imagen(nombre, ancho, alto, pintar):
    """Crea una imagen; pintar(px, w, h) recibe una lista RGBA plana para llenar."""
    img = bpy.data.images.new(nombre, ancho, alto)
    px = [0.0] * (ancho * alto * 4)
    pintar(px, ancho, alto)
    img.pixels.foreach_set(px)
    img.pack()
    return img


def azar(n):
    x = math.sin(n * 127.1 + 311.7) * 43758.5453
    return x - math.floor(x)


# ---------------- Luces ----------------
def luces(tipo, esc):
    sc = bpy.context.scene
    w = bpy.data.worlds.new('mundo')
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes.get('Background')
    cielo = {'dia': '#dfe9f3', 'tarde': '#f3d6b8', 'noche': '#1c2340'}.get(tipo, '#dfe9f3')
    bg.inputs[0].default_value = (*hex_rgb(esc.get('fondo', cielo)), 1)
    toon_cycles = MOTOR == 'cycles' and LOOK != 'suave'
    toon_eevee = MOTOR == 'eevee' and LOOK != 'suave'
    bg.inputs[1].default_value = (0.25 if toon_cycles else 0.32 if toon_eevee else 0.9) if tipo != 'noche' else 0.15
    sol_color = {'dia': '#ffeccf', 'tarde': '#ffb878', 'noche': '#9fb4ff'}.get(tipo, '#ffffff')
    ang = {'dia': (40, 0, 28), 'tarde': (70, 0, -40), 'noche': (60, 0, 20)}.get(tipo, (52, 0, 28))
    bpy.ops.object.light_add(type='SUN', rotation=tuple(math.radians(a) for a in ang))
    sol = bpy.context.object
    sol.data.energy = {'dia': 3.2, 'tarde': 2.6, 'noche': 0.6}.get(tipo, 3) * (0.42 if toon_cycles else 1)
    sol.data.color = hex_rgb(sol_color)
    sol.data.angle = math.radians(6)
    # relleno suave desde el otro lado
    bpy.ops.object.light_add(type='SUN', rotation=(math.radians(60), 0, math.radians(200)))
    r = bpy.context.object
    r.data.energy = (0.6 if tipo != 'noche' else 0.2) * (0.3 if toon_cycles else 1)
    r.data.color = hex_rgb('#cfe0ff')
    r.data.use_shadow = False
    # luz de contorno cálida desde atrás (como en las películas: despega a los personajes del fondo)
    if tipo != 'noche':
        bpy.ops.object.light_add(type='SUN', rotation=(math.radians(-60), 0, math.radians(-20)))
        c = bpy.context.object
        c.data.energy = 1.4 * (0.35 if toon_cycles else 1)
        c.data.color = hex_rgb('#ffd9a0')
        c.data.use_shadow = False
    for lp in esc.get('lamparas', []):
        bpy.ops.object.light_add(type='POINT', location=lp['en'])
        l = bpy.context.object
        l.data.energy = lp.get('energia', 60) * (2.5 if tipo == 'noche' else 1) * (0.35 if toon_cycles else 1)
        l.data.color = hex_rgb(lp.get('color', '#ffe2a8'))
        l.data.shadow_soft_size = 0.3


# ---------------- Físicas ----------------
def mundo_fisico(sc, total):
    if not sc.rigidbody_world:
        bpy.ops.rigidbody.world_add()
    rw = sc.rigidbody_world
    rw.point_cache.frame_start = 1
    rw.point_cache.frame_end = total
    rw.substeps_per_frame = 40  # muchos pasos: así lo delgado (una mesa, una pizza) no se atraviesa
    rw.solver_iterations = 30
    # un piso grueso e invisible debajo de todo: nada se cae al vacío
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, -0.5))
    suelo = bpy.context.object
    suelo.name = 'suelo_fisico'
    suelo.scale = (60, 60, 1)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    suelo.hide_render = True
    suelo['es_choque'] = True
    bpy.ops.rigidbody.object_add(type='PASSIVE')
    suelo.rigid_body.collision_shape = 'BOX'
    # todo lo sólido del escenario (piso, paredes, muebles) es pasivo: las cosas chocan con eso.
    # Las físicas no respetan bien a los objetos con "papá" (muebles importados): para esos se hace
    # una copia invisible con su forma exacta, ya en su lugar.
    bpy.context.view_layer.update()
    for o in list(bpy.context.scene.objects):
        if o.type != 'MESH' or not (o.get('solido') or o.get('piso')) or o.rigid_body or o.get('es_choque'):
            continue
        mn, mx = caja_limite([o])
        if mx.z - mn.z < 0.005 and mx.z < 0.01:
            continue  # pisos planos a ras de suelo: ya los cubre el suelo físico
        objetivo = o
        if o.parent is not None:
            me = o.data.copy()
            me.transform(o.matrix_world)
            objetivo = bpy.data.objects.new(o.name + '_choque', me)
            bpy.context.scene.collection.objects.link(objetivo)
            objetivo.hide_render = True
            objetivo.display_type = 'WIRE'
            objetivo['es_choque'] = True
        bpy.context.view_layer.objects.active = objetivo
        bpy.ops.rigidbody.object_add(type='PASSIVE')
        objetivo.rigid_body.collision_shape = 'MESH' if (o.parent is not None or o.get('forma_malla')) else 'BOX'
        objetivo.rigid_body.friction = 0.8
        objetivo.rigid_body.collision_margin = 0.002


def _mallas(raiz):
    return [o for o in raiz.children_recursive if o.type == 'MESH']


def poner_objeto(o, i, esc):
    """Un objeto del guion: {modelo, en:[x,z], y?, mira?, alto?, escala?, cae?, aparece?, solido?, color?}."""
    nombre = o['modelo']
    raiz, nuevos = importar(nombre)
    colocar(raiz, nuevos, nombre, o.get('alto'), o.get('escala'))
    convertir_materiales(raiz, o.get('color'))
    x, z = o.get('en', [0, 0])
    y = o.get('y', 0.0)
    raiz.location = B(x, z, y)
    raiz.rotation_euler = (0, 0, math.radians(o.get('mira', 0)))
    aparece = float(o.get('aparece', 0))
    f0 = max(1, int(round(aparece * 30)))
    bpy.context.view_layer.update()
    if o.get('cae'):
        # cae desde arriba y rebota con físicas de verdad: se une en una sola malla con cuerpo rígido
        mallas = _mallas(raiz)
        bpy.ops.object.select_all(action='DESELECT')
        for m in mallas:
            m.select_set(True)
        bpy.context.view_layer.objects.active = mallas[0]
        if len(mallas) > 1:
            bpy.ops.object.join()
        cuerpo = bpy.context.object
        mw = cuerpo.matrix_world.copy()
        cuerpo.parent = None
        cuerpo.matrix_world = mw
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        altura = float(o.get('desde', 1.6))
        cuerpo.location.z += altura
        bpy.ops.rigidbody.object_add(type='ACTIVE')
        rb = cuerpo.rigid_body
        rb.collision_shape = 'CONVEX_HULL'
        rb.mass = float(o.get('masa', 1))
        plano = (cuerpo.dimensions.z < 0.3 * max(cuerpo.dimensions.x, cuerpo.dimensions.y))
        rb.restitution = float(o.get('rebote', 0.08 if plano else 0.35))  # lo plano (pizza, plato) casi no rebota
        rb.friction = 0.7
        rb.angular_damping = 0.85 if plano else 0.4
        rb.collision_margin = 0.004
        # quieto (cinemático) hasta que le toca aparecer; luego lo suelta la gravedad
        rb.kinematic = True
        rb.keyframe_insert('kinematic', frame=f0)
        rb.kinematic = False
        rb.keyframe_insert('kinematic', frame=f0 + 1)
        aparecer(cuerpo, f0, pop=False)
        cuerpo.rotation_euler.z += math.radians(o.get('giro', 17 * (i + 1)))
        return cuerpo
    if o.get('solido', True):
        for m in _mallas(raiz):
            m['solido'] = True
    if o.get('piso'):
        for m in _mallas(raiz):
            m['piso'] = True
    if aparece > 0:
        aparecer(raiz, f0)
    return raiz


def aparecer(obj, f0, pop=True):
    """Oculto antes de f0; al aparecer crece con un rebote (pop)."""
    objs = [obj] + list(obj.children_recursive)
    for o in objs:
        o.hide_render = True
        o.keyframe_insert('hide_render', frame=max(1, f0 - 1))
        o.hide_render = False
        o.keyframe_insert('hide_render', frame=f0)
    if pop:
        s = obj.scale.copy()
        for df, k in ((0, 0.01), (4, 1.15), (7, 0.95), (10, 1.0)):
            obj.scale = s * k
            obj.keyframe_insert('scale', frame=f0 + df)
        obj.scale = s


# ---------------- Piso y paso ----------------
def bvh_pisos():
    """Árbol para saber a qué altura está el piso en cada punto (piso, tapetes, cajas...)."""
    deps = bpy.context.evaluated_depsgraph_get()
    verts, polys = [], []
    for o in bpy.context.scene.objects:
        if o.type == 'MESH' and o.get('piso'):
            ev = o.evaluated_get(deps)
            me = ev.to_mesh()
            base = len(verts)
            verts.extend(o.matrix_world @ v.co for v in me.vertices)
            polys.extend([base + i for i in p.vertices] for p in me.polygons)
            ev.to_mesh_clear()
    return BVHTree.FromPolygons(verts, polys) if polys else None


def altura_piso(bvh, x, y, desde=3.0):
    if not bvh:
        return 0.0
    hit = bvh.ray_cast(Vector((x, y, desde)), Vector((0, 0, -1)))
    return hit[0].z if hit[0] is not None else 0.0


class MapaPaso:
    """Rejilla de por dónde se puede caminar. Las paredes y los muebles sólidos bloquean."""

    def __init__(self, esc, margen=0.06, celda=0.05):
        self.celda = celda
        lim = esc.get('limites', (-6, 6, -6, 6))  # x0, x1, y0, y1 en Blender
        self.x0, self.x1, self.y0, self.y1 = lim
        self.nx = int((self.x1 - self.x0) / celda) + 1
        self.ny = int((self.y1 - self.y0) / celda) + 1
        self.bloq = bytearray(self.nx * self.ny)
        self.cajas = []
        bpy.context.view_layer.update()
        for o in bpy.context.scene.objects:
            if o.type == 'MESH' and o.get('solido') and not o.get('piso'):
                mn, mx = caja_limite([o])
                if mx.z < 0.03 or mn.z > 1.2:  # muy bajito (tapete) o muy alto (repisa): no estorba al caminar
                    continue
                self.cajas.append((mn, mx))
        self.salto = 0.0  # lo más alto que puede brincar quien camina (se pone por personaje)
        self.margen = margen
        self.circulos = []  # otros personajes quietos (x, y, radio)
        self._pintar(margen)

    def con_otros(self, circulos, margen, salto=0.0, alto=None):
        self.circulos = circulos
        self.margen = margen
        self.salto = salto
        # lo que está más arriba que la cabeza de quien camina no estorba: pasa por DEBAJO (el palo de la caja, una mesa)
        self.alto = alto
        self._pintar(margen)
        return self

    def bajos(self):
        """Obstáculos que este personaje puede brincar: [(mn, mx)]."""
        return [(mn, mx) for mn, mx in self.cajas if mx.z <= self.salto and not (getattr(self, 'alto', None) and mn.z >= self.alto * 0.95)]

    def _pintar(self, margen):
        self.bloq = bytearray(self.nx * self.ny)
        for cx, cy, r in self.circulos:
            rr = r + margen
            for j in range(max(0, self._j(cy - rr)), min(self.ny, self._j(cy + rr) + 1)):
                for i in range(max(0, self._i(cx - rr)), min(self.nx, self._i(cx + rr) + 1)):
                    x, y = self.x0 + i * self.celda, self.y0 + j * self.celda
                    if (x - cx) ** 2 + (y - cy) ** 2 <= rr * rr:
                        self.bloq[j * self.nx + i] = 1
        for mn, mx in self.cajas:
            if mx.z <= self.salto:
                continue  # se brinca
            if getattr(self, 'alto', None) and mn.z >= self.alto * 0.95:
                continue  # pasa por debajo
            i0, i1 = self._i(mn.x - margen), self._i(mx.x + margen)
            j0, j1 = self._j(mn.y - margen), self._j(mx.y + margen)
            for j in range(max(0, j0), min(self.ny, j1 + 1)):
                for i in range(max(0, i0), min(self.nx, i1 + 1)):
                    self.bloq[j * self.nx + i] = 1

    def con_margen(self, margen):
        if abs(margen - self.margen) > 1e-3:
            self.margen = margen
            self._pintar(margen)
        return self

    def _i(self, x):
        return int(round((x - self.x0) / self.celda))

    def _j(self, y):
        return int(round((y - self.y0) / self.celda))

    def libre(self, x, y):
        i, j = self._i(x), self._j(y)
        return 0 <= i < self.nx and 0 <= j < self.ny and not self.bloq[j * self.nx + i]

    def cercano_libre(self, x, y):
        if self.libre(x, y):
            return x, y
        for r in range(1, 60):
            for k in range(16):
                a = k / 16 * math.tau
                px, py = x + math.cos(a) * r * self.celda, y + math.sin(a) * r * self.celda
                if self.libre(px, py):
                    return px, py
        return x, y

    def camino(self, a, b):
        """A*: el camino más corto de a a b sin atravesar nada. Regresa puntos (x, y) ya suavizados."""
        a = self.cercano_libre(*a)
        b = self.cercano_libre(*b)
        s, g = (self._i(a[0]), self._j(a[1])), (self._i(b[0]), self._j(b[1]))
        abiertos = [(0, s)]
        de = {s: None}
        costo = {s: 0}
        vecinos = [(1, 0, 1), (-1, 0, 1), (0, 1, 1), (0, -1, 1), (1, 1, 1.414), (1, -1, 1.414), (-1, 1, 1.414), (-1, -1, 1.414)]
        while abiertos:
            _, c = heapq.heappop(abiertos)
            if c == g:
                break
            for dx, dy, w in vecinos:
                n = (c[0] + dx, c[1] + dy)
                if not (0 <= n[0] < self.nx and 0 <= n[1] < self.ny) or self.bloq[n[1] * self.nx + n[0]]:
                    continue
                nc = costo[c] + w
                if n not in costo or nc < costo[n]:
                    costo[n] = nc
                    de[n] = c
                    heapq.heappush(abiertos, (nc + math.hypot(g[0] - n[0], g[1] - n[1]), n))
        if g not in de:
            # no hay camino: llega lo más cerca posible por donde sí se puede (nunca atraviesa)
            mejor = min(de, key=lambda n: math.hypot(g[0] - n[0], g[1] - n[1]))
            if mejor == s:
                return [a]
            g = mejor
        pts = []
        c = g
        while c is not None:
            pts.append((self.x0 + c[0] * self.celda, self.y0 + c[1] * self.celda))
            c = de[c]
        pts.reverse()
        return self._suavizar(pts)

    def _directo(self, p, q):
        d = math.hypot(q[0] - p[0], q[1] - p[1])
        n = max(2, int(d / (self.celda * 0.5)))
        return all(self.libre(p[0] + (q[0] - p[0]) * t / n, p[1] + (q[1] - p[1]) * t / n) for t in range(n + 1))

    def _suavizar(self, pts):
        if len(pts) <= 2:
            return pts
        out = [pts[0]]
        i = 0
        while i < len(pts) - 1:
            j = len(pts) - 1
            while j > i + 1 and not self._directo(pts[i], pts[j]):
                j -= 1
            out.append(pts[j])
            i = j
        return out
