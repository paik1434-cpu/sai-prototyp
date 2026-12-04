# 사이 3D 아이콘 세트 — 광택 클레이 스타일, 투명 배경
import bpy, bmesh, math
from mathutils import Vector

for c in [c for c in bpy.data.collections if c.name.startswith('ICON_')]:
    for o in list(c.objects): bpy.data.objects.remove(o)
    bpy.data.collections.remove(c)
if 'ICONS' in bpy.data.scenes:
    bpy.data.scenes.remove(bpy.data.scenes['ICONS'])
sc = bpy.data.scenes.new('ICONS')
bpy.context.window.scene = sc
sc.render.engine = 'BLENDER_EEVEE'
sc.render.resolution_x = sc.render.resolution_y = 512
sc.render.film_transparent = True
sc.view_settings.view_transform = 'AgX'
try:
    sc.view_settings.look = 'AgX - Medium High Contrast'
except Exception:
    pass
sc.eevee.taa_render_samples = 64
try:
    sc.eevee.use_raytracing = True
except Exception:
    pass
w = bpy.data.worlds.new('IconWorld'); sc.world = w; w.use_nodes = True
bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
bg.inputs['Color'].default_value = (0.55, 0.55, 0.65, 1); bg.inputs['Strength'].default_value = 0.6

def hexc(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)

MATS = {}
def M(hx, rough=0.32, emit=0.0):
    k = (hx, rough, emit)
    if k in MATS: return MATS[k]
    m = bpy.data.materials.new('IC_' + hx); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*hexc(hx), 1); b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = 0.6; b.inputs['Coat Roughness'].default_value = 0.12
    b.inputs['Subsurface Weight'].default_value = 0.15
    if emit:
        b.inputs['Emission Color'].default_value = (*hexc(hx), 1); b.inputs['Emission Strength'].default_value = emit
    MATS[k] = m; return m

ORANGE, PEACH, LAV, PINK, SAGE, BLUE, CREAM, INK, YEL = '#FF8A3D', '#F7B98F', '#B9A2F5', '#F49AD6', '#7FC4A8', '#7AA7F7', '#F4EEE6', '#2A2A35', '#FFD66B'
COLL = None
def new_icon(name):
    global COLL
    COLL = bpy.data.collections.new('ICON_' + name); sc.collection.children.link(COLL)
    root = bpy.data.objects.new('ROOT_' + name, None); COLL.objects.link(root)
    return root

def fin(o, m, bevel=0.0, sub=2, smooth=True):
    for c in list(o.users_collection): c.objects.unlink(o)
    COLL.objects.link(o)
    o.data.materials.clear(); o.data.materials.append(m)
    if bevel:
        bv = o.modifiers.new('bv', 'BEVEL'); bv.width = bevel; bv.segments = 4; bv.limit_method = 'ANGLE'
    if sub:
        s = o.modifiers.new('sub', 'SUBSURF'); s.levels = sub; s.render_levels = sub
    if smooth and o.type == 'MESH':
        for p in o.data.polygons: p.use_smooth = True
    return o

def sphere(loc, r, m, scale=(1, 1, 1), sub=1):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=48, ring_count=24)
    o = bpy.context.object; o.scale = scale; return fin(o, m, sub=sub)
def box(loc, size, m, bevel=0.08, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object; o.scale = size; bpy.ops.object.transform_apply(scale=True)
    return fin(o, m, bevel=bevel, sub=1)
def cyl(loc, r, d, m, rot=(0, 0, 0), bevel=0.04, verts=48):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d, location=loc, rotation=rot, vertices=verts)
    return fin(bpy.context.object, m, bevel=bevel, sub=1)
