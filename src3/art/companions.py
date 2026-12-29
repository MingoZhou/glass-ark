"""Generate the segmented mounts for the field trail. Blender 4.3, Z up.
Run blender -b -t 3 -P src3/art/companions.py. Game forward is Blender -Y.
Dynamic feet, wing membranes and silk are fitted by the game at runtime.
"""
from pathlib import Path
import bpy as b, math as m, json
from mathutils import Vector
root=Path(__file__).resolve().parent
tea='6e291a'; rust='a34222'; gloss='3d171c'; shell='562022'; black='14202d'
honey='f0ab49'; saddle='73361c'; brass='f5bf64'; hide='a95426'; ivory='fff2c4'
petrol='115a60'; fern='269879'; ink='132338'; navy='152947'; blue='27789d'
for mobile in (True,False):
 b.ops.wm.read_factory_settings(use_empty=True)
 objects={};mats={};collections={}
 def part(k):
  global key
  key=k;objects[key]=[]
  c=collections[key]=b.data.collections.new(key);b.context.scene.collection.children.link(c)
 def add(o,c,name):
  o.name=name
  if c not in mats:
   mat=b.data.materials.new(c);mats[c]=mat
   mat.diffuse_color=[(int(c[i:i+2],16)/255)**2.2 for i in (0,2,4)]+[1]
   mat.roughness=.23 if c in (black,gloss,tea) else .54
  o.data.materials.append(mats[c])
  for coll in list(o.users_collection):coll.objects.unlink(o)
  collections[key].objects.link(o);objects[key].append(o)
  for f in o.data.polygons:f.use_smooth=True
  return o
 def oval(x,y,z,a,d,h,c,name='Scute',fine=0,tilt=0):
  n=((8,12,16) if mobile else (12,18,28))[fine]
  b.ops.mesh.primitive_uv_sphere_add(segments=n,ring_count=n//2+1,location=(x,-z,y))
  o=add(b.context.object,c,name);o.scale=(a,h,d);o.rotation_euler.x=-tilt
  return o
 def beam(a,d,r,c,t=None,name='Binding'):
  q=Vector((a[0],-a[2],a[1]));p=Vector((d[0],-d[2],d[1]))
  b.ops.mesh.primitive_cone_add(vertices=6 if mobile else 10,radius1=r,radius2=t if t!=None else r,depth=(q-p).length,location=(p+q)/2)
  o=add(b.context.object,c,name);o.rotation_euler=(p-q).to_track_quat('Z','Y').to_euler()
 def cord(points,r,c):
  for a,d in zip(points,points[1:]):beam(a,d,r,c)
 def box(x,y,z,a,d,h,r,c,name='Leather'):
  b.ops.mesh.primitive_cube_add(size=1,location=(x,-z,y))
  o=add(b.context.object,c,name);o.scale=(a,h,d)
  b.ops.object.transform_apply(location=False,rotation=False,scale=True)
  mod=o.modifiers.new('Soft edges','BEVEL');mod.width=r;mod.segments=2 if mobile else 4
  b.ops.object.modifier_apply(modifier=mod.name)
 def torus(x,y,z,r,w,c,axis=0):
  b.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=w,major_segments=16 if mobile else 32,minor_segments=5 if mobile else 8,location=(x,-z,y),rotation=(axis,0,0))
  add(b.context.object,c,'Trim')
 # Formica with overlapping tergites, a separate waist and a leather pack saddle.
 part('ant')
 oval(0,.206,-.032,.124,.109,.166,rust,'Mesosoma',2)
 oval(0,.216,.094,.136,.118,.129,tea,'Pronotum',2)
 oval(0,.209,-.178,.064,.073,.079,tea,'Petiole',1)
 oval(0,.225,-.249,.087,.086,.109,gloss,'Postpetiole',1)
 oval(0,.232,-.371,.158,.148,.223,gloss,'Gaster',2,.12)
 for j in range(4):
  z=-.278-j*.066
  f=m.sqrt(1-((z+.37)/.225)**2)
  oval(0,.237-(z+.37)*.12,z,.166*f,.151*f,.075,[shell,tea,shell,gloss][j],'Tergite',2)
  if j!=3:
   oval(0,.238-(z+.37)*.12,z-.03,.162*f,.149*f,.016,'bd6440','Amber seam',1)
 for q in (-1,1):
  for j in range(3):
   oval(.098*q,.173,.12-j*.111,.045,.048,.051,gloss,'Coxa',1)
  box(.131*q,.237,-.065,.068,.129,.154,.022,hide,'Saddlebag')
  box(.163*q,.265,-.066,.027,.067,.151,.011,saddle,'Flap')
  box(.177*q,.236,-.065,.01,.037,.031,.005,brass,'Brass buckle')
  cord([(.05*q,.312,.061),(.131*q,.266,.068),(.143*q,.163,.071)],.012,saddle)
  oval(.148*q,.243,.064,.01,.017,.017,honey,'Rivet')
  beam((q*.118,.32,-.118),(q*.12,.304,-.17),.019,brass,.012)
  beam((q*.114,.286,.103),(q*.073,.364,.117),.009,saddle)
 box(0,.312,-.006,.24,.05,.248,.024,saddle,'Seat')
 box(0,.333,-.006,.222,.026,.233,.012,fern,'Blanket')
 box(0,.347,-.006,.209,.019,.217,.009,petrol,'Blanket edge')
 beam((-.127,.347,-.119),(.127,.347,-.119),.028,ivory,name='Roll')
 for q in (-1,1):
  beam((.076*q,.347,-.119),(.096*q,.347,-.119),.03,hide)
 beam((-.08,.371,.119),(.08,.371,.119),.013,brass)
 part('antHead')
 oval(0,.229,.31,.167,.147,.166,'8b301a','Head',2)
 oval(0,.178,.408,.12,.073,.087,rust,'Clypeus',1)
 for q in (-1,1):
  oval(.12*q,.254,.375,.057,.068,.059,gloss,'Eye surround',1)
  oval(.134*q,.26,.387,.054,.061,.052,black,'Compound eye',2)
  oval(.162*q,.292,.412,.014,.014,.012,ivory,'Catchlight')
  oval(.152*q,.274,.431,.005,.005,.005,'ede5c8')
  oval(.066*q,.312,.419,.021,.023,.022,tea)
  p=[(.076*q,.161,.438),(.105*q,.144,.488),(.084*q,.124,.548),(.033*q,.126,.571)]
  for j in range(3):beam(p[j],p[j+1],.033-j*.008,gloss,.024-j*.011,'Mandible')
  beam(p[1],(.054*q,.13,.505),.017,'3a1720',.002)
  part('whisker'+str(q))
  a=(.067*q,.326,.419);d=(.128*q,.434,.473)
  beam(a,d,.009,tea,.006);oval(*d,.012,.013,.013,gloss)
  for j in range(9):
   t=(j+1)/9
   f=(q*(.128+.177*t),.434+.046*m.sin(t*3.4),.473+.124*t)
   beam(d,f,.006+.003*t,shell,.0065+.003*t,'Flagellum');d=f
  oval(*d,.012,.011,.014,'ba6735')
  key='antHead'
 part('morpho')
 oval(0,0,-.075,.047,.044,.211,ink,'Abdomen',2)
 for j in range(7):
  f=1-.32*(j/6)**2
  oval(0,0,-.056-j*.032,.049*f,.045*f,.029,blue if j%2 else navy,'Abdominal bands',1)
 oval(0,.004,.064,.071,.069,.127,navy,'Thorax',2)
 oval(0,.011,.177,.066,.059,.061,ink,'Head',1)
 for q in (-1,1):
  oval(q*.044,.018,.207,.038,.036,.037,'123544','Eyes',1)
  oval(q*.058,.039,.23,.009,.01,.01,'e7fcff')
  curve=[(q*(.021+.083*t*t),.054+t*.125,.198+.205*t) for t in [k/8 for k in range(9)]]
  cord(curve,.0037,ink);oval(*curve[-1],.008,.009,.016,honey,'Club')
  for j in range(3):
   z=.109-j*.052
   cord([(.034*q,-.026,z),(.092*q,-.069,z+.028),(.064*q,-.115,z+.053)],.0047,ink)
  for j in range(6 if mobile else 14):
   z=.144-j*.009
   beam((q*.029,.04,z),(q*.051,.068,z-.038),.006,blue,.0006,'Down')
  cord([(.04*q,-.018,.045),(.039*q,-.06,.025),(0,-.081,.022)],.006,honey)
 torus(0,-.085,.022,.017,.0045,brass,m.pi/2)
 b.context.view_layer.update()
 export={}
 for k,group in objects.items():
  points=[];idx=[];colors=[]
  for o in group:
   at=len(points)//3
   for v in o.data.vertices:
    a=o.matrix_world@v.co;points.extend(round(x*10000) for x in (a.x,a.z,-a.y))
   o.data.calc_loop_triangles()
   for tri in o.data.loop_triangles:idx.extend(i+at for i in tri.vertices)
   colors.extend((len(o.data.vertices),int(o.data.materials[0].name,16)))
  export[k]=[points,idx,colors]
  print(k,len(points)//3,len(idx)//3)
 (root/('fauna-lite.js' if mobile else 'fauna.js')).write_text('window.TrailInsects='+json.dumps(export,separators=(',',':'))+';\n')
 if not mobile:
  for o in objects['morpho']:o.location.x+=1.1
  b.context.preferences.filepaths.save_version=0
  b.ops.wm.save_as_mainfile(filepath=str(root/'Companions.blend'),compress=True)
