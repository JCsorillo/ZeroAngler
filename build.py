import json, shutil, pathlib
from PIL import Image, ImageDraw
root = pathlib.Path(__file__).parent; src, dist = root/'src', root/'dist'
html = (src/'template.html').read_text()
for tag, name in [('/*CSS*/','styles.css'),('/*SUNCALC*/','suncalc.js'),('/*CORE*/','core.js'),('/*APP*/','app.js')]:
    html = html.replace(tag, (src/name).read_text())
(dist/'index.html').write_text(html)
shutil.copy(src/'sw.js', dist/'sw.js')
shutil.copy(root/'assets'/'zeroangler-logo.svg', dist/'zeroangler-logo.svg')
for s in (192, 512):
    im = Image.new('RGB', (s, s), '#073b52'); d = ImageDraw.Draw(im)
    import math
    pts = [(x, s*0.60 - math.sin(x/s*2*math.pi)*s*0.13) for x in range(s+1)]
    d.polygon(pts + [(s, s), (0, s)], fill='#138f9a')
    d.ellipse([s*0.19, s*0.31, s*0.31, s*0.43], fill='#e46b36')
    im.save(dist/f'icon-{s}.png')
(dist/'manifest.webmanifest').write_text(json.dumps({"name":"ZeroAngler","short_name":"ZeroAngler","start_url":"./","scope":"./","id":"./","display":"standalone","display_override":["standalone","minimal-ui"],"orientation":"any","prefer_related_applications":False,"categories":["sports","lifestyle"],"background_color":"#eaf4f5","theme_color":"#073b52","icons":[{"src":f"icon-{s}.png","sizes":f"{s}x{s}","type":"image/png","purpose":"any maskable"} for s in (192,512)]}, indent=1))
