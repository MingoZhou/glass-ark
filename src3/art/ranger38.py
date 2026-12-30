"""Rebuild the rigged field naturalist with Blender 4.3.
Run blender -b -t 3 -P src3/art/ranger38.py. Blender -Y is game +Z.
PC export. Meshes grouped by bone with local offsets in millimetres.
"""
from pathlib import Path
import bpy as b, math, json
from mathutils import Vector
root=Path(__file__).resolve().parent
for low in (False,):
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
 from math import sin,cos,tau,exp
 def surface(rows,c,name):
  n=len(rows[0]);pts=[tuple(Vector(p)*.001) for row in rows for p in row]
  faces=[]
  for j in range(len(rows)-1):
   for i in range(n):
    a=j*n+i;b0=j*n+(i+1)%n;faces.append((a,b0,b0+n,a+n))
  faces.extend([tuple(reversed(range(n))),tuple(range(len(pts)-n,len(pts)))])
  mesh=b.data.meshes.new(name);mesh.from_pydata(pts,[],faces);mesh.update()
  obj=b.data.objects.new(name,mesh);b.context.collection.objects.link(obj)
  for face in mesh.polygons:face.use_smooth=True
  return finish(obj,c,name)
 def shell(rows,c,name='Canvas',x=0,n=24,warp=None):
  rings=[]
  for j,(z,w,d,y,*off) in enumerate(rows):
   row=[]
   for i in range(n):
    a=tau*i/n;p=((off[0] if off else x)+w*cos(a),y+d*sin(a),z)
    row.append(warp(*p,a,j) if warp else p)
   rings.append(row)
  return surface(rings,c,name)
 def tube(path,r,c,name='Piping',n=8):
  pts=list(map(Vector,path));rings=[];u=None
  for j,p in enumerate(pts):
   axis=(pts[min(j+1,len(pts)-1)]-pts[max(j-1,0)]).normalized()
   u=axis.orthogonal().normalized() if u is None else (u-axis*axis.dot(u)).normalized()
   v=axis.cross(u);s=r[j] if isinstance(r,list) else r
   rings.append([p+s*(cos(i*tau/n)*u+sin(i*tau/n)*v) for i in range(n)])
  return surface(rings,c,name)
 def ball(x,y,z,w,d,h,c,rot=0):
  return oval(x*.001,y*.001,z*.001,w*.001,d*.001,h*.001,c,rot=rot)
 def tab(x,y,z,w,d,h,c,r=3):
  return box(x*.001,y*.001,z*.001,w*.001,d*.001,h*.001,c,r*.001)
 def fold(x,y,z,a,j):
  k=sin(5*a+j*.64)+.6*cos(9*a-j*.94)
  return x+1.6*k*cos(a),y+2*k*sin(a),z+2.6*cos(3*a+j*.56)
 skin='d18d70';hair='34231d';lip='994e40';brow='42291f'
 coat='9c8351';trim='625737';edging='c1a871';strap='593a2a';leather='875336'
 pants='424b41';panel='535b4c';sole='272425';brass='c69555';roll='526660'
 joint('suit',(0,0,.482))
 shell([(442,68,53,3),(454,92,60,4),(501,89,57,0),(531,74,49,0)],pants,'Pelvis')
 shell([(487,92,67,0),(492,99,70,0),(510,95,66,0),(537,85,57,0),(554,89,62,0),(592,81,60,-2),(608,89,65,1),(669,101,69,0),(703,107,68,-3),(742,117,55,2),(765,94,46,0),(780,55,41,0)],coat,warp=fold,n=36)
 shell([(510,98,69,0),(514,99,70,0),(541,94,66,0),(544,89,63,0)],strap,'Hip belt')
 tab(0,-69,528,42,8,28,brass);tab(0,-74,528,34,5,19,strap)
 tube([(0,-66,542),(0,-63,585),(0,-72,696),(0,-55,754)],3,trim)
 shell([(748,39,38,2),(800,36,35,1),(849,40,39,3)],'ae6d4f','Neck')
 # A shaped pack sits between the shoulder straps and a tied rain sheet.
 tab(0,86,639,168,97,209,'474b36',29);tab(0,128,619,144,65,148,'767348',21)
 tab(0,148,664,148,40,69,trim,17);tab(0,168,643,106,7,5,edging)
 tab(0,161,590,71,17,50,leather,9);tab(0,171,594,56,4,3,brass)
 tube([(-112,106,737),(-102,106,737),(0,106,737),(102,106,737),(112,106,737)],[32,38,36,38,32],roll,'Rolled rain cape',28)
 for s in (-1,1):
  for r in (13,22,30):
   tube([(112*s,106+r*cos(i*.25),737+r*sin(i*.25)) for i in range(27)],1.6,'818878',n=5)
  for x in (65,):
   tube([(x*s,106,737),((x+16)*s,106,737)],39,strap,n=24)
  tab(s*49,163,619,16,16,136,strap)
  tab(s*49,173,635,22,6,20,brass);tab(s*49,177,635,14,3,12,strap)
  tab(s*91,95,590,39,57,92,leather,12)
  tab(s*47,-64,658,58,20,67,'918051',7);tab(s*47,-77,679,60,6,22,trim)
  ball(s*47,-81,676,4,2,4,brass)
  path=[(s*x,y,z) for x,y,z in [(72,78,695),(76,45,749),(79,9,768),(78,-27,759),(74,-54,725),(73,-65,678),(82,-48,615),(84,-30,543)]]
  tube(path,13,strap,'Harness',12)
  tube([(x-s*4,y-11,z+5) for x,y,z in path],1.8,edging)
  tab(s*73,-77,697,27,7,19,brass);tab(s*73,-81,697,21,4,12,strap)
  tab(s*88,-39,519,43,48,57,leather,8)
  tube([(s*53,-44,771),(s*52,-79,710),(s*34,-86,621)],3,sole)
 tab(0,-89,614,89,33,55,'232927',7);tab(0,-90,638,86,34,10,'777d6d')
 for y,r,c in [(-103,25,sole),(-116,21,'676459'),(-120,17,'162326'),(-124,12,'295056')]:
  tube([(0,y,614),(0,y-6,614)],r,c,n=24)
 shell([(734,47,60,-8),(749,61,62,-5),(762,66,58,-2),(774,63,56,-3),(790,58,49,1),(796,49,46,2)],'983d27','Neckerchief',warp=fold)
 tube([(-52,-27,783),(-28,-54,772),(6,-62,767),(38,-52,760),(56,-28,756)],6,'b45936')
 tube([(42,-50,766),(36,-65,742),(49,-73,710),(51,-80,695)],[10,15,11,1],'8a3426')
 joint('helmet',(0,0,.815),'suit')
 # Jaw, cheeks, orbital recess, bridge and tip are one continuous surface.
 def face(x,y,z,a,j):
  if y>-12:return x,y,z
  def bump(x0,z0,w,h):return exp(-((abs(x)-x0)/w)**2-((z-z0)/h)**2)
  f= -sin(a)
  return x,y-f*(7*bump(31,871,22,15)+6*bump(23,907,22,8)-4*bump(25,893,18,10)+12*bump(0,882,9,22)+15*bump(0,868,10,7)+3*bump(0,848,25,9)),z
 shell([(811,10,12,-34),(814,23,24,-29),(822,35,36,-20),(833,45,48,-9),(850,53,59,0),(861,58,63,2),(866,60,65,3),(870,61,66,3),(877,63,67,4),(886,63,68,5),(893,63,69,5),(899,64,70,6),(907,66,71,6),(921,67,72,7),(943,67,69,8),(964,57,60,8),(980,36,42,6),(985,9,9,6)],skin,'Portrait',n=80,warp=face)
 for s in (-1,1):
  ball(61*s,-1,872,10,11,20,skin,s*.13);ball(66*s,-9,873,4,4,11,'aa654b')
  ball(9*s,-70,865,6,5,4,'bf7858');ball(8*s,-74,863,3,2,1.4,'6b392e')
  # Almond eye corners recede around the cheek.
  eye=ball(25*s,-56.5,892,13.5,4.8,5.8,'ead5b6');eye.rotation_euler.z=.34*s
  ball(23*s,-61,892,5.4,2,5.5,'553427');ball(23*s,-62.5,892,3.6,1.2,4,sole)
  ball(23*s-1.7,-63.8,894,1,.6,1,'fffada')
  tube([(12*s,-62,891),(18*s,-63,896),(25*s,-62,898),(32*s,-59,897),(42*s,-52,893)],[.7,1.6,2,1.9,.3],brow)
  tube([(10*s,-68,906),(21*s,-68,910),(32*s,-64,911),(44*s,-55,907)],[1.6,3.5,3,.3],brow)
  for k in range(4):
   tube([(s*(48+4*k),-37+10*k,936),(s*(56+3*k),-32+10*k,912),(s*(60+2*k),-21+9*k,888-4*k),(s*(61+2*k),-12+9*k,865-4*k)],[11,10,6,.6],hair if k%2 else brow)
 tube([(-21,-56,850),(-12,-60,847),(0,-62,845),(12,-60,847),(21,-56,850)],[.3,2,3,2,.3],'bd7057')
 tube([(-21,-56,850),(-12,-62,849),(-5,-63,850),(0,-64,849),(5,-63,850),(12,-62,849),(21,-56,850)],[.3,1.6,2,1.3,2,1.6,.3],lip)
 shell([(826,32,26,37),(848,57,43,36),(886,65,52,33),(923,72,69,14),(953,71,72,8),(988,37,47,8)],hair,'Hair')
 for i in range(-8,9):
  a=i*.175;u=sin(a);v=cos(a)
  tube([(59*u,8+70*v,944),(63*u,25+56*v,898),(59*u-6,31+48*v,855),(51*u-10,36+39*v,808+7*cos(i))],[12,11,9,.4],['473025',hair,'3d281e'][i%3])
 for i in range(6):
  x=-48+i*10
  tube([(x+40,-55,957),(x+12,-64,932),(x-3,-63+abs(x)*.23,918+2*i),(x-8,-58+abs(x)*.25,907+3*i)],[7,9,6,.2],brow if i%2 else hair)
 def brim(x,y,z,a,j):
  return x,y,z+(.055*x*cos(a)+.035*y+2*sin(3*a))*((x*x+y*y)/9400)
 shell([(927,72,83,3),(928,119,129,5),(930,125,137,4),(934,124,136,4),(936,80,88,5)],'aa905d','Bush hat',n=60,warp=brim)
 shell([(929,125,137,4),(932,126,138,4),(934,124,136,4)],trim,'Bound edge',n=60,warp=brim)
 shell([(931,84,91,5),(944,84,93,4),(978,78,86,7),(994,74,81,6),(1000,67,75,7),(1001,57,64,6),(992,43,56,6)],'998358','Crown',n=44,warp=fold)
 shell([(939,86,96,4),(957,85,94,4)],strap,'Hat band',n=48)
 for s in [-1,1]:
  for y in (-18,2):
   ball(78*s,y,973,3,6,6,brass);ball(80*s,y,973,2,4,4,sole)
 tab(0,-91,955,54,24,35,'343933',7)
 for y,r,c in [(-101,15,brass),(-106,12,sole),(-109,10,'d7d8be')]:tube([(0,y,955),(0,y-4,955)],r,c,n=20)
 for i in (-1,1):
  s=str(i);x=i*54
  joint('leg'+s,(x*.001,0,.474),'suit')
  shell([(249,35,37,0),(263,41,41,0),(281,39,42,0),(302,44,42,0),(321,40,43,1),(356,45,47,3),(422,50,55,0),(470,48,53,1),(492,35,40,0)],pants,'Trousers',x,warp=fold)
  tab(97*i,1,379,20,71,90,panel,9);tab(106*i,1,406,10,73,27,pants)
  tube([(x+i*28,-33,304),(x,-45,299),(x-i*26,-32,301)],2,panel)
  joint('shin'+s,(x*.001,0,.259),'leg'+s)
  shell([(105,30,31,0),(128,37,36,0),(145,35,40,2),(155,39,42,2),(170,36,39,2),(205,39,44,5),(237,36,38,2),(255,39,40,0),(275,36,37,-2)],pants,'Calf',x,warp=fold)
  shell([(85,37,44,1),(102,40,46,1),(119,41,46,1),(129,39,43,0)],leather,'Gaiter',x)
  joint('foot'+s,(x*.001,0,.08),'shin'+s)
  shell([(3,39,78,-29),(8,44,86,-29),(20,44,87,-29),(24,42,85,-29)],sole,'Outsole',x)
  shell([(22,42,85,-29),(32,43,86,-29),(49,40,80,-27),(59,38,69,-20),(77,37,55,-9),(104,37,44,1)],strap,'Boot',x)
  for y in range(-92,46,22):tab(x,y,4,60 if y<-70 or y>22 else 78,12,8,sole)
  for z,y in [(59,-83),(68,-72),(77,-62),(86,-54),(95,-48)]:
   tube([(x-23,y+11,z),(x,y-4,z),(x+23,y+11,z)],2.6,edging)
  joint('arm'+s,(i*.119,0,.738),'suit')
  shell([(565,30,34,0,i*138),(585,36,36,1,i*138),(602,39,42,0,i*135),(615,33,38,0,i*132),(667,37,40,0,i*127),(708,40,44,0,i*119),(737,39,42,0,i*115),(754,29,32,0,i*112),(761,12,12,0,i*108)],coat,'Jacket',warp=fold)
  ball(158*i,0,700,5,23,26,'384338');ball(162*i,0,701,3,15,17,edging)
  shell([(554,37,39,1),(560,39,41,1),(568,41,41,1),(579,39,40,1),(586,40,41,1),(592,37,38,1)],'8c7343','Rolled elbow',i*138,warp=fold)
  tube([(i*170,0,588),(i*176,0,568),(i*171,0,545)],6,trim)
  ball(i*178,0,565,2,4,4,brass)
  joint('forearm'+s,(i*.138,0,.579),'arm'+s)
  x=i*138
  shell([(441,26,29,0),(458,31,31,0),(474,30,30,0),(487,34,30,1),(503,30,33,0),(544,36,38,0),(570,34,34,0),(594,30,31,1)],coat,'Forearm',x,warp=fold)
  shell([(427,27,30,0),(431,31,33,0),(450,33,35,0),(454,32,34,0)],trim,'Cuff',x)
  ball(x,0,410,22,29,38,strap)
  for k in range(4):
   y=k*12-18
   tube([(x,y,403),(x,y,381),(x-i*9,y,365+3*k),(x-i*17,y-1,369+2*k)],[8,7,6,3],leather)
  tube([(x,-18,420),(x,-31,406),(x-i*13,-32,389)],[11,10,6],leather)
 b.context.view_layer.update()
 # Bake short-range contact occlusion in the bind pose. Keep it separate
 # from the colour atlas so details can be recoloured without rebaking.
 import base64
 from mathutils.bvhtree import BVHTree
 verts=[];norms=[];tris=[]
 for parts in groups.values():
  for obj in parts:
   wm=obj.matrix_world
   normal=wm.to_3x3().inverted().transposed()
   offset=len(verts)
   verts.extend(wm@v.co for v in obj.data.vertices)
   norms.extend((normal@v.normal).normalized() for v in obj.data.vertices)
   tris.extend(tuple(offset+i for i in f.vertices) for f in obj.data.polygons)
 tree=BVHTree.FromPolygons(verts,tris)
 rays=[]
 for i in range(40):
  z=(i+.5)/40;rho=math.sqrt(1-z*z);a=i*2.399963
  rays.append((rho*cos(a),rho*sin(a),z))
 def occlusion(p,n):
  if n.length<.1:return 255
  u=n.orthogonal().normalized();v=n.cross(u)
  blocked=0.;start=p+n*.00065
  for x,y,z in rays:
   dist=tree.ray_cast(start,u*x+v*y+n*z,.082)[3]
   if dist is not None:blocked+=z*(1.-dist/.082)
  return round(255*max(.28,1.-blocked*.041))
 bake=bytes(occlusion(p,n) for p,n in zip(verts,norms))
 (root/'ranger-ao.js').write_text('window.RangerShade38="'+base64.b64encode(bake).decode()+'";')
 def cv(v):return [round(x*1000,1) for x in (v[0],v[2],-v[1])]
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
 (root/'desktop.js').write_text('window.RangerMesh='+json.dumps(data,separators=(',',':'))+';')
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
 b.ops.wm.save_as_mainfile(filepath=str(root/'Ranger38.blend'),compress=True)
