# Escenarios del cine 3D. Cada uno arma su cuarto o exterior y regresa dónde está la acción.
# Medidas en metros reales. En Blender: x = izquierda/derecha, y = fondo (la cámara está en -y), z = arriba.
# El frente siempre queda abierto (como un set de cine) para que la cámara pueda entrar.
import bpy
import math
from mathutils import Vector
import utiles as U


# ---------------- texturas hechas con código ----------------
def _pintar_motas(fondo, mota, n, rmin, rmax, semilla=1):
    fr = U.hex_srgb(fondo)
    mr = U.hex_srgb(mota)

    def pintar(px, w, h):
        for k in range(w * h):
            px[k * 4:k * 4 + 4] = [fr[0], fr[1], fr[2], 1]
        for m in range(n):
            cx, cy = U.azar(m * 3 + semilla) * w, U.azar(m * 3 + 1 + semilla) * h
            r = rmin + U.azar(m * 3 + 2 + semilla) * (rmax - rmin)
            a = 0.25 + U.azar(m + 99 + semilla) * 0.4
            for y in range(int(cy - r - 1), int(cy + r + 2)):
                for x in range(int(cx - r - 1), int(cx + r + 2)):
                    if (x - cx) ** 2 + (y - cy) ** 2 <= r * r:
                        i = ((y % h) * w + (x % w)) * 4
                        for c in range(3):
                            px[i + c] = px[i + c] * (1 - a) + mr[c] * a
    return pintar


def _pintar_tablas(claro, oscuro, n=4, vertical=False):
    cl, os_ = U.hex_srgb(claro), U.hex_srgb(oscuro)

    def pintar(px, w, h):
        alto = h // n
        for y in range(h):
            for x in range(w):
                u, v = (y, x) if vertical else (x, y)
                tabla = v // alto
                borde = v % alto < 2
                veta = 0.06 * math.sin(u * 0.05 + tabla * 2.1 + math.sin(u * 0.013 + tabla) * 3)
                tono = U.azar(tabla * 7.1) * 0.08
                i = (y * w + x) * 4
                for c in range(3):
                    base = cl[c] * (1 - tono) + veta * 0.25
                    px[i + c] = os_[c] if borde else max(0, base)
                px[i + 3] = 1
    return pintar


def _pintar_huellas(fondo, huella, n=14):
    fr, hr = U.hex_srgb(fondo), U.hex_srgb(huella)

    def pintar(px, w, h):
        for k in range(w * h):
            px[k * 4:k * 4 + 4] = [fr[0], fr[1], fr[2], 1]

        def elipse(cx, cy, rx, ry, ang):
            ca, sa = math.cos(ang), math.sin(ang)
            r = int(max(rx, ry)) + 1
            for y in range(int(cy) - r, int(cy) + r + 1):
                for x in range(int(cx) - r, int(cx) + r + 1):
                    dx, dy = x - cx, y - cy
                    u, v = dx * ca + dy * sa, -dx * sa + dy * ca
                    if (u / rx) ** 2 + (v / ry) ** 2 <= 1:
                        i = ((y % h) * w + (x % w)) * 4
                        px[i:i + 3] = list(hr)
        for m in range(n):
            cx, cy, a = U.azar(m * 5) * w, U.azar(m * 5 + 1) * h, U.azar(m * 5 + 2) * math.pi * 2
            s = w / 256
            ca, sa = math.cos(a), math.sin(a)
            elipse(cx, cy, 11 * s, 9 * s, a)
            for dx, dy in ((-12, -10), (-4, -16), (5, -16), (13, -10)):
                elipse(cx + (dx * ca - dy * sa) * s, cy + (dx * sa + dy * ca) * s, 4.2 * s, 5.4 * s, a)
    return pintar


_tex = {}


def textura(nombre, w, h, pintar):
    if nombre not in _tex:
        _tex[nombre] = U.imagen(nombre, w, h, pintar)
    return _tex[nombre]


