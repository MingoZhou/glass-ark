"""Rebuild the rigged field naturalist with Blender 4.3.
Run blender -b -t 3 -P src3/art/ranger39.py. Blender -Y is game +Z.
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
 shell([(747,43,40,2),(783,35,35,4),(803,32,32,6),(815,32,34,6),(829,35,38,5),(844,39,41,4),(852,40,40,4)],'d59878','Neck')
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
 for s in [-1,1]:
  tube([(s*42,-36,797),(s*58,-42,782),(s*52,-58,763),(s*34,-68,719)],[4,15,12,.6],'705f3e','Field collar',12)
  tube([(s*48,-48,790),(s*59,-58,779),(s*49,-71,760),(s*34,-69,719)],[1,1.4,1.3,.55],'b2966d','Stitch')
  for j in range(16):
   z=549+9*j; y=-68-5*sin(j/16*math.pi)
   tab(2*s,y,z+2*s,3,3,4,brass,1)
  for j in range(6):
   x=s*(66-3*j);z=689-8*j
   tube([(x,-70,z),(x+1,-74,z-4)],.67,'d4be8d','Stitch',5)
 joint('helmet',(0,0,.815),'suit')
 # Parametric transverse sections. Facial coordinates measured on the supplied
 # front and profile views. The projection is baked into the head UV chart.
 import os
 def mix(a,b,t):return a+(b-a)*t
 def sat(t):return max(0,min(1,t))
 def smooth(t):
  t=sat(t);return t*t*(3-2*t)
 def interp(profile,z):
  for i in range(1,len(profile)):
   if z<=profile[i][0]:
    a,b0,c,d=profile[max(0,i-2)],profile[i-1],profile[i],profile[min(len(profile)-1,i+1)]
    t=sat((z-b0[0])/(c[0]-b0[0]));dt=c[0]-b0[0]
    return [mix(B,C,smooth(t))+dt*t*(1-t)*((1-t)*(C-A)/(c[0]-a[0])-t*(D-B)/(d[0]-b0[0])) for A,B,C,D in zip(a[1:],b0[1:],c[1:],d[1:])]
  return profile[-1][1:]
 # Z, half-width, front, occiput, facial projection half-width
 profile=[(810,3,-56,-48,22),(813,16,-62,-31,51),(819,25,-67,-14,87),(831,38,-69,18,123),(838,44,-68,31,137),
 (847,48,-68,48,151),(862,53,-68,63,166),(877,59,-67,74,175),(888,60,-65,80,177),
 (899,60,-64,83,177),(910,61,-67,85,179),(926,61,-68,87,178),(944,61,-64,84,178),
 (960,56,-55,78,162),(977,44,-37,60,135),(989,26,-16,43,81),(995,3,8,15,10)]
 def facial(a,z):
  w,front,back,hw=interp(profile,z)
  x=w*cos(a); q=max(0,-sin(a)); y=(back+front)/2+(back-front)/2*sin(a)
  # Widen the cheek plane, model orbits, brow ridge, nasal wings and lips.
  if q>0:
   def g(x0,z0,wx,h):return exp(-((abs(x)-x0)/wx)**2-((z-z0)/h)**2)
   y-=q*(8.7*g(34,874,21,39)+4.9*g(38,927,18,37)+4.2*g(16,852,16,16))
   y+=q*(3.2*g(24,900,18,10)-2.2*g(24,910,20,7)-2.9*g(25,899,12,5))
   y-=q*(10.4*g(0,886,8.4,19)+13.5*g(0,871,9.7,8.6)+6.2*g(9,867,4.9,5.3))
   y+=q*(1.2*g(6.5,865,2.6,2.1)-2.6*g(0,864,2.3,3.8)-1.1*g(3.1,857,1.7,6))
   y-=q*(3.3*g(4,850,14,4.3)+3.5*g(0,842,15,5.2)-1.4*g(19,846,3,3)+1.5*g(0,825,13,6))
  return (x,y,z)
 n=144
 rows=[]
 for j in range(101):
  z=810+min(j,78)*1.5+max(0,j-78)*68/22
  rows.append([facial(tau*i/n,z) for i in range(n)])
 head=surface(rows,'d7a589','Portrait • anatomical head')
 coords=[]
 # UV x follows the curvature of each cheek. The rear skull uses neutral skin.
 for vert in head.data.vertices:
  x,y,z=[c*1000 for c in vert.co];w,fr,bk,hw=interp(profile,z)
  coords.append((.5+x/w*.498,(z-810)/185))
 uv=head.data.uv_layers.new(name='Face')
 for loop in head.data.loops:uv.data[loop.index].uv=coords[loop.vertex_index]
 # The browser shader draws the public UV colors in field-palette.js.
 # Sweep locks around a fitted hairline. No intersecting ball-shaped cap.
 def strand(points,radii,c,name='Lock',seg=14,rad=7):
  data=[(j,*p,radii[j]) for j,p in enumerate(points)]
  path=[interp(data,(len(points)-1)*j/seg) for j in range(seg+1)]
  return tube([q[:3] for q in path],[q[3] for q in path],c,name,rad)
 def hairline(a):
  return 948-112*smooth((sin(a)+.94)/1.65)-4*cos(4*a+.66)+7*sin(2*a)**2
 rings=[]
 for j in range(30):
  ring=[]
  for i in range(100):
   a=tau*i/100;f=j/29;z=mix(hairline(a),996,f);x,y,_=facial(a,min(995,z))
   r=(1-f**6)*(.48+smooth(f*8))*(6+1.1*sin(a*23+7*f)+.41*sin(a*47-9*f))
   ring.append((x+r*cos(a),y+r*sin(a),z+6*f**2))
  rings.append(ring)
 surface(rings,'281c1b','Parted crown')
 # Layered swept part, two unequal temples, tapered tips and stray hairs.
 for s in [-1,1]:
  for j in range(16):
   f=j/15;k=8*f+1.2*sin(j*8);offset=(0 if s>0 else -9)
   c=['36221f','452b24','2f211e','54352b','34211c'][j%5]
   pts=[(-8+s*(f*2),-69+7*f,946+8*f),(-8+s*(15+3*f),-72+3*f,950+12*f),
    (s*27,-70+5*f,939+13*f+offset*.45),(s*45,-61+3*f,922+13*f+offset),
    (s*(53+3*f),-45,909+10*f+offset),(s*62,-28,895+9*f+offset),(s*61,-13,875+8*f+offset)]
   strand(pts,[.9,2.8,2.9,2.7,1.9,1,.14],c,'Sweep',22,6)
  for j in range(7):
   f=j/7
   strand([(-6,-68,946+3*f),(s*(19+7*f),-72,943+2*f),(s*(35+8*f),-68,916+12*f),(s*(49+6*f),-55,889+15*f),(s*(44+7*f),-51,870+7*f)],[.26,.38,.29,.19,.06],['372320','4c3029','634031'][j%3],'Fringe',18,5)
  # Fine locks break up the part and soften the edge against the temples.
  for j in range(18):
   f=j/17.0;v=sin(15*j+3*s);u=(4 if s==1 else -4);w=sin(j*.85)
   strand([(-9+s*(6*f),-69,945+3*v),(s*(19+7*f),-74-1.6*v,945-5*f+u+w),(s*(33+7*f),-70-2*f,928+13*w+u),(s*(44+6*f),-61,915+13*w+u),(s*(51+5*f),-42,890+15*v)],[.18,.32+.1*w,.28,.19,.03],['32201e','483028','57392e','724c37'][j%4],'Fine flyaway',22,4)
  ball(s*60,1,877,8,15,23,'bf8366')
  ball(s*65,-2,878,4,8,13,'975c48')
  strand([(s*62,-10,881),(s*66,-7,895),(s*66,8,894),(s*66,12,882),(s*65,7,865),(s*63,2,859)],[1,3,3,2.2,2,1],'daa181','Helix')
  strand([(s*69,-6,886),(s*69,2,886),(s*69,2,875),(s*67,-1,871)],[.5,1.4,1.8,.5],'d79474','Antihelix')
  for k in range(21):
   f=k/20; col=['241b1a','342423','2b1b18','3b2821','22191b'][k%5]
   pts=[(s*(1+1.5*f),-62+89*f,949+42*sin(f*1.94)),(s*(25+11*f),-63+63*f,950+32*sin(f*1.95)),(s*(48+10*f),-46+60*f,935+34*f),(s*(59+7*f),-23+52*f,913+34*f),(s*63,5+47*f,906+18*f),(s*48,60+13*f,893+18*f),(s*14,78,851)]
   strand(pts,[1.5,4,5,5.2,4,5,2],col,seg=21)
  for k in range(8):
   p=k*.53;cx=54+2*sin(6*p)
   strand([(s*41,-48,946),(s*cx,-43+p,916),(s*(57+p),-34,891),(s*(51+p),-41,871),(s*(47+1.5*p),-31,841-6*p),(s*(50+1.7*p),-17,831-8*p)],[1,1.34,.87,.62,.32,.06],['221412','392720','56372b'][k%3],'Temple wisp',19,5)
  for j in range(8):
   strand([(s*59,17,901+j*5),(s*60,39,873+j*5),(s*39,67,840+j*6),(s*7,85,843)],[3,5,5.7,2],['231713','342221','2e211c'][j%3])
 for j in range(23):
  a=j*2.4;r=16*math.sqrt((j+1)/23);x=r*cos(a);y=r*sin(a)
  strand([(x,68+y,863),(x,89+y,841),(x*1.5-4,104+y,803),(x*1.2-1,118+y,771),(x+13,139+y*.8,718+15*cos(a))],[4,5,7,5,.42],['1e1514','302021','432c24','291d19'][j%4],seg=18)
 tube([(0,87,846),(0,93,833)],23,'362521','Hair tie',24)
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
 faceUV=[]
 for k,v in groups.items():
  points=[];faces=[];colors=[]
  for a in v:
   if a==head:faceUV=[round(q*65535) for pair in coords for q in pair]
   n=len(points)//3
   for vert in a.data.vertices:points.extend(cv(a.matrix_world@vert.co-pivots[k]))
   a.data.calc_loop_triangles()
   for tri in a.data.loop_triangles:faces.extend(i+n for i in tri.vertices)
   colors.extend([len(a.data.vertices),int(a.data.materials[0].name,16)])
  data[k]=[cv(pivots[k]),points,faces,colors]
 (root/'face-uv.js').write_text('window.FaceUV39='+json.dumps(faceUV,separators=(',',':'))+';')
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
 b.ops.wm.save_as_mainfile(filepath=str(root/'Ranger40.blend'),compress=True)
