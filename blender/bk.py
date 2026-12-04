import bpy, json, urllib.request, urllib.parse, os, uuid, tempfile
key=bpy.context.preferences.addons['bl_ext.user_default.blenderkit'].preferences.api_key
H={'Authorization':'Bearer '+key}
def get(u): return json.load(urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=90))
def bk_search(q,n=5,at='model'):
    d=get('https://www.blenderkit.com/api/v1/search/?'+urllib.parse.urlencode({'query':f'{q}+asset_type:{at}+is_free:true','page_size':n}))
    return d['results']
def bk_get(a, coll_name):
    f=[f for f in a['files'] if f['fileType']=='blend'][0]
    r=get(f['downloadUrl']+'?scene_uuid='+str(uuid.uuid4()))
    path=os.path.join(tempfile.gettempdir(),'bk_'+a['assetBaseId']+'.blend')
    if not os.path.exists(path): open(path,'wb').write(urllib.request.urlopen(urllib.request.Request(r['filePath'],headers={'User-Agent':'Mozilla/5.0'}),timeout=180).read())
    before=set(bpy.data.objects.keys())
    with bpy.data.libraries.load(path,link=False) as (src,dst):
        dst.objects=list(src.objects)
    coll=bpy.data.collections.new(coll_name); bpy.context.scene.collection.children.link(coll)
    objs=[o for o in dst.objects if o is not None]
    for o in objs: coll.objects.link(o)
    return coll, objs
def bbox(objs):
    from mathutils import Vector
    pts=[o.matrix_world@Vector(c) for o in objs if o.type=='MESH' for c in o.bound_box]
    mn=Vector((min(p.x for p in pts),min(p.y for p in pts),min(p.z for p in pts)));mx=Vector((max(p.x for p in pts),max(p.y for p in pts),max(p.z for p in pts)))
    return mn,mx
def bk_mat(q, idx=0):
    """블렌더킷 재질 하나를 내려받아 bpy.data.materials 로 불러와요"""
    a=bk_search(q,max(idx+1,4),'material')[idx]
    f=[f for f in a['files'] if f['fileType']=='blend'][0]
    r=get(f['downloadUrl']+'?scene_uuid='+str(uuid.uuid4()))
    path=os.path.join(tempfile.gettempdir(),'bkm_'+a['assetBaseId']+'.blend')
    if not os.path.exists(path): open(path,'wb').write(urllib.request.urlopen(urllib.request.Request(r['filePath'],headers={'User-Agent':'Mozilla/5.0'}),timeout=180).read())
    with bpy.data.libraries.load(path,link=False) as (src,dst):
        dst.materials=list(src.materials)
    ms=[m for m in dst.materials if m]
    m=ms[0]; m.name='BK_'+a['name']; m.use_fake_user=True
    for im in bpy.data.images:
        if im.filepath and not im.packed_file:
            try: im.pack()
            except Exception: pass
    return m
def metric_uv(o, size=1.0):
    """박스를 실제 크기 기준(1m 반복)으로 펼쳐요"""
    import bmesh
    me=o.data; bm=bmesh.new(); bm.from_mesh(me)
    uv=bm.loops.layers.uv.verify()
    for f in bm.faces:
        n=f.normal; ax=max(range(3),key=lambda i:abs(n[i]))
        for l in f.loops:
            co=o.matrix_world@l.vert.co
            u,v={0:(co.y,co.z),1:(co.x,co.z),2:(co.x,co.y)}[ax]
            l[uv].uv=(u/size,v/size)
    bm.to_mesh(me); bm.free()