def mat_piso_motas(fondo='#eceef0', mota='#a3acbb'):
    return U.material_textura('piso_motas', textura('motas_' + fondo, 256, 256, _pintar_motas(fondo, mota, 150, 0.5, 1.6)), (5, 5))


def mat_madera(claro='#e2bd8a', oscuro='#9c6e43', esc=(1, 1), vertical=False):
    return U.material_textura('madera_' + claro, textura('tablas_' + claro + str(vertical), 128, 128, _pintar_tablas(claro, oscuro, 4, vertical)), esc)


# ---------------- piezas comunes ----------------
def mueble(nombre, x, y, mira=0, solido=True, piso=False, z=0.0, alto=None, escala=None, color=None):
    raiz, nuevos = U.importar(nombre)
    U.colocar(raiz, nuevos, nombre, alto, escala)
    U.convertir_materiales(raiz, color)
    raiz.location = (x, y, z)
    raiz.rotation_euler = (0, 0, math.radians(mira))
    for o in nuevos:
        if o.type == 'MESH':
            o['solido'] = solido
            o['piso'] = piso
    return raiz


def cuarto(ancho, fondo_y, alto, color_pared, mat_piso, pared_izq=True, pared_der=True, frente=-6.0, zoclo='#ffffff'):
    """Piso + pared del fondo + paredes de lado (sin techo ni pared del frente)."""
    U.plano('piso', (0, (fondo_y + frente) / 2, 0), (ancho + 0.4, fondo_y - frente), mat_piso)
    g = 0.12
    U.caja('pared_fondo', (0, fondo_y + g / 2, alto / 2), (ancho + 2 * g, g, alto), color_pared)
    U.caja('zoclo_fondo', (0, fondo_y - 0.01, 0.05), (ancho, 0.02, 0.1), zoclo, solido=False)
    if pared_izq:
        U.caja('pared_izq', (-ancho / 2 - g / 2, (fondo_y + frente * 0.5) / 2, alto / 2), (g, fondo_y - frente * 0.5, alto), color_pared)
    if pared_der:
        U.caja('pared_der', (ancho / 2 + g / 2, (fondo_y + frente * 0.5) / 2, alto / 2), (g, fondo_y - frente * 0.5, alto), color_pared)


def ventana(x, z, y_pared, w=1.1, h=0.9, cielo='#bfe3ff', marco='#ffffff', lado=False):
    if lado:
        U.caja('vidrio', (y_pared - 0.005, x, z), (0.01, w, h), cielo, solido=False, linea=False)
        for dz in (-h / 2, 0, h / 2):
            U.caja('marco', (y_pared - 0.02, x, z + dz), (0.04, w + 0.06, 0.05), marco, solido=False)
        U.caja('marco_v', (y_pared - 0.02, x, z), (0.04, 0.05, h), marco, solido=False)
        return
    U.caja('vidrio', (x, y_pared - 0.005, z), (w, 0.01, h), cielo, solido=False, linea=False)
    for dz in (-h / 2, 0, h / 2):
        U.caja('marco', (x, y_pared - 0.02, z + dz), (w + 0.06, 0.04, 0.05), marco, solido=False)
    for dx in (-w / 2, 0, w / 2):
        U.caja('marco', (x + dx, y_pared - 0.02, z), (0.05, 0.04, h), marco, solido=False)
    U.caja('repisa_ventana', (x, y_pared - 0.07, z - h / 2 - 0.03), (w + 0.16, 0.14, 0.04), marco, solido=False)


def lavadora(x, y):
    U.caja('lavadora', (x, y, 0.425), (0.6, 0.6, 0.85), '#f4f5f7', bisel=0.02)
    U.caja('tablero', (x, y - 0.302, 0.78), (0.6, 0.01, 0.1), '#dde1e6', solido=False)
    U.cilindro('perilla', (x + 0.2, y - 0.31, 0.78), 0.03, 0.02, '#9aa3ad', lados=16, solido=False).rotation_euler = (math.radians(90), 0, 0)
    a = U.cilindro('aro', (x, y - 0.305, 0.4), 0.21, 0.02, '#c9cfd6', lados=40, solido=False)
    a.rotation_euler = (math.radians(90), 0, 0)
    v = U.cilindro('vidrio_lav', (x, y - 0.315, 0.4), 0.15, 0.02, '#7fa9c9', lados=40, solido=False)
    v.rotation_euler = (math.radians(90), 0, 0)


