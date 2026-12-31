"""Rebuild the portable PC page and optionally the separate offline mini tool."""
import base64,json,re,sys,shutil,zipfile
from pathlib import Path
S=Path(__file__).resolve().parent
R=S.parent
def read(p):return (S/p).read_text(encoding='utf-8')
def build(pc):
 html=read('shell.html').replace('玻璃方舟','养一缸世界').replace('GLASS ARK','A WORLD IN A TANK').replace('方舟栖境 2.1','溪谷寻踪 3.7').replace('V2.1.0 · 方舟栖境','3.7 · 溪谷寻踪')
 html=html.replace('<button id="prev21"', '<button id="trailLaunch" aria-label="入缸探险">入缸探险</button><button id="prev21"')
 js=read('engine.js')
 extras=read('habitat40.js')+read('natural.js')+read('understory.js')+read('swimming.js')+read('river.js')+read('river-view.js')+read('river-panel.js')+read('wildlife.js')+read('camp.js')+read('camp-art.js')+read('camp-ui.js')+read('companions.js')+read('residents.js')+read('ride-art.js')+read('ride-ui.js')+read('fieldwork.js')+read('field-art.js')+read('field-ui.js')+read('trail.js')
 css=read('base.css')+read('trail.css')+read('river.css')+read('camp.css')+read('ride.css')+read('field.css')+read('refresh40.css')
 model=read('art/desktop.js' if pc else 'art/mobile.js')
 # isolate extensions from the bundled engine and keep the old scene lifecycle
 if pc:
  js=js.replace('/* STORAGE */ TC()', 'desktopStorage()').replace('const Ls = null;', 'const Ls = window.arkDesktop || null; window.saveNow=()=>wr(true);').replace('window.arkDesktop && Te &&','Te &&').replace('var Wo = 30;', 'var Wo = 60;').replace('return t === "high" ? "mid" : t;', 'return t;').replace('return "low";\n              })(),','return Ic ? "low":"high";\n              })(),').replace('high: { pr: 1.5, shadow: 1024','high: { pr: 2, shadow: 2048').replace('Math.min($i.pr, 1.5)','Math.min($i.pr, 2)').replace('Si === "low" ? 1e6 : 2e6','Si === "low" ? 2e6 : Si==="high"?8.4e6:4e6').replace('powerPreference: "default"', 'powerPreference:"high-performance"').replace('In.setProperty("--xhs-top-inset", "48px")','In.setProperty("--xhs-top-inset", "0px")')
  js=js.replace('更新小红书和系统','更新显卡驱动').replace('小工具的存储空间','本地存储空间').replace('小工具存储空间','本地存储空间')
  html=html.replace('本机小红书中','当前设备上').replace('退出小工具','关闭窗口').replace('小工具','游戏')
  html=html.replace('溪谷寻踪 3.7','林间同行 4.0').replace('3.7 · 溪谷寻踪','4.0 · 林间同行')
  model+="\n"+read('art/ranger-ao.js')+'\n'+read('art/face-uv.js')
  scans={p.stem:'data:image/webp;base64,'+base64.b64encode(p.read_bytes()).decode() for p in sorted((S/'pbr').glob('*.webp'))}
  extras='const scans38='+json.dumps(scans,separators=(',',':'))+';\n'+read('canopy.js')+read('field-palette.js')+read('wild39.js')+extras+read('desktop-storage.js')
  credit='<section class="support30"><strong>一起养大这个世界</strong><p>计划登陆 Steam、TapTap 等平台，具体时间待定。社区版会继续开放源码。量力而行，来 GitHub 点颗星、反馈一次体验，也是在支持开发。</p><a href="https://github.com/MingoZhou/glass-ark" target="_blank" rel="noopener noreferrer">GitHub · 开源与赞助 ↗</a></section>'
  html=html.replace('</footer><div class="rewardRow21"', '</footer>'+credit+'<div class="rewardRow21"').replace('<button class="btn" id="resetBtn"',credit+'<button class="btn" id="resetBtn"')
  css+='#homeShareBtn,#xhsNoteBtn,#rankOpen,[data-postnote]{display:none!important}'
  js=js.replace('分享 · 第 ', '预览 · 第 ')
  code=model+'\n;(function(){\n'+extras+'\n'+js+'\n})();'
  html=html.replace('<link rel="stylesheet" href="./style.css">','<style>'+css+'</style>').replace('<script defer src="./game.js"></script>','')
  # Single file runs without a server and cannot taint WebGL canvas via file://.
  art={'./'+str(p.relative_to(S).as_posix()):'data:image/webp;base64,'+base64.b64encode(p.read_bytes()).decode() for folder in ['images','assets'] for p in (S/folder).glob('*.webp')}
  for k,v in art.items():code=code.replace('"'+k+'"','"'+v+'"')
  html=re.sub('src="\\./(?:images|assets)/[^"]+" data-art=', 'data-art=',html)
  html=html.replace('src="./images/hero-tank.webp"','src="'+art['./images/hero-tank.webp']+'"')
  page='<script>'+code.replace('</script','<\\/script')+'</script>'
  if '</body>' in html:html=html.replace('</body>',page+'</body>')
  else:html+=page
  (R/'index.html').write_text(html,encoding='utf-8')
 else:
  import subprocess
  out=Path(sys.argv[1]).resolve();out.mkdir(exist_ok=True,parents=True)
  for folder in ['images','assets']:shutil.copytree(S/folder,out/folder,dirs_exist_ok=True)
  shutil.copyfile(S/'mobile'/'grove.webp',out/'assets'/'grove.webp')
  (out/'index.html').write_text(html,encoding='utf-8')
  (out/'style.css').write_text(css,encoding='utf-8')
  code=model+'\n;(function(){\n'+extras+'\n'+js+'\n})();'
  subprocess.run(['esbuild','--target=es2017,chrome61','--minify','--legal-comments=inline','--charset=utf8'],stdout=(out/'game.js').open('wb'),input=code.encode(),check=True)
build(True)
if len(sys.argv)>1:build(False)
