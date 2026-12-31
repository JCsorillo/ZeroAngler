import json, shutil, pathlib
from PIL import Image, ImageDraw
root = pathlib.Path(__file__).parent; src, dist = root/'src', root/'dist'
html = (src/'template.html').read_text()
for tag, name in [('/*CSS*/','styles.css'),('/*SUNCALC*/','suncalc.js'),('/*CORE*/','core.js'),('/*APP*/','app.js')]:
    html = html.replace(tag, (src/name).read_text())
(dist/'index.html').write_text(html)
shutil.copy(src/'sw.js', dist/'sw.js')
for s in (192, 512):
    im = Image.new('RGB', (s, s), '#0b3c49'); d = ImageDraw.Draw(im)
    import math
    pts = [(x, s*0.60 - math.sin(x/s*2*math.pi)*s*0.13) for x in range(s+1)]
    d.polygon(pts + [(s, s), (0, s)], fill='#1f8a86')
    d.ellipse([s*0.19, s*0.31, s*0.31, s*0.43], fill='#d9481c')
    im.save(dist/f'icon-{s}.png')
(dist/'manifest.webmanifest').write_text(json.dumps({"name":"ZeroAngler","short_name":"ZeroAngler","start_url":"./","scope":"./","display":"standalone","background_color":"#f2f6f5","theme_color":"#0b3c49","icons":[{"src":f"icon-{s}.png","sizes":f"{s}x{s}","type":"image/png","purpose":"any maskable"} for s in (192,512)]}, indent=1))