def caja_perritos(cx, cy, ancho=1.6, fondo=1.2, alto=0.34, g=0.04):
    madera = mat_madera('#e6c494', '#b08050', (1, 1))
    U.caja('caja_piso', (cx, cy, 0.01), (ancho, fondo, 0.02), mat=madera, solido=False, piso=True)
    tapete = U.material_textura('tapete', textura('huellas', 256, 256, _pintar_huellas('#9cc4ec', '#ffffff')), (2.2, 1.6))
    U.plano('tapete', (cx, cy, 0.022), (ancho - 2 * g - 0.02, fondo - 2 * g - 0.02), tapete)
    U.caja('caja_fondo', (cx, cy + fondo / 2 - g / 2, alto / 2), (ancho, g, alto), mat=madera)
    U.caja('caja_izq', (cx - ancho / 2 + g / 2, cy, alto / 2), (g, fondo, alto), mat=madera)
    U.caja('caja_der', (cx + ancho / 2 - g / 2, cy, alto / 2), (g, fondo, alto), mat=madera)
    hueco = 0.42
    lado = (ancho - hueco) / 2
    U.caja('caja_frente_i', (cx - hueco / 2 - lado / 2, cy - fondo / 2 + g / 2, alto / 2), (lado, g, alto), mat=madera)
    U.caja('caja_frente_d', (cx + hueco / 2 + lado / 2, cy - fondo / 2 + g / 2, alto / 2), (lado, g, alto), mat=madera)
    U.caja('caja_frente_bajo', (cx, cy - fondo / 2 + g / 2, 0.06), (hueco, g, 0.12), mat=madera)
    # riel anti-aplastamiento por dentro
    # a 20 cm: el cachorro (16 cm) cabe DEBAJO y la mamá no; es sólido para que el mapa de paso lo tome en cuenta
    for nombre, c, t in (('riel_f', (cx, cy + fondo / 2 - g - 0.06, 0.2), (ancho - 2 * g - 0.12, 0.045, 0.045)),
                         ('riel_i', (cx - ancho / 2 + g + 0.06, cy, 0.2), (0.045, fondo - 2 * g - 0.12, 0.045)),
                         ('riel_d', (cx + ancho / 2 - g - 0.06, cy, 0.2), (0.045, fondo - 2 * g - 0.12, 0.045))):
        U.caja(nombre, c, t, '#e4572e', solido=True, bisel=0.008)  # rojo: que el palo se distinga de la madera de la caja


def tazon(x, y, contenido='#8a5a35'):
    U.cilindro('tazon', (x, y, 0.045), 0.11, 0.09, '#f2f2f2', radio2=0.085, lados=32)
    U.cilindro('contenido', (x, y, 0.085), 0.095, 0.01, contenido, lados=32, solido=False, linea=False)


