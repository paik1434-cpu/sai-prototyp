import bpy, sys, math, mathutils
V = mathutils.Vector
a = sys.argv[sys.argv.index('--')+1:]
out, pct, f0, f1, spp = a[0], int(a[1]), int(a[2]), int(a[3]), int(a[4])
s = bpy.data.scenes['Facade']; bpy.context.window_manager  # noqa
cam = s.camera; cam.animation_data_clear(); cam.data.animation_data_clear(); cam.constraints.clear()
# 동네 만들기: 땅·하늘 넓히고 이웃 건물 실루엣(창문 불빛) 세우기
g = bpy.data.objects['Ground']; g.scale = (g.scale[0] * 12, g.scale[1] * 6, g.scale[2])
sk = bpy.data.objects['Sky']; sk.scale = (sk.scale[0] * 3, sk.scale[1] * 5, sk.scale[2] * 5)
import random; random.seed(7)
wm = bpy.data.materials.new('NB_mat'); wm.use_nodes = True; nt = wm.node_tree; nt.nodes.clear()
o = nt.nodes.new('ShaderNodeOutputMaterial'); br = nt.nodes.new('ShaderNodeTexBrick'); tc2 = nt.nodes.new('ShaderNodeNewGeometry'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (1.5708, 0, 0)
br.inputs['Scale'].default_value = 0.5; br.inputs['Mortar Size'].default_value = 0.45; br.offset = 0.0
br.inputs['Brick Width'].default_value = 1.6; br.inputs['Row Height'].default_value = 1.45
br.inputs['Color1'].default_value = (1.0, 0.62, 0.32, 1); br.inputs['Color2'].default_value = (0.05, 0.05, 0.07, 1); br.inputs['Mortar'].default_value = (0.02, 0.02, 0.03, 1)
mix = nt.nodes.new('ShaderNodeMixShader'); dif = nt.nodes.new('ShaderNodeBsdfDiffuse'); em = nt.nodes.new('ShaderNodeEmission')
dif.inputs['Color'].default_value = (0.012, 0.012, 0.016, 1); em.inputs['Strength'].default_value = 1.6
nt.links.new(tc2.outputs['Position'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], br.inputs['Vector']); nt.links.new(br.outputs['Color'], em.inputs['Color'])
nt.links.new(br.outputs['Fac'], mix.inputs['Fac']) if False else None
nt.links.new(dif.outputs[0], mix.inputs[1]); nt.links.new(em.outputs[0], mix.inputs[2]); nt.links.new(br.outputs['Fac'], mix.inputs['Fac']) if False else None; br.inputs['Color2'].default_value = (0.0, 0.0, 0.0, 1); mix.inputs['Fac'].default_value = 1.0; em.inputs['Strength'].default_value = 1.4
nt.links.new(mix.outputs[0], o.inputs['Surface'])
for i, (x, y, w, d, h) in enumerate([(-58, 30, 16, 12, 44), (58, 34, 18, 12, 38), (-80, -10, 14, 14, 30), (82, -6, 16, 12, 34), (-62, 84, 22, 14, 60), (64, 90, 20, 14, 52), (-100, 50, 18, 14, 40), (104, 56, 18, 14, 46), (-66, -72, 14, 12, 24), (68, -76, 14, 12, 26)]):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, h / 2)); nb = bpy.context.active_object
    nb.scale = (w, d, h); nb.name = f'NB{i}'; nb.data.materials.append(wm)
    for c in list(nb.users_collection): c.objects.unlink(nb)
    s.collection.objects.link(nb)
END_LOC, END_LENS = V((0.0, -69.0, 19.8)), 85.0
tgt = bpy.data.objects.new('FlyTarget', None); s.collection.objects.link(tgt)
tc = cam.constraints.new('TRACK_TO'); tc.target = tgt; tc.track_axis = 'TRACK_NEGATIVE_Z'; tc.up_axis = 'UP_Y'
N = 72
keys = [  # frame, camera location, target, lens
    (1,  V((-46.0, -96.0, 86.0)), V((0.0, 4.0, 30.0)), 30.0),
    (34, V((-20.0, -92.0, 46.0)), V((0.0, 0.0, 22.0)), 46.0),
    (N,  END_LOC,                 V((0.0, 0.0, 19.8)), END_LENS),
]
for f, loc, t, lens in keys:
    cam.location = loc; cam.keyframe_insert('location', frame=f)
    tgt.location = t; tgt.keyframe_insert('location', frame=f)
    cam.data.lens = lens; cam.data.keyframe_insert('lens', frame=f)
for ob in (cam, tgt, cam.data):
    ad = ob.animation_data
    if ad and ad.action:
        for fc in getattr(ad.action, 'fcurves', []) or []:
            for k in fc.keyframe_points: k.interpolation = 'BEZIER'; k.easing = 'EASE_IN_OUT'
s.frame_start, s.frame_end = f0, f1
s.render.resolution_percentage = pct
s.cycles.samples = spp; s.cycles.use_denoising = True
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'OPTIX'; prefs.get_devices()
    for d in prefs.devices: d.use = True
    s.cycles.device = 'GPU' if a[5:] and a[5] == 'gpu' else 'CPU'
except Exception as e: print('DEV', e)
s.render.image_settings.file_format = 'JPEG'; s.render.image_settings.quality = 92
s.render.filepath = out
bpy.ops.render.render(animation=True, scene=s.name)
print('DONE')
