"""Check both products locally after building. Usage: python src3/test_build.py out/xhs"""
import base64, json, subprocess, sys, re, tempfile
from pathlib import Path
from html.parser import HTMLParser

src = Path(__file__).resolve().parent
root = src.parent
mobile = Path(sys.argv[1]) if len(sys.argv) > 1 else None

class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = set()
        self.duplicates = set()
        self.feed(path.read_text(encoding='utf8'))
    def handle_starttag(self, tag, attrs):
        fields = dict(attrs)
        if 'id' in fields:
            if fields['id'] in self.ids:
                self.duplicates.add(fields['id'])
            self.ids.add(fields['id'])

def check_model(platform):
    data = (src / 'art' / (platform + '.js')).read_text().split('=',1)[1].strip().rstrip(';')
    mesh = json.loads(data)
    assert {'helmet','suit'} | {part+side for side in ['-1','1'] for part in ['arm','forearm','leg','shin','foot']} <= mesh.keys()
    assert (len(mesh['helmet'][1]) < 6500) == (platform == 'mobile')
    count = 0
    for name,(joint,vertices,indices,colors) in mesh.items():
        assert len(joint)==3 and len(vertices)%3==len(indices)%3==0, name
        assert max(map(abs, vertices)) < 760, name
        if name.startswith("arm"): assert max(map(abs, vertices)) < 320, name
        assert min(indices)>=0 and max(indices)*3<len(vertices), name
        assert sum(colors[::2])*3==len(vertices), name
        count += len(indices)//3
    print(platform,count,'triangles')
    return count

def check_page(path):
    page = Page(path)
    assert not page.duplicates, page.duplicates
    assert {'trailLaunch','launch21','homeBtn','config21','home','deskBtn'} <= page.ids
    text = path.read_text(encoding='utf8')
    assert 'settings-scroll' in text and 'settings-actions' in text and ('林间同行 4.0' if path==root/'index.html' else '溪谷寻踪 3.7') in text
    assert '养一缸世界' in text and '玻璃方舟' not in text
    return text

assert check_model('desktop')>check_model('mobile')>0
html = check_page(root/'index.html')
# Bind-pose occlusion is indexed in export order across all twelve parts.
ranger=json.loads((src/'art/desktop.js').read_text().split('=',1)[1].rstrip(';'))
ao=(src/'art/ranger-ao.js').read_text()
assert len(base64.b64decode(ao.split('"')[1],validate=True))==sum(len(part[1])//3 for part in ranger.values())
assert ao in html
chart=json.loads((src/'art/face-uv.js').read_text().split('=',1)[1].rstrip(';'))
assert len(chart)==2*ranger['helmet'][3][0] and min(chart)>=0 and max(chart)<=65535
assert 'portrait39-Diffuse' not in html and 'function fieldPalette39' in html and 'window.FaceUV39=' in html
for material in ('rough_linen','forest_leaves_03','brown_leather','forest_ground_04','bark_brown_02','rock_face_03'):
    for channel in ('Diffuse','nor_gl','Rough'):
        if material=='rough_linen' and channel!='Diffuse':continue
        key=material+'-'+channel
        img=(src/'pbr'/(key+'.webp')).read_bytes()
        assert img[8:12]==b'WEBP' and key+'":"data:image/webp;base64,'+base64.b64encode(img).decode() in html
assert 'https://github.com/MingoZhou/glass-ark' in html and 'desktopStorage()' in html
assert not re.findall(r'<(?:img|script|link)\b[^>]*?\s(?:src|href)="(?!data:)[^"]+"',html.split("<script>",1)[0])
with tempfile.TemporaryDirectory() as d:
    p = Path(d)/'game.js'
    p.write_text(html.rsplit('<script>',1)[-1].split('</script>',1)[0],encoding='utf8')
    subprocess.run(['node','--check',str(p)],check=True)
subprocess.run(['node',str(src/'test_swimming.cjs')],check=True)
subprocess.run(['node',str(src/'test_river.cjs')],check=True)
subprocess.run(['node',str(src/'test_camp.cjs')],check=True)
subprocess.run(['node',str(src/'test_companions.cjs')],check=True)
subprocess.run(['node',str(src/'test_field.cjs')],check=True)
assert 'window.TrailInsects=' not in html and 'habitat36' in html
subprocess.run(['node',str(src/'test_motion39.mjs')],check=True)
subprocess.run(['node',str(src/'test40.cjs')],check=True)
print('PC page OK')
if mobile:
    check_page(mobile/'index.html')
    for f in mobile.rglob('*'):
        if f.is_file(): assert f.suffix in {'.js','.css','.webp','.html'},f
    code = (mobile/'game.js').read_text(encoding='utf8')
    text = code + (mobile/'index.html').read_text(encoding='utf8')
    for blocked in ['github.com','https://','saveImageToPhotosAlbum','saveMediaToPhotosAlbum','XMLHttpRequest','小红书搜']:
        assert blocked not in text,blocked
    assert 'rewardAuthor' in code and 'saveToAlbum:!1' in code
    subprocess.run(['node','--check',str(mobile/'game.js')],check=True)
    print('Mini tool files OK')