# ---------------- escenarios ----------------
def estudio(spec):
    """Fondo infinito de un color (como estudio de fotos). Para objetos, productos y explicaciones."""
    color = spec.get('fondoColor', '#f1e9dc')
    bpy.ops.mesh.primitive_plane_add(size=1)
    o = bpy.context.object
    o.name = 'ciclorama'
    import bmesh
    bm = bmesh.new()
    pasos = 12
    filas = []
    for k in range(pasos + 1):
        a = k / pasos * math.pi / 2
        filas.append((4 + math.sin(a) * 1.5 - 1.5, 1.5 - math.cos(a) * 1.5))
    puntos = [(-12.0, 0.0)] + [(y, z) for y, z in filas] + [(filas[-1][0], 10.0)]
    vs = [[bm.verts.new((x, y, z)) for (y, z) in puntos] for x in (-12, 12)]
    for k in range(len(puntos) - 1):
        bm.faces.new((vs[0][k], vs[1][k], vs[1][k + 1], vs[0][k + 1]))
    bm.to_mesh(o.data)
    bm.free()
    bpy.ops.object.shade_smooth()
    o.data.materials.clear()
    o.data.materials.append(U.material(color))
    o['piso'] = True
    o['solido'] = False
    o['forma_malla'] = True
    return {'lugares': {'centro': [0, 0], 'izquierda': [-0.8, 0], 'derecha': [0.8, 0], 'fondo': [0, -0.8], 'frente': [0, 0.8]},
            'foco': (0, 0, 0.3), 'tam': 1.2, 'limites': (-5, 5, -5, 3.5), 'camara_lim': (-6, 6, -9, 3.3, 8), 'fondo': color}


def lavanderia(spec):
    # cálido y acogedor (pared durazno, piso de loseta crema): los colores fríos se veían lavados
    cuarto(5.2, 2.2, 2.5, '#f2d6b8', mat_piso_motas('#efe2cf', '#c9ae8e'), zoclo='#b8613c')
    lavadora(-1.95, 1.85)
    lavadora(-1.3, 1.85)
    U.caja('repisa', (-1.6, 2.05, 1.45), (1.5, 0.26, 0.03), '#f4f5f7')
    colores = ['#4f8fe0', '#f2a33a', '#5ac18e', '#e85d75', '#a77be0']
    for k, c in enumerate(colores):
        h = 0.16 + U.azar(k) * 0.08
        U.cilindro(f'bote{k}', (-2.15 + k * 0.26, 2.05, 1.465 + h / 2), 0.055, h, c, lados=16, solido=False)
    ventana(1.4, 1.55, 2.2)
    # lámpara de calor colgada
    U.cilindro('cable', (0.75, 0.75, 2.0), 0.006, 1.0, '#333333', lados=6, solido=False, linea=False)
    U.cilindro('pantalla', (0.75, 0.75, 1.42), 0.04, 0.2, '#7cc47a', radio2=0.24, lados=32, solido=False, abierto=True).rotation_euler = (math.radians(180), 0, 0)
    U.esfera('foco_lampara', (0.75, 0.75, 1.35), 0.06, mat=U.material('#fff3c4', brillo=2.5), linea=False)
    caja_perritos(0, 0.2)
    U.caja('tapete_rojo', (1.55, -0.95, 0.006), (0.8, 0.42, 0.012), '#d8333b', solido=False, piso=True).rotation_euler = (0, 0, math.radians(15))
    tazon(1.35, -1.0)
    tazon(1.75, -0.88, '#9fd2f5')
    return {'lugares': {'caja': [0, -0.2], 'dentro': [0, -0.2], 'centro_caja': [0, -0.2], 'entrada': [0, 0.5], 'afuera': [0, 1.0],
                        'tazones': [1.5, 1.15], 'comida': [1.35, 1.0], 'agua': [1.75, 0.88], 'lavadora': [-1.6, -1.4], 'ventana': [1.4, -1.9],
                        'esquina_izq': [-0.6, -0.55], 'esquina_der': [0.6, -0.55], 'fondo_caja': [0, -0.6], 'riel': [0, -0.67], 'riel_izq': [-0.68, -0.2], 'debajo_riel': [0, -0.7]},
            'foco': (0, 0.2, 0.1), 'tam': 0.85, 'limites': (-2.5, 2.5, -3.5, 2.12), 'camara_lim': (-2.45, 2.45, -7, 2.0, 7),
            'lamparas': [{'en': (0.75, 0.75, 1.3), 'energia': 25, 'color': '#ffd27a'}]}


