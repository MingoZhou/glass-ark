const fs=require('node:fs'),path=require('node:path');
const out=path.join(__dirname,'game');
fs.mkdirSync(out,{recursive:true});
for(const [src,dest] of [['index.html','index.html'],['vendor/three/LICENSE','THREE-LICENSE'],['LICENSE','LICENSE']])
  fs.copyFileSync(path.join(__dirname,'..',src),path.join(out,dest));
