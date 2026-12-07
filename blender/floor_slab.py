import bpy, sys, json, math, mathutils
from bpy_extras.object_utils import world_to_camera_view
argv = sys.argv[sys.argv.index('--')+1:]
out, W, H, spp = argv[0], int(argv[1]), int(argv[2]), int(argv[3])
s = bpy.data.scenes['Scene']
s.view_layers[0].update()
V = mathutils.Vector
def wb(o):
    pts = [o.matrix_world @ V(c) for c in o.bound_box]
    return V(map(min, *pts)) if False else (V([min(p[i] for p in pts) for i in range(3)]), V([max(p[i] for p in pts) for i in range(3)]))
shell = bpy.data.collections['UNIT_shell'].all_objects
mn = V((1e9,)*3); mx = V((-1e9,)*3)
for o in shell:
    if o.type == 'MESH':
        a, b = wb(o); mn = V([min(mn[i], a[i]) for i in range(3)]); mx = V([max(mx[i], b[i]) for i in range(3)])
print('SHELL', tuple(round(v,2) for v in mn), tuple(round(v,2) for v in mx))
cx = (mn.x + mx.x) / 2; cy = (mn.y + mx.y) / 2; UW = mx.x - mn.x; UD = mx.y - mn.y
keep = []
for o in s.objects:
    if o.type not in {'MESH', 'LIGHT', 'CURVE'} or o.hide_render: continue
    c = o.matrix_world.translation if o.type == 'LIGHT' else (lambda ab: (ab[0] + ab[1]) / 2)(wb(o))
    if mn.x - 0.6 <= c.x <= mx.x + 0.6 and mn.y - 0.6 <= c.y <= mx.y + 0.6 and c.z < mx.z + 4: keep.append(o)
    else: print('DROP', o.name, tuple(round(v,1) for v in c))
for o in s.objects:
    if o.type != 'CAMERA': o.hide_render = True
units = ['01', '02', '03', '04']; centers = {}
for i, u in enumerate(units):
    x = (i - 1.5) * UW; centers[u] = (x, 0, 0.3)
    T = mathutils.Matrix.Translation((x, 0, 0)) @ mathutils.Matrix.Translation((-cx, -cy, 0))
    for o in keep:
        c = o.copy(); s.collection.objects.link(c); c.parent = None; c.hide_render = False
        c.matrix_world = T @ o.matrix_world
s.cycles.samples = spp; s.cycles.use_denoising = True; s.cycles.device = 'CPU'
s.render.film_transparent = True
s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = W, H, 100
cam = s.camera; cam.animation_data_clear(); cam.data.animation_data_clear(); cam.constraints.clear(); cd = cam.data; cd.type = 'ORTHO'; cd.ortho_scale = float(argv[4]) if len(argv) > 4 else 45; cd.clip_end = 400
cam.rotation_mode = 'XYZ'; cam.rotation_euler = (math.radians(54), 0, math.radians(7))
d = V((0, 0, 1)); d.rotate(cam.rotation_euler)
cam.location = V((0, 0, 0.6)) + d * 120
s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
s.render.filepath = out
s.view_layers[0].update()
bpy.ops.render.render(write_still=True, scene=s.name)
res = {'center': {}, 'quad': {}}
for u, c in centers.items():
    p = world_to_camera_view(s, cam, V(c)); res['center'][u] = [round(p.x, 4), round(1 - p.y, 4)]
    q = [world_to_camera_view(s, cam, V((c[0] + dx * UW / 2, dy * UD / 2, 0))) for dx, dy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    res['quad'][u] = [[round(p.x, 4), round(1 - p.y, 4)] for p in q]
json.dump(res, open(out.rsplit('.', 1)[0] + '.json', 'w'))
print('DONE', out)