def sala(spec):
    cuarto(5.0, 2.0, 2.6, '#efe3cf', mat_madera('#c99a66', '#8a5f38', (5, 5)), pared_der=False)
    ventana(-1.4, 1.5, 2.0, 1.2, 1.0)
    mueble('muebles/couch_pillows', 0.1, 1.45, 0)
    mueble('muebles/rug_rectangle_stripes_A', 0.1, 0.35, 0, solido=False, piso=True)
    mueble('muebles/table_low', 0.1, 0.35, 0)
    mueble('muebles/armchair_pillows', -1.75, 0.35, 70)
    mueble('muebles/lamp_standing', 1.45, 1.6, 0)
    mueble('muebles/shelf_B_large_decorated', 2.15, 0.6, -90)
    mueble('muebles/cactus_medium_A', -2.15, 1.65, 0)
    mueble('muebles/pictureframe_large_A', 0.1, 1.97, 0, solido=False, z=1.35)
    return {'lugares': {'sillon': [0.1, -1.0], 'mesa': [0.1, -0.35], 'tapete': [0.1, 0.2], 'centro': [0.1, 0.2], 'sillon_chico': [-1.75, -0.35],
                        'lampara': [1.45, -1.6], 'librero': [2.0, -0.6], 'ventana': [-1.4, -1.9], 'puerta': [1.8, 1.6], 'frente': [0, 1.4]},
            'foco': (0.1, 0.6, 0.35), 'tam': 1.5, 'limites': (-2.45, 2.6, -3.5, 1.95), 'camara_lim': (-2.4, 4, -8, 1.9, 6),
            'lamparas': [{'en': (1.45, 1.55, 1.5), 'energia': 30}]}


def cocina(spec):
    cuarto(5.0, 2.0, 2.6, '#e8efe6', mat_piso_motas('#e9e4da', '#a89f8e'), pared_der=False)
    x = -2.0
    for n in ('cocina/kitchencounter_straight_A_backsplash', 'cocina/kitchencounter_sink_backsplash', 'cocina/kitchencounter_straight_A_decorated',
              'cocina/stove_single_countertop', 'cocina/kitchencounter_straight_B_backsplash'):
        mueble(n, x, 1.62, 0)
        x += 0.7
    mueble('cocina/fridge_A_decorated', 1.75, 1.55, 0)
    mueble('cocina/kitchentable_A', 0, 0.1, 0)
    mueble('cocina/chair_A', -0.55, 0.1, 90)
    mueble('cocina/chair_A', 0.55, 0.1, -90)
    ventana(-0.6, 1.75, 2.0, 1.0, 0.7)
    return {'lugares': {'mesa': [0, -0.1], 'barra': [-0.6, -1.25], 'fregadero': [-1.3, -1.25], 'estufa': [0.1, -1.25], 'refri': [1.75, -1.2],
                        'centro': [0, 0.5], 'frente': [0, 1.4], 'silla_izq': [-0.55, -0.1], 'silla_der': [0.55, -0.1]},
            'foco': (0, 0.4, 0.5), 'tam': 1.5, 'limites': (-2.45, 2.6, -3.5, 1.95), 'camara_lim': (-2.4, 4, -8, 1.9, 6)}


def recamara(spec):
    cuarto(4.6, 2.0, 2.6, '#dfe6f3', mat_madera('#d8b48a', '#9c7650', (5, 5)), pared_der=False)
    mueble('muebles/bed_double_A', 0, 1.0, 0)
    mueble('muebles/table_small', -1.15, 1.7, 0)
    mueble('muebles/lamp_table', -1.15, 1.7, 0, solido=False, z=0.45)
    mueble('muebles/rug_oval_A', 0, -0.4, 0, solido=False, piso=True)
    mueble('muebles/shelf_A_big', 1.9, 1.2, -90)
    ventana(1.3, 1.6, 2.0, 0.9, 0.9)
    return {'lugares': {'cama': [0, -1.0], 'pie_cama': [0, 0.05], 'buro': [-1.15, -1.7], 'tapete': [0, 0.4], 'librero': [1.75, -1.2], 'centro': [0, 0.4], 'frente': [0, 1.4]},
            'foco': (0, 0.6, 0.4), 'tam': 1.5, 'limites': (-2.25, 2.6, -3.5, 1.95), 'camara_lim': (-2.2, 4, -8, 1.9, 6),
            'lamparas': [{'en': (-1.15, 1.7, 0.85), 'energia': 15}]}


