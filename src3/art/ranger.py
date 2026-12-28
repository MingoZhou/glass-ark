"""Blender 4.x, Y-up export. Local character faces positive Z in the game.
Run with blender -b -t 3 -P src3/art/ranger.py from repository root.
"""
from pathlib import Path
import bpy as b, math, json
from mathutils import Vector
root=Path(__file__).resolve().parent
for low in [False,True]:
 b.ops.wm.read_factory_settings(use_empty=True)
 groups={}
 pivots={'suit':(0,0,0),'helmet':(0,0,.655)}
 group='suit'
 mats={}
 ivory='fff0cc'; navy='163743'; leather='713719'; ochre='f29c2c'; green='266764'; gold='ffd073'; copper='e86a1c'
 def finish(c,n):
  a=b.context.object;a.name=n
  if c not in mats:
   m=b.data.materials.new(c);m.diffuse_color=[(int(c[i:i+2],16)/255)**2.2 for i in [0,2,4]]+[1];mats[c]=m
  a.data.materials.append(mats[c])
  groups.setdefault(group,[]).append(a)
  return a
 def oval(x,y,z,w,d,h,c,n='Shell',angle=0,big=False):
  k=(16 if low else 28) if big else (8 if low else 14)
  b.ops.mesh.primitive_uv_sphere_add(segments=k,ring_count=k//2+1,location=(x,y,z))
  a=finish(c,n);a.scale=(w,d,h);a.rotation_euler.x=angle
  for p in a.data.polygons:p.use_smooth=True
  return a
 def box(x,y,z,w,d,h,c,n='Trim',r=.008):
  b.ops.mesh.primitive_cube_add(size=1,location=(x,y,z));a=finish(c,n);a.scale=(w,d,h)
  b.ops.object.transform_apply(location=False,rotation=False,scale=True)
  m=a.modifiers.new('Rounded edge','BEVEL');m.width=r;m.segments=1 if low else 3
  b.ops.object.modifier_apply(modifier=m.name)
  return a
 def loop(y,z,w,d,h,c):
  b.ops.mesh.primitive_torus_add(major_segments=20 if low else 36,minor_segments=5 if low else 9,major_radius=1,minor_radius=d,location=(0,y,z))
  a=finish(c,'Seam');a.scale=(w,w,h)
  for p in a.data.polygons:p.use_smooth=True
 oval(0,0,.457,.176,.132,.217,green,'Jumpsuit',big=True)
 loop(0,.375,.161,.093,.118,leather)
 box(0,-.135,.381,.068,.02,.041,gold)
 loop(0,.604,.151,.20,.188,copper)
 loop(0,.636,.144,.205,.138,ochre)
 box(0,.138,.483,.278,.175,.319,leather,'Rucksack',.051)
 box(0,.158,.49,.266,.178,.3,copper,'Canvas',.043)
 box(0,.211,.559,.271,.088,.128,ochre,'Flap',.03)
 box(0,.241,.419,.216,.055,.093,ochre,'Field pouch',.018)
 box(0,.263,.431,.193,.018,.021,ivory)
 box(0,.25,.556,.062,.019,.058,ivory)
 box(0,.263,.556,.021,.01,.042,green)
 box(0,.264,.556,.04,.01,.018,green)
 for i in (-1,1):
  box(.085*i,.254,.545,.028,.015,.145,leather)
  box(.085*i,.266,.505,.036,.012,.031,gold)
  box(.1*i,-.102,.495,.038,.046,.225,leather)
  box(.153*i,.16,.416,.056,.079,.137,navy)
  box(.153*i,.16,.483,.045,.05,.025,gold)
 box(0,-.143,.484,.139,.065,.085,navy,'Camera')
 oval(0,-.182,.48,.04,.018,.04,gold)
 oval(0,-.195,.48,.03,.013,.03,'162c32')
 group='helmet'
 oval(0,0,.815,.232,.216,.22,ivory,'Explorer helmet',big=True)
 oval(0,-.112,.806,.222,.146,.176,navy,'Gasket',big=True)
 oval(0,-.128,.811,.21,.15,.16,'155160','Visor',big=True)
 oval(-.085,-.248,.862,.05,.009,.016,'a1f9ee','Glint',-.45)
 box(0,-.19,.961,.124,.063,.065,green,'Headlamp',.021)
 box(0,-.221,.961,.087,.024,.044,'fffacb','Light',.012)
 for i in [-1,1]:
  oval(i*.222,0,.799,.036,.09,.09,leather)
  oval(i*.244,0,.799,.025,.07,.07,ochre)
  oval(i*.261,0,.799,.013,.037,.037,ivory)
  oval(.074*i,-.27,.809,.015,.008,.029,'fff2ad','Eyes')
  if not low:
   for j in range(3):box(.066*i,.211,.781+.019*j,.062,.019,.009,navy,r=.003)
 group='suit'
 for i in [-1,1]:
  group='leg'+str(i);pivots[group]=(.085*i,0,.327)
  oval(.085*i,0,.23,.075,.08,.143,green,'Trouser')
  oval(.085*i,-.024,.078,.08,.108,.071,leather,'Boot')
  box(.085*i,-.027,.035,.155,.209,.054,navy,'Sole',.024)
  box(.085*i,.001,.134,.15,.154,.05,ochre,r=.019)
  group='arm'+str(i);pivots[group]=(.179*i,0,.552)
  oval(i*.188,0,.477,.062,.067,.126,ivory,'Sleeve')
  oval(i*.2,-.012,.371,.057,.058,.047,ochre)
  oval(i*.2,-.014,.333,.057,.061,.065,leather,'Glove')
  oval(i*.19,-.06,.344,.032,.032,.039,leather)
 if not low:
  for k,v in groups.items():
   coll=b.data.collections.new(k);b.context.scene.collection.children.link(coll)
   for a in v:
    for other in list(a.users_collection):other.objects.unlink(a)
    coll.objects.link(a)
  b.ops.wm.save_as_mainfile(filepath=str(root/'Ranger.blend'),compress=True)
 # Apply the final glove scale before reading matrix_world for the mobile mesh.
 b.context.view_layer.update()
 data={}
 def cv(v):return [round(x*1000) for x in (v[0],v[2],-v[1])]
 for k,v in groups.items():
  points=[];faces=[];colors=[]
  for a in v:
   n=len(points)//3
   for vert in a.data.vertices:points.extend(cv(a.matrix_world@vert.co-Vector(pivots[k])))
   a.data.calc_loop_triangles()
   for tri in a.data.loop_triangles:faces.extend(i+n for i in tri.vertices)
   colors.extend([len(a.data.vertices),int(a.data.materials[0].name,16)])
  data[k]=[cv(pivots[k]),points,faces,colors]
 (root/('mobile.js' if low else 'desktop.js')).write_text('window.RangerMesh='+json.dumps(data,separators=(',',':'))+';')