def cone(loc, r1, r2, d, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cone_add(radius1=r1, radius2=r2, depth=d, location=loc, rotation=rot, vertices=48)
    return fin(bpy.context.object, m, bevel=0.03, sub=1)
def torus(loc, R, r, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=loc, rotation=rot, major_segments=64, minor_segments=24)
    return fin(bpy.context.object, m, sub=1)
def text(s, loc, size, m, extrude=0.12, rot=(math.pi / 2, 0, 0)):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = s; cu.size = size; cu.extrude = extrude
    cu.bevel_depth = 0.04; cu.bevel_resolution = 4; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    o = bpy.data.objects.new('txt', cu); COLL.objects.link(o); o.location = loc; o.rotation_euler = rot
    cu.materials.append(m); return o
def star(loc, r, m, depth=0.14):
    me = bpy.data.meshes.new('star'); bm = bmesh.new()
    pts = []
    for i in range(10):
        a = math.pi / 2 + i * math.pi / 5; rr = r if i % 2 == 0 else r * 0.45
        pts.append(bm.verts.new((rr * math.cos(a), 0, rr * math.sin(a))))
    f = bm.faces.new(pts); bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in bm.verts:
        if abs(v.co.y) < 1e-6 and v not in pts: pass
    bm.verts.ensure_lookup_table()
    for v in bm.verts[10:]: v.co.y -= depth
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('star', me); bpy.context.scene.collection.objects.link(o); o.location = loc
    o.location.y += depth / 2
    o = fin(o, m, bevel=0.035, sub=1); return o
def bool_diff(a, b):
    md = a.modifiers.new('bd', 'BOOLEAN'); md.object = b; md.operation = 'DIFFERENCE'
    a.modifiers.move(len(a.modifiers) - 1, 0)
    b.hide_render = True; b.hide_viewport = True
def blob(name, balls, m, res=0.04, thresh=0.6):
    name = name + '_' + COLL.name[5:]
    mb = bpy.data.metaballs.new(name); mb.resolution = mb.render_resolution = res; mb.threshold = thresh
    for (loc, r, *rest) in balls:
        e = mb.elements.new(); e.co = loc; e.radius = abs(r); e.use_negative = r < 0
        if rest:
            e.type = 'ELLIPSOID'; e.size_x, e.size_y, e.size_z = rest[0]
    o = bpy.data.objects.new(name, mb); COLL.objects.link(o); mb.materials.append(m); return o
def arrow(base, direction, length, m, r=0.09):
    d = Vector(direction).normalized(); up = Vector((0, 0, 1))
    rot = up.rotation_difference(d).to_euler()
    shaft = length * 0.62
    cyl(Vector(base) + d * shaft / 2, r, shaft, m, rot=rot, bevel=0.03)
    cone(Vector(base) + d * (shaft + 0.17), r * 2.4, 0.0, 0.36, m, rot=rot)

ICONS = {}
def reg(name, fn):
    root = new_icon(name); fn(); ICONS[name] = (COLL, root)

# ── 언제
def evening():
    sphere((0, 0, 0.05), 0.62, M(ORANGE, emit=0.15))
    box((0, -0.15, -0.5), (1.9, 0.9, 0.55), M(LAV))
    for i, a in enumerate([-60, -30, 0, 30, 60]):
        rad = math.radians(a + 90); p = Vector((math.cos(rad) * 0.95, -0.1, math.sin(rad) * 0.95 + 0.05))
        box(p, (0.1, 0.1, 0.26), M(PEACH), bevel=0.045, rot=(0, -math.radians(a), 0))
def moon(scale=1.0, loc=(0, 0, 0)):
    k = scale; R, r, ox, oz = 0.75, 0.62, 0.38, 0.24
    def inside(px, pz, cx, cz, rad): return (px - cx) ** 2 + (pz - cz) ** 2 < rad ** 2
    pts = []
    for i in range(160):
        a = i / 160 * 2 * math.pi; px, pz = R * math.cos(a), R * math.sin(a)
        if not inside(px, pz, ox, oz, r): pts.append((px, pz))
    # 바깥 호의 끝에서 이어지도록 정렬: 각도 순서가 끊기는 지점 회전
    gaps = [j for j in range(len(pts)) if math.dist(pts[j], pts[j - 1]) > 0.1]
    if gaps: pts = pts[gaps[0]:] + pts[:gaps[0]]
    inner = []
    for i in range(160):
        a = i / 160 * 2 * math.pi; px, pz = ox + r * math.cos(a), oz + r * math.sin(a)
        if inside(px, pz, 0, 0, R): inner.append((px, pz))
    gi = [j for j in range(len(inner)) if math.dist(inner[j], inner[j - 1]) > 0.1]
    if gi: inner = inner[gi[0]:] + inner[:gi[0]]
    # 바깥 호 끝점과 가까운 쪽부터 안쪽 호를 이어요
    if math.dist(pts[-1], inner[0]) > math.dist(pts[-1], inner[-1]): inner.reverse()
    outline = pts + inner
    cu = bpy.data.curves.new('moon', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
    cu.extrude = 0.16 * k; cu.bevel_depth = 0.12 * k; cu.bevel_resolution = 6
    sp = cu.splines.new('POLY'); sp.points.add(len(outline) - 1); sp.use_cyclic_u = True
    for pt, (px, pz) in zip(sp.points, outline): pt.co = (px * k, pz * k, 0, 1)
    o = bpy.data.objects.new('moon', cu); COLL.objects.link(o); o.location = loc; o.rotation_euler = (math.pi / 2, 0, 0)
    cu.materials.append(M(LAV)); return o
def night():
    moon()
    star((0.4, -0.1, 0.3), 0.22, M(YEL, emit=0.3)); star((0.8, -0.1, 0.72), 0.13, M(YEL, emit=0.3))
def dawn():
    moon(0.8, (0.25, 0.1, 0.3))
    blob('cloud', [((-0.35, 0, -0.25), 0.42), ((0.1, 0, -0.1), 0.55), ((0.55, 0, -0.3), 0.4), ((0.1, 0, -0.42), 0.45, (1.6, 0.8, 0.6))], M(CREAM))
# ── 어떤 소리
def footprint(x, z, rot, m):
    sphere((x, 0, z), 0.3, m, scale=(0.78, 0.4, 1.15))
    sphere((x - 0.02, 0, z - 0.42), 0.24, m, scale=(0.85, 0.4, 0.95))
    for dx, dz, r in [(-0.15, 0.47, 0.1), (-0.01, 0.52, 0.085), (0.11, 0.49, 0.075), (0.2, 0.42, 0.065), (0.26, 0.32, 0.055)]:
        sphere((x + dx, -0.01, z + dz), r * 1.15, m, scale=(1, 0.6, 1.1))
def footstep():
    footprint(-0.4, -0.25, 0, M(PEACH)); footprint(0.42, 0.3, 0, M(ORANGE))
def furniture():
    m = M(SAGE); wd = M('#C98B5A')
    box((0, 0, -0.05), (1.0, 0.95, 0.16), m, bevel=0.07)
    box((0, 0.4, 0.5), (1.0, 0.16, 0.95), m, bevel=0.07)
    for x in (-0.4, 0.4):
        for y in (-0.38, 0.38):
            cyl((x, y, -0.55), 0.06, 0.85, wd, bevel=0.02)
def music():
    m = M(PINK)
    sphere((-0.38, 0, -0.55), 0.27, m, scale=(1.25, 0.8, 0.9)); sphere((0.42, 0, -0.38), 0.27, m, scale=(1.25, 0.8, 0.9))
    cyl((-0.12, 0, 0.05), 0.07, 1.2, m, bevel=0.02); cyl((0.68, 0, 0.22), 0.07, 1.2, m, bevel=0.02)
    box((0.28, 0, 0.72), (0.95, 0.16, 0.22), m, bevel=0.06, rot=(0, -0.21, 0))
def etc():
    blob('bubble', [((0, 0, 0.05), 0.7, (1.4, 0.55, 1.0)), ((-0.45, 0, -0.55), 0.22, (0.8, 0.5, 0.8))], M(BLUE))
    for x in (-0.36, 0, 0.36): sphere((x, -0.35, 0.05), 0.11, M(CREAM))
# ── 어느 쪽
def slab(z, x=0, w=1.5, col=CREAM):
    box((x, 0, z), (w, 0.9, 0.36), M(col), bevel=0.08)
def dir_up():
    slab(-0.6, col=CREAM); slab(0.7, col=LAV)
    arrow((0, -0.25, -0.35), (0, 0, 1), 0.85, M(ORANGE), r=0.13)
def dir_side():
    box((-0.62, 0, 0), (0.55, 0.9, 1.4), M(CREAM)); box((0.62, 0, 0), (0.55, 0.9, 1.4), M(LAV))
    arrow((-0.05, -0.55, 0), (1, 0, 0), 0.45, M(ORANGE), r=0.07); arrow((0.05, -0.55, 0), (-1, 0, 0), 0.45, M(ORANGE), r=0.07)
def unknown():
    blob('disc', [((0, 0.15, 0), 0.8, (1.2, 0.35, 1.2))], M(BLUE))
    text('?', (0.02, -0.25, -0.05), 1.3, M(CREAM), extrude=0.1)
# ── 홈 메뉴
def report():
    m = M(ORANGE)
    cone((0.1, 0, 0.1), 0.62, 0.25, 0.95, m, rot=(0, -math.pi / 2, 0))
    cyl((-0.48, 0, 0.1), 0.25, 0.28, M(CREAM), rot=(0, math.pi / 2, 0))
    box((-0.3, 0, -0.45), (0.2, 0.22, 0.6), M(INK), bevel=0.08, rot=(0, 0.25, 0))
    for i, r in enumerate([0.32, 0.5]):
        torus((0.72, 0, 0.1), r, 0.04, M(PEACH), rot=(math.pi / 2, 0, 0))
def status():
    torus((-0.15, 0, 0.2), 0.48, 0.12, M(SAGE), rot=(math.pi / 2, 0, 0))
    cyl((-0.15, 0.02, 0.2), 0.42, 0.06, M('#CFEFE3', rough=0.05), rot=(math.pi / 2, 0, 0))
    cyl((0.45, 0, -0.42), 0.11, 0.6, M(INK), rot=(0, math.radians(-45), 0))
def counsel():
    box((0, 0, 0), (0.95, 0.2, 1.6), M(INK), bevel=0.14)
    box((0, -0.1, 0.05), (0.78, 0.05, 1.3), M(SAGE, emit=0.4), bevel=0.06)
    heart(0, 0.0, 0.42, M(PINK), y=-0.16)
def map_():
    for x, h, c in [(-0.55, 0.9, LAV), (0, 1.5, CREAM), (0.55, 1.1, PEACH)]:
        box((x, 0, -0.75 + h / 2), (0.48, 0.6, h), M(c), bevel=0.06)
    for z in (-0.3, 0.05, 0.4):
        box((0, -0.31, z), (0.22, 0.04, 0.14), M(ORANGE, emit=0.6), bevel=0.02)
def post():
    blob('bubble', [((0, 0, 0.1), 0.75, (1.35, 0.55, 1.0)), ((0.5, 0, -0.55), 0.24, (0.8, 0.5, 0.8))], M(LAV))
    text('?', (0, -0.35, 0.05), 0.95, M(CREAM), extrude=0.08)
def heart(cx, cz, k, m, y=0):
    box((cx, y, cz), (0.8 * k, 0.5 * k, 0.8 * k), m, bevel=0.1 * k, rot=(0, math.radians(45), 0))
    for sx in (-1, 1):
        sphere((cx + sx * 0.283 * k, y, cz + 0.283 * k), 0.4 * k, m, scale=(1, 0.62, 1))
def care():
    heart(0, -0.05, 1.0, M(PINK))
    sphere((0.55, -0.35, 0.55), 0.12, M(CREAM, emit=0.5))
def done():
    blob('disc', [((0, 0.15, 0), 0.8, (1.2, 0.35, 1.2))], M(SAGE))
    box((-0.24, -0.32, -0.1), (0.2, 0.12, 0.55), M(CREAM), bevel=0.08, rot=(0, math.radians(-45), 0))
    box((0.13, -0.32, 0.03), (0.2, 0.12, 0.95), M(CREAM), bevel=0.08, rot=(0, math.radians(36), 0))

for n, f in [('evening', evening), ('night', night), ('dawn', dawn), ('footstep', footstep), ('furniture', furniture), ('music', music),
             ('etc', etc), ('up', dir_up), ('side', dir_side), ('unknown', unknown), ('report', report), ('status', status),
             ('counsel', counsel), ('map', map_), ('post', post), ('care', care), ('done', done)]:
    reg(n, f)

# 3/4 보기: 아이콘마다 같은 각도
for n, (c, root) in ICONS.items():
    for o in c.objects:
        if o is not root and o.parent is None:
            o.parent = root
    root.rotation_euler = (math.radians(12), 0, math.radians(-22))

# 카메라 · 조명
cd = bpy.data.cameras.new('ICam'); cd.type = 'ORTHO'; cd.ortho_scale = 2.9
cam = bpy.data.objects.new('ICam', cd); sc.collection.objects.link(cam); sc.camera = cam
cam.location = (0, -10, 0.9); cam.rotation_euler = (math.radians(85), 0, 0)
def L(name, loc, energy, size, col=(1, 1, 1)):
    d = bpy.data.lights.new(name, 'AREA'); d.energy = energy; d.size = size; d.color = col
    o = bpy.data.objects.new(name, d); sc.collection.objects.link(o); o.location = loc
    tc = o.constraints.new('TRACK_TO'); tc.target = bpy.data.objects['ROOT_evening'] if False else None
    o.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
L('IKey', (-3, -4, 4), 900, 3, (1, 0.96, 0.92)); L('IRim', (3.5, 2, 2.5), 700, 2, (0.8, 0.85, 1)); L('IFill', (3, -4, -1), 200, 3, (1, 0.9, 0.95))
print('icons', list(ICONS))