def parque(spec):
    pasto = U.material_textura('pasto', textura('pasto', 256, 256, _pintar_motas('#8cc46a', '#5f9a48', 300, 0.8, 2.5, 7)), (10, 10))
    U.plano('pasto', (0, 0, 0), (30, 30), pasto)
    camino = U.material_textura('camino', textura('camino', 128, 128, _pintar_motas('#e3d3b0', '#b8a47c', 140, 0.6, 1.8, 3)), (2, 12))
    U.plano('camino', (0.0, 0, 0.004), (1.4, 30), camino)
    for k, (x, y) in enumerate(((-2.6, 2.5), (2.8, 3.2), (-3.5, -0.5), (3.2, 0.2), (-1.8, 5.5), (1.5, 6.5), (4.5, 4.5))):
        mueble('tree_oak' if k % 2 == 0 else 'tree_fat', x, y, k * 40, alto=3.2 + U.azar(k) * 1.2)
    for k, (x, y) in enumerate(((-1.2, 1.0), (1.3, 2.2), (-2.0, -1.8))):
        mueble('bush', x, y, k * 70, alto=0.6)
    return {'lugares': {'camino': [0, 0], 'centro': [0, 0], 'arbol': [-2.6, -2.5], 'arbusto': [-1.2, -1.0], 'lejos': [0, -5], 'frente': [0, 2]},
            'foco': (0, 0.3, 0.4), 'tam': 1.8, 'limites': (-6, 6, -6, 8), 'camara_lim': (-12, 12, -14, 12, 12), 'fondo': '#bfe3ff'}


