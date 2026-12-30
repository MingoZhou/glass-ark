// Original vector character art for the public PC edition. The chart fits
// the 185 mm face loft in art/ranger39.py. Draw once per game, not per frame.
function fieldPalette39(T){
 const c=document.createElement('canvas'),g=c.getContext('2d');
 c.width=832;c.height=1024;g.scale(2,2);g.translate(208,0);
 let seed=86;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const wash=(x,y,w,h,color)=>{
   g.save();g.translate(x,y);g.scale(w,h);
   const bloom=g.createRadialGradient(0,0,0,0,0,1);
   bloom.addColorStop(0,color);bloom.addColorStop(1,color.slice(0,7)+'00');
   g.fillStyle=bloom;g.fillRect(-1,-1,2,2);g.restore()
 };
 const dot=(x,y,w,h,col)=>{
   g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fillStyle=col;g.fill()
 };
 const paint=(p,col,w=0)=>{
   const path=new Path2D(p);
   if(w){g.strokeStyle=col;g.lineWidth=w;g.stroke(path)}
   else {g.fillStyle=col;g.fill(path)}
 };
 g.fillStyle='#d6a17e';g.fillRect(-208,0,416,512);
 wash(0,260,182,288,'#ffdbb7c1');wash(0,469,80,45,'#ffe1c58a');
 wash(0,406,90,43,'#9b453685');wash(0,431,47,9,'#772a1c4f');
 for(const s of [-1,1]){
   g.save();g.scale(s,1);
   wash(91,270,100,55,'#753e34a9');
   wash(91,255,83,24,'#84483cb5');
   wash(107,331,70,54,'#df695768');
   wash(31,250,26,63,'#a8564060');
   wash(89,218,83,21,'#71372b6b');
   paint('M31 229 Q62 203 111 209 Q133 212 151 225 Q123 215 105 217 Q57 221 31 229','#442d26');
   for(let j=0;j<65;j++){
     const x=34+rand()*107,y=216+.0027*(x-97)**2+6*rand();
     paint('M'+x+' '+y+' q4 -6 14 '+(-6+.085*(x-67)),'#532a218e',.76)
   }
   const lid='M42 276 C58 248 91 238 124 258 C105 278 76 275 42 276';
   wash(80,277,48,9,'#9b4d3e92');
   paint(lid,'#ead3bb');g.save();g.clip(new Path2D(lid));
   dot(81,262,19,18,'#241910');dot(81,262,16,16,'#503321');
   for(let j=0;j<70;j++){
     const ang=j*.09;dot(81+13*Math.cos(ang),262+13*Math.sin(ang),1,1+rand(),'#a4673975')
   }
   dot(81,261,10,11,'#181211');wash(80,250,64,18,'#120c0adb');
   dot(81-6*s,256,3.5,3.1,'#fff3e5ef');dot(81+7*s,268,1.7,1.4,'#fff1ce9d');g.restore();
   paint('M41 277 C58 246 91 236 124 255 L139 250 Q130 260 117 265 C93 244 63 248 41 277','#2c1914');
   paint('M45 270 Q74 228 117 248','#8747379a',1.8);
   paint('M43 276 Q93 280 122 262','#78372e8a',1.1);
   for(let j=0;j<12;j++){
     const x=100+j*2;
     paint('M'+x+' '+(250+.63*(x-100))+' q7 -1 10 -7','#311911b5',1.2)
   }
   wash(24,354,14,14,'#98482ec4');wash(20,359,15,6,'#6b3021d9');
   paint('M11 360 Q19 351 28 358 Q19 356 11 360','#5a2a22');
   wash(76,403,14,12,'#77352992');
   for(let j=0;j<52;j++)dot(rand()*119,293+rand()*47,.48+rand()*1.2,.59+rand(),j%4?'#9950324b':'#8b422f86');
   g.restore()
 }
 wash(0,339,21,13,'#ffdbb2af');wash(0,364,20,6,'#9b573f71');
 paint('M-76 402 C-34 404 -21 389 0 398 C22 390 35 404 76 402 Q0 427 -76 402','#9d503e');
 paint('M-76 402 Q0 418 76 402 Q0 455 -76 402','#ca715c');
 paint('M-76 402 Q0 415 76 402','#542422',2.2);
 wash(0,416,37,5,'#ffd3af80');
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 return tex
}
