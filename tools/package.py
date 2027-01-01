"""Build the offline game and seekable replay. Run from the project root with Node.js and Python 3."""
from pathlib import Path
import re, json, base64, subprocess, tempfile, sys
src=Path(__file__).resolve().parents[1]
tools=src/'tools'
out=Path(sys.argv[1] if len(sys.argv)>1 else 'dist')
out.mkdir(exist_ok=True,parents=True)
def css(m):
 f=src/m[1]
 def add(n):
  data=(f.parent/n[1]).read_bytes()
  assert data[:4]==b'wOF2'
  return 'url(data:font/woff2;base64,'+base64.b64encode(data).decode()+')'
 return '<style>'+re.sub(r'url\((\./files/[^)]+)\)',add,f.read_text(encoding='utf8'))+'</style>'
def bundle(replay):
 page=(src/'index.html').read_text(encoding='utf8')
 def js(m):
  name=m[1]
  code=(src/name).read_text(encoding='utf8')
  if replay:
   if name=='world.js':
    s=code.rindex('})();')
    code=code[:s]+(tools/'transport.js').read_text(encoding='utf8')+'\n'+code[s:]
    code=code.replace("'use strict';","'use strict';\nconst performance=window.__clock,requestAnimationFrame=()=>{};\n",1)
    code=code.replace('function hud(){','function hud(){if(performance.scrub)return;').replace('if(!document.hidden)poll(now);','')
    code=code.replace('  let str=JSON.stringify(data);','  if(!quiet&&!performance.scrub){toast(t("saved"));AUDIO.fx("save")}return true;\n  let str=JSON.stringify(data);')
    code=code.replace("if(x?.version===D.version)stored=x","stored=null")
    code=code.replace("const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches","const reduced=()=>false")
    code=code.replace('movie.pause=performance.now()','movie.pause=null').replace('AUDIO.ctx?.resume()', 'performance.audible&&AUDIO.ctx?.resume()')
   elif name=='audio.js':
    code=code.replace("localStorage.getItem('snack-world-audio')","null").replace('fx(name){','fx(name){if(window.__clock.scrub)return;').replace('celebration(key,offset=0){','celebration(key,offset=0){if(window.__clock.scrub)return;')
    code=code.replace('resume(){ this.init();','resume(){ if(!window.__clock.audible)return;this.init();').replace('fracture(final){','fracture(final){if(!window.__clock.audible)return;')
    code=code.replace('let pianoData;' ,"Save.data.lang='zh-CN';let pianoData;")
   elif name=='details.js':code=code.replace('performance.now()','window.__clock.now()')
  return '<script>'+code.replace('</script','<\\/script')+'</script>'
 page=re.sub(r'<link rel="stylesheet" href="([^"?]+)(?:\?[^"]*)?">',css,page)
 page=re.sub(r'<script src="([^"?]+)(?:\?[^"]*)?"></script>',js,page)
 setup='window.__clock={t:0,now(){return this.t}};' if replay else ''
 page=page.replace('<body>','<body>\n<script>'+setup+'window.CREDITS_TEXT='+json.dumps((src/'credits.txt').read_text(encoding='utf8'),ensure_ascii=False)+';</script>')
 page=page.replace("</html>",'<!--\n'+(src/'fonts/LICENSE').read_text(encoding='utf8').replace('-->', '-- >')+'\n-->\n</html>')
 assert '<script src' not in page and 'rel="stylesheet"' not in page
 return page
game=bundle(False)
(out/'SnakeTheBox_v0.9.4.2.html').write_text(game,encoding='utf8')
with tempfile.TemporaryDirectory() as tmp:
 tour=Path(tmp)/'tour.json'
 reel=Path(tmp)/'reel.json'
 if len(sys.argv)>2:reel=Path(sys.argv[2])
 else:
  subprocess.run(['node',src/'tests/v094.cjs',tour],check=True)
  subprocess.run(['node',tools/'record.cjs',tour,reel],check=True)
 source=json.dumps(bundle(True),ensure_ascii=False).replace('<',r'\u003c')
 viewer=(tools/'viewer.html').read_text(encoding='utf8').replace('__RECORD__',reel.read_text(encoding='utf8')).replace('__SOURCE__',source)
 (out/'SnakeTheBox_Replay_v0.9.4.2.html').write_text(viewer,encoding='utf8')

