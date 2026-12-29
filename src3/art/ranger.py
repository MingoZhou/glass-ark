"""Rebuild the rigged field naturalist with Blender 4.3.
Run blender -b -t 3 -P src3/art/ranger.py. Blender -Y is game +Z.
The two exports use the same joints, with one rigidly weighted mesh per bone.
"""
from pathlib import Path
import bpy as b, math, json
from mathutils import Vector
root=Path(__file__).resolve().parent
saffron='ed9225'; sun='ffba39'; ochre='c86725'; pine='125458'; teal='218080'
ink='193338'; charcoal='232729'; brown='60341d'; tan='ac5a2b'; skin='dc895f'
hair='362022'; honey='eab963'; straw='e8b55d'; cream='ffe9be'; brass='e7ae55'
scarf='c64328'; coral='ff6832'; steel='9cc3be'
for low in (False,True):
 b.ops.wm.read_factory_settings(use_empty=True)
 groups={}; pivots={}; parents={}; mats={}
 def joint(name,base,parent=None):
  global group
  group=name; pivots[name]=Vector(base); parents[name]=parent
 def finish(a,c,name):
  a.name=name
  if c not in mats:
   mat=b.data.materials.new(c)
   mat.diffuse_color=[(int(c[i:i+2],16)/255)**2.2 for i in (0,2,4)]+[1]
   mats[c]=mat
  a.data.materials.append(mats[c]); groups.setdefault(group,[]).append(a)
  return a
 def oval(x,y,z,w,d,h,c,name='Contour',rot=0,big=False):
  n=(18 if low else 32) if big else (8 if low else 14)
  b.ops.mesh.primitive_uv_sphere_add(segments=n,ring_count=n//2+1,location=(x,y,z))
  a=finish(b.context.object,c,name);a.scale=(w,d,h);a.rotation_euler.y=rot
  for p in a.data.polygons:p.use_smooth=True
  return a
 def box(x,y,z,w,d,h,c,r=.006,name='Trim'):
  b.ops.mesh.primitive_cube_add(size=1,location=(x,y,z))
  a=finish(b.context.object,c,name);a.scale=(w,d,h)
  b.ops.object.transform_apply(location=False,rotation=False,scale=True)
  if r:
   m=a.modifiers.new('Roundover','BEVEL');m.width=r;m.segments=1 if low else 3
   b.ops.object.modifier_apply(modifier=m.name)
  return a
 def rod(p,q,r,c,end=None,name='Binding'):
  v=Vector(q)-Vector(p)
  b.ops.mesh.primitive_cone_add(vertices=9 if low else 18,radius1=r,radius2=end if end is not None else r,
   depth=v.length,location=Vector(p)+v/2)
  a=finish(b.context.object,c,name)
  a.rotation_euler=v.to_track_quat('Z','Y').to_euler()
  return a
 def loft(rows,c,name,wave=0):
  # Rings follow the body's silhouette. Varying the brim height curls up both sides.
  n=22 if low else 48; pts=[]; faces=[]
  for j,(z,w,d,y) in enumerate(rows):
   for k in range(n):
    an=math.tau*k/n
    pts.append((math.cos(an)*w,y+math.sin(an)*d,z+wave*math.cos(2*an)*w/.21))
    if j:
     i=(j-1)*n+k; l=(j-1)*n+(k+1)%n
     faces.append((i,l,l+n,i+n))
  faces.extend([tuple(reversed(range(n))),tuple(range(len(pts)-n,len(pts)))])
  mesh=b.data.meshes.new(name);mesh.from_pydata(pts,[],faces);mesh.update()
  obj=b.data.objects.new(name,mesh);b.context.collection.objects.link(obj)
  for face in mesh.polygons:face.use_smooth=True
  return finish(obj,c,name)
 joint('suit',(0,0,.377))
 loft([(.325,.11,.068,0),(.34,.137,.094,0),(.368,.141,.102,0),(.401,.127,.095,0),(.46,.123,.092,0),(.528,.14,.101,0),(.586,.152,.091,0),(.607,.128,.078,0),(.636,.081,.068,0)],saffron,'Waxed field jacket')
 loft([(.385,.132,.102,0),(.407,.131,.101,0)],brown,'Belt')
 box(0,-.102,.396,.055,.014,.032,brass)
 box(0,-.1,.499,.011,.011,.169,ochre)
 for s in [-1,1]:
  box(s*.1,-.078,.538,.035,.043,.176,brown,.012,'Harness').rotation_euler.y=.2*s
  box(s*.095,-.101,.519,.037,.013,.022,brass)
  box(s*.077,-.083,.445,.056,.024,.054,sun)
  box(s*.077,-.098,.461,.058,.012,.017,ochre)
  rod((s*.092,-.084,.6),(s*.047,-.142,.493),.006,ink)
 box(0,-.125,.497,.134,.061,.083,charcoal,.011,'Film camera')
 box(0,-.134,.532,.136,.049,.015,steel)
 for y,r,c in [(-.159,.037,brown),(-.168,.033,steel),(-.18,.028,ink),(-.189,.019,teal)]:
  rod((0,y+.012,.492),(0,y-.003,.492),r,c)
 # Tailored jacket, lapels and contrast buttons.
 for q in (-1,1):
  for j in range(3):oval(.018*q,-.096,.465+j*.039,.007,.005,.007,brass,'Jacket snap')
  rod((.047*q,-.109,.564),(.094*q,-.072,.602),.008,cream,.004,'Collar piping')
 # Canvas pack with a rolled blanket, climbing rope, metal flask and mountain badge
 box(0,.111,.485,.237,.125,.263,brown,.036,'Leather back plate')
 box(0,.14,.489,.232,.132,.238,pine,.036,'Canvas pack')
 box(0,.178,.526,.235,.078,.115,teal,.032,'Storm flap')
 box(0,.196,.425,.184,.057,.085,tan,.019,'Field pouch')
 box(0,.223,.44,.18,.017,.039,'cd7435',.008)
 box(0,.233,.431,.023,.009,.017,brass)
 for s in (-1,1):
  box(s*.079,.216,.524,.021,.012,.112,brown)
  box(s*.079,.225,.494,.026,.008,.024,brass)
  box(s*.079,.23,.494,.012,.006,.011,brown,0)
  box(s*.07,.213,.577,.027,.019,.054,tan)
  box(s*.118,.136,.436,.054,.083,.102,teal,.018)
 rod((-.151,.155,.613),(.151,.155,.613),.043,cream,name='Bedroll')
 for s in (-1,1):
  for x,r,c in [(.086,.045,brown),(.145,.044,honey),(.152,.032,tan),(.158,.021,cream),(.161,.011,brown)]:
   rod((s*(x-.009),.155,.613),(s*(x+.003),.155,.613),r,c)
 rod((.126,.133,.476),(.126,.133,.544),.031,steel,.03,'Thermos')
 rod((.126,.133,.54),(.126,.133,.56),.023,ink)
 rod((-.135,.15,.401),(-.135,.15,.559),.023,cream,name='Map')
 rod((-.135,.15,.516),(-.135,.15,.542),.024,scarf)
 rod((0,.21,.536),(0,.221,.536),.041,cream)
 rod((0,.221,.536),(0,.224,.536),.034,ink)
 for s in (-1,1):
  oval(s*.011,.227,.537,.008,.004,.019,'a6ca70','Leaf',s*.65)
 rod((0,.227,.517),(0,.227,.539),.0025,cream)
 oval(0,0,.617,.134,.115,.054,scarf,'Scarf')
 oval(0,-.008,.642,.122,.108,.036,coral)
 oval(-.088,-.096,.594,.031,.021,.068,scarf,'Knot',.4)
 for sign in (-1,1):
  # Brass keepers with doubled stitching, lash points and little pack straps.
  x=.079*sign
  for d in (-1,1):
   box(x,.225,.497+d*.015,.035,.009,.005,brass,.002,'Pack buckle')
   box(x+d*.015,.225,.497,.005,.009,.03,brass,.002,'Pack buckle')
  for j in range(5 if low else 9):
   rod((x,.225,.518+j*.007),(x,.225,.522+j*.007),.0017,honey,name='Flax stitch')
  if not low:
   for v in range(2):
    for j in range(16):
     a=math.tau*j/16
     def ring(d):return (sign*(.114+.012*v),.155+.044*math.sin(d),.613+.044*math.cos(d))
     rod(ring(a),ring(a+.4),.0031,tan,name='Bedroll cord')
 joint('helmet',(0,0,.646),'suit')
 oval(0,.016,.789,.157,.144,.166,hair,'Hair',big=True)
 oval(0,-.031,.775,.144,.139,.147,skin,'Face',big=True)
 for s in (-1,1):
  oval(.134*s,-.019,.757,.025,.026,.04,skin,'Ear')
  oval(.057*s,-.155,.775,.013,.01,.021,charcoal,'Eye')
  oval(.057*s-.003,-.164,.782,.004,.003,.005,cream)
  oval(.058*s,-.149,.81,.027,.008,.007,hair,'Brow',s*.13)
  oval(.081*s,-.137,.738,.023,.007,.01,'d66b50')
  oval(.128*s,-.063,.818,.023,.038,.074,hair,'Temple',s*.15)
  for i in range(3):
   oval(s*(.024+i*.044),.101-i*.009,.743,.053,.045,.073-i*.008,'422626','Lock',-.23*s)
  for i in range(2):
   oval(s*(.045+.052*i),-.118+i*.024,.861,.038,.034,.046,hair,'Fringe',s*.6)
 oval(0,-.167,.747,.014,.012,.012,'bd6946')
 for s in (-1,1):rod((0,-.159,.718),(.022*s,-.156,.723),.0035,brown)
 loft([(.846,.167,.16,0),(.84,.221,.212,-.006),(.85,.227,.216,-.006),(.862,.164,.157,0)],straw,'Broad curled brim',.016)
 loft([(.838,.222,.212,-.006),(.843,.228,.218,-.006)],tan,'Bound brim',.016)
 loft([(.85,.162,.155,0),(.905,.154,.148,0),(.955,.14,.132,0),(.974,.109,.109,0),(.981,.06,.07,0),(.974,.02,.04,0)],'e0a449','Ranger hat')
 loft([(.854,.165,.158,0),(.891,.159,.154,0)],brown,'Hat band')
 for s in (-1,1):
  rod((.14*s,.035,.918),(.154*s,.038,.918),.009,brass)
  rod((.14*s,-.006,.918),(.154*s,-.006,.918),.009,brass)
 box(0,-.158,.89,.099,.043,.059,ink,.013,'Headlamp')
 rod((0,-.176,.892),(0,-.186,.892),.027,brass)
 rod((0,-.185,.892),(0,-.19,.892),.021,'ffffd3')
 oval(.147,.074,.929,.023,.009,.066,pine,'Feather',.35)
 oval(.163,.055,.925,.015,.009,.052,coral,'Feather',.66)
 # The sewn edge follows the brim curl at both LODs.
 for z,w,h,c in [(.867,.167,.159,'a26837'),(.884,.165,.158,'cb9658')]:
  loft([(z,w,h,0),(z+.004,w,h,0)],c,'Bound leather band')
 if not low:
  for j in range(40):
   a=math.tau*j/40
   def brim(d):return (.211*math.cos(d),.205*math.sin(d)-.006,.852+.016*math.cos(2*d))
   rod(brim(a),brim(a+.085),.0023,cream,name='Stitched rim')
  for i in range(8):
   oval(-.116+i*.033,.11-.021*abs(i-3.5),.728+.011*math.sin(i),.031,.041,.042,hair,'Curl',-.48)
 for i in (-1,1):
  x=.066*i; s=str(i)
  joint('leg'+s,(x,0,.366),'suit')
  oval(x,0,.289,.064,.069,.114,'2b5050','Hiking trousers')
  box(x*1.67,.001,.276,.035,.09,.078,'3f6760',.014,'Cargo')
  joint('shin'+s,(x,0,.208),'leg'+s)
  oval(x,0,.177,.055,.057,.079,'244745')
  oval(x,-.039,.21,.051,.028,.044,'365e57')
  rod((x,0,.099),(x,0,.154),.049,cream)
  rod((x,0,.13),(x,0,.145),.052,coral)
  joint('foot'+s,(x,0,.086),'shin'+s)
  box(x,-.019,.023,.119,.17,.043,charcoal,.016,'Tread')
  box(x,-.019,.042,.12,.169,.017,'bd7947')
  box(x,-.019,.064,.113,.166,.059,tan,.023,'Hiking boot')
  box(x,.012,.087,.113,.11,.063,brown,.017)
  box(x,0,.113,.116,.108,.022,'764025')
  for y in [-.046,-.066]: box(x,y,.094,.059,.009,.006,cream,.002)
  if not low:
   for k in range(5):box(x,-.083+.032*k,.009,.108,.018,.013,'111d21',.003)
  x=.15*i
  joint('arm'+s,(x,0,.565),'suit')
  oval(x*1.05,0,.51,.053,.065,.105,sun,'Sleeve',-.16*i)
  oval(x*1.34,0,.532,.013,.036,.037,pine,'Patch')
  oval(x*1.4,-.001,.534,.008,.021,.018,cream)
  joint('forearm'+s,(x*1.1,0,.441),'arm'+s)
  oval(x*1.1,0,.398,.049,.053,.079,saffron)
  rod((x*1.1,0,.346),(x*1.1,0,.373),.051,ochre)
  oval(x*1.1,-.005,.321,.042,.046,.052,brown,'Glove')
  oval(x*1.04,-.044,.33,.02,.023,.03,tan,'Thumb')
  if not low:
   for k in range(3):oval(x*1.1,-.027+k*.021,.295,.033,.014,.021,'764025')
 b.context.view_layer.update()
 def cv(v):return [round(x*1000) for x in (v[0],v[2],-v[1])]
 data={}
 for k,v in groups.items():
  points=[];faces=[];colors=[]
  for a in v:
   n=len(points)//3
   for vert in a.data.vertices:points.extend(cv(a.matrix_world@vert.co-pivots[k]))
   a.data.calc_loop_triangles()
   for tri in a.data.loop_triangles:faces.extend(i+n for i in tri.vertices)
   colors.extend([len(a.data.vertices),int(a.data.materials[0].name,16)])
  data[k]=[cv(pivots[k]),points,faces,colors]
 (root/('mobile.js' if low else 'desktop.js')).write_text('window.RangerMesh='+json.dumps(data,separators=(',',':'))+';')
 if low: continue
 b.ops.object.armature_add(enter_editmode=True)
 rig=b.context.object; rig.name='Naturalist'; arm=rig.data; arm.edit_bones.remove(arm.edit_bones[0])
 for k,v in pivots.items():
  bone=arm.edit_bones.new(k);bone.head=v
  child=next((p for n,p in pivots.items() if parents[n]==k),None)
  bone.tail=child if child is not None else v+Vector((0,0,.24) if k=='helmet' else (0,-.08,-.06))
  if parents[k]:bone.parent=arm.edit_bones[parents[k]]
 b.ops.object.mode_set(mode='OBJECT')
 for k,v in groups.items():
  coll=b.data.collections.new(k);b.context.scene.collection.children.link(coll)
  for obj in v:
   for other in list(obj.users_collection):other.objects.unlink(obj)
   coll.objects.link(obj)
   world=obj.matrix_world.copy();obj.parent=rig;obj.parent_type='BONE';obj.parent_bone=k;obj.matrix_world=world
 b.context.view_layer.update()
 b.context.preferences.filepaths.save_version=0
 b.ops.wm.save_as_mainfile(filepath=str(root/'Ranger.blend'),compress=True)
