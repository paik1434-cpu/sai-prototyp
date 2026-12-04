# 사용: blender -b --python encode.py -- <이미지 폴더> <출력.mp4> <fps>
import bpy, sys, os
a = sys.argv[sys.argv.index('--') + 1:]
src, out, fps = a[0], a[1], int(a[2])
files = sorted(f for f in os.listdir(src) if f.lower().endswith(('.jpg', '.png')) and os.path.getsize(os.path.join(src, f)) > 0)
sc = bpy.data.scenes.new('ENC'); bpy.context.window.scene = sc if bpy.context.window else sc
ed = sc.sequence_editor_create()
img = bpy.data.images.load(os.path.join(src, files[0]))
w, h = img.size
st = ed.strips.new_image('seq', os.path.join(src, files[0]), 1, 1)
for f in files[1:]: st.elements.append(f)
sc.frame_start, sc.frame_end = 1, len(files)
r = sc.render; r.resolution_x, r.resolution_y, r.resolution_percentage = w - w % 2, h - h % 2, 100; r.fps = fps
r.image_settings.media_type = 'VIDEO'; r.image_settings.file_format = 'FFMPEG'
r.ffmpeg.format = 'MPEG4'; r.ffmpeg.codec = 'H264'; r.ffmpeg.constant_rate_factor = 'HIGH'; r.ffmpeg.gopsize = 15
r.filepath = out
bpy.ops.render.render(animation=True, scene=sc.name)
print('ENCODED', out, len(files))