def _pintar_ajedrez(a, b, n=8):
    ca, cb = U.hex_srgb(a), U.hex_srgb(b)

    def pintar(px, w, h):
        lado = w // n
        for y in range(h):
            for x in range(w):
                c = ca if ((x // lado) + (y // lado)) % 2 == 0 else cb
                i = (y * w + x) * 4
                px[i:i + 4] = [c[0], c[1], c[2], 1]
    return pintar


def _fila(nombres, y, alto, x0, mira=0, hueco=0.05):
    """Pone modelos uno junto al otro (midiendo lo ancho de cada uno) desde x0 hacia la derecha."""
    x = x0
    for n in nombres:
        raiz = mueble(n, 0, 0, mira, alto=alto)
        bpy.context.view_layer.update()
        hijos = [o for o in bpy.data.objects if o.parent == raiz or (o.parent and o.parent.parent == raiz)]
        mn, mx = U.caja_limite(hijos)
        ancho = mx.x - mn.x
        raiz.location = (x + ancho / 2, y, 0)
        x += ancho + hueco
    return x


def calle(spec):
    """Calle de un pueblo/ciudad chica: banqueta, fachadas de tiendas al fondo, postes y coches. Para exteriores de día o de noche."""
    U.plano('asfalto', (0, -4.0, 0), (60, 8), U.material('#5b5f6b'))
    for k in range(-14, 15):
        U.caja('raya', (k * 2.0, -3.6, 0.003), (1.0, 0.12, 0.004), '#e8e2c8', solido=False, linea=False)
    U.caja('banqueta', (0, 0.6, 0.075), (60, 3.2, 0.15), '#d9d2c6', piso=True)
    U.caja('guarnicion', (0, -0.98, 0.08), (60, 0.06, 0.16), '#bdb4a6', solido=False)
    edificios = ['ciudad/building_A_withoutBase', 'ciudad/building_C_withoutBase', 'ciudad/building_B_withoutBase', 'ciudad/building_E_withoutBase',
                 'ciudad/building_D_withoutBase', 'ciudad/building_F_withoutBase', 'ciudad/building_H_withoutBase', 'ciudad/building_G_withoutBase']
    _fila(edificios, 3.6, 4.6, -13.0, 0, 0.0)
    for x in (-5.2, 1.6, 7.8):
        mueble('ciudad/streetlight', x, -0.6, 0, alto=3.6)
    mueble('ciudad/firehydrant', 4.4, -0.5, 0, alto=0.6)
    mueble('ciudad/car_sedan', -8.0, -2.6, 90, alto=1.3)
    mueble('ciudad/car_taxi', 9.5, -4.6, -90, alto=1.3)
    mueble('ciudad/bush', 5.6, 1.7, 0, alto=0.7)
    return {'lugares': {'centro': [0, 0], 'banqueta': [0, 0], 'frente': [0, 2]}, 'foco': (0, 0.5, 1.2), 'tam': 3.0,
            'limites': (-12, 12, -8, 3), 'camara_lim': (-14, 14, -16, 3, 10), 'fondo': '#9fd0f5',
            'lamparas': [{'en': (x, -0.6, 3.4), 'energia': 120, 'color': '#ffd59a'} for x in (-5.2, 1.6, 7.8)] if spec.get('luz') == 'noche' else []}


def fonda(spec):
    """Fonda / cafetería de barrio: barra con bancos, mesas redondas y piso de cuadros."""
    piso = U.material_textura('ajedrez', textura('ajedrez', 256, 256, _pintar_ajedrez('#e9e2d4', '#c0392b', 8)), (6, 6))
    cuarto(7.0, 2.2, 3.0, '#f2dfc0', piso, pared_der=True)
    U.caja('franja_pared', (0, 2.18, 1.05), (7.0, 0.03, 0.12), '#2a9d8f', solido=False)
    U.caja('azulejo', (0, 2.17, 0.5), (7.0, 0.02, 1.0), '#cfe8e2', solido=False)
    x = -2.8
    for n in ('cocina/kitchencounter_straight_A', 'cocina/kitchencounter_straight_B', 'cocina/kitchencounter_straight_A_decorated', 'cocina/kitchencounter_straight_B', 'cocina/kitchencounter_straight_A'):
        mueble(n, x, 1.75, 0)
        x += 0.7
    mueble('cocina/fridge_A_decorated', 1.4, 1.8, 0)
    for k in range(5):
        mueble('cocina/chair_stool', -2.8 + k * 0.7, 1.05, 0)
    for k, xx in enumerate((-2.7, 2.7)):
        mueble('cocina/table_round_A_small', xx, 0.5, 0)
        mueble('cocina/chair_A', xx - 0.55, 0.5, 90)
        mueble('cocina/chair_A', xx + 0.55, 0.5, -90)
    U.caja('techo', (0, 0, 3.02), (7.4, 12, 0.04), '#f7efe2', solido=False, linea=False)
    for xx in (-2.2, 0, 2.2):
        mueble('muebles/pictureframe_large_A' if xx else 'muebles/pictureframe_large_B', xx, 2.15, 0, solido=False, z=1.7)
    ventana(2.9, 1.6, 2.2, 1.3, 1.0)
    return {'lugares': {'barra': [-1.4, -1.0], 'centro': [0, 0.5], 'mesa': [-2.4, 0.3], 'frente': [0, 1.5]},
            'foco': (0, 0.8, 1.0), 'tam': 2.0, 'limites': (-3.4, 3.4, -4, 2.1), 'camara_lim': (-3.3, 4, -8, 2.0, 6),
            'lamparas': [{'en': (xx, 0.4, 2.6), 'energia': 45} for xx in (-2.0, 0.6, 2.8)]}


ESCENARIOS = {'estudio': estudio, 'lavanderia': lavanderia, 'sala': sala, 'cocina': cocina, 'recamara': recamara, 'parque': parque, 'calle': calle, 'fonda': fonda}


def armar(nombre, spec):
    f = ESCENARIOS.get(nombre, estudio)
    esc = f(spec)
    esc['nombre'] = nombre
    return esc
