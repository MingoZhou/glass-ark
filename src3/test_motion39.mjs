// Uses the same Three.js revision as the client. No renderer or npm install.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const read=path=>readFileSync(new URL(path,import.meta.url))
const T=await import('data:text/javascript;base64,'+read('../vendor/three/build/three.module.js').toString('base64'))
const api={}
runInNewContext(read('wild39.js').toString(),api)
const parent=new T.Group(), source=new T.Mesh(new T.CylinderGeometry(.02,.03,.22,8,14))
parent.add(source)
const {mesh,legs:[leg]}=api.rig39(T,source,[[[0,0,0],[.06,-.05,.04],[.02,-.11,.06],1]],'Probe')
assert.ok(mesh.isSkinnedMesh)
assert.equal(mesh.skeleton.bones.length,3)
assert.equal(parent.children.length,1)
const w=mesh.geometry.attributes.skinWeight
for(let i=0;i<w.count;i++){
  const a=new T.Vector4().fromBufferAttribute(w,i).toArray()
  assert.ok(a.every(n=>n>=0)&&Math.abs(a.reduce((a,b)=>a+b)-1)<1e-6)
}
const tip=()=>leg.foot.getWorldPosition(new T.Vector3())
const length=leg.u.length()+leg.v.length()
for(let i=0;i<180;i++){
  const phi=i*Math.PI/90
  const goal=new T.Vector3(.05*Math.sin(phi),-.105,.06*Math.cos(phi))
  api.solve39(T,leg,goal)
  assert.ok(tip().distanceTo(goal)<1e-6)
}
api.solve39(T,leg,new T.Vector3(0,-3,0))
assert.ok(tip().length()<=length)
parent.position.y=.115
const step=phase=>api.stride39(T,leg,()=>0,phase,.04,1,.03,1,0,1)
step(.2)
const start=tip()
parent.position.x=.004
step(.6)
assert.ok(start.distanceTo(tip())<1e-6)
step(4.9)
assert.ok(tip().y>start.y+.02)
console.log('3.9 skin weights, 180 IK targets, reach clamp, planted stance and toe lift passed.')
