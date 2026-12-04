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
