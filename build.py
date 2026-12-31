import json, shutil, pathlib
from PIL import Image, ImageDraw
import cairosvg, xml.etree.ElementTree as ET, io
root = pathlib.Path(__file__).parent; src, dist = root/'src', root/'dist'
html = (src/'template.html').read_text()
for tag, name in [('/*CSS*/','styles.css'),('/*SUNCALC*/','suncalc.js'),('/*CORE*/','core.js'),('/*APP*/','app.js')]:
    html = html.replace(tag, (src/name).read_text())
(dist/'index.html').write_text(html)
shutil.copy(src/'sw.js', dist/'sw.js')
logo_path=root/'assets'/'zeroangler-logo.svg'; logo_svg=logo_path.read_text(); ET.register_namespace('', 'http://www.w3.org/2000/svg'); logo_root=ET.fromstring(logo_svg); ns='{http://www.w3.org/2000/svg}'
mark=ET.Element(ns+'svg', {'viewBox':'0 0 512 512','role':'img','aria-label':'ZeroAngler square logo'}); ET.SubElement(mark,ns+'rect',{'width':'512','height':'512','rx':'88','fill':'#073b52'}); g=ET.SubElement(mark,ns+'g',{'transform':'translate(18 187) scale(0.432)'})
for child in list(logo_root):
    if child.tag != ns+'title': g.append(child)
ET.ElementTree(mark).write(dist/'logo-square.svg',encoding='unicode')
shutil.copy(root/'assets'/'zeroangler-logo.svg', dist/'zeroangler-logo.svg')
def sea_canvas(size):
    w,h=size; bg=Image.new('RGB',size); px=bg.load()
    for y in range(h):
        t=y/max(1,h-1); col=(int(3+5*t),int(39+24*t),int(61+20*t))
        for x in range(w): px[x,y]=col
    return bg.convert('RGBA')
for s in (192,512):
    canvas=sea_canvas((s,s)); tw=int(s*.88); th=int(tw*319/1100)
    mark_img=Image.open(io.BytesIO(cairosvg.svg2png(bytestring=logo_svg.encode(),output_width=tw,output_height=th))).convert('RGBA')
    canvas.alpha_composite(mark_img,((s-tw)//2,(s-th)//2)); canvas.convert('RGB').save(dist/f'icon-{s}.png',quality=94)
og=sea_canvas((1200,630)); lw,lh=760,220
og_logo=Image.open(io.BytesIO(cairosvg.svg2png(bytestring=logo_svg.encode(),output_width=lw,output_height=lh))).convert('RGBA')
og.alpha_composite(og_logo,((1200-lw)//2,(630-lh)//2)); ImageDraw.Draw(og).rounded_rectangle((420,570,780,576),radius=3,fill='#e5a12b')
og.convert('RGB').save(dist/'og-zeroangler.png',quality=94,optimize=True)\nsocial=sea_canvas((1080,1080)); sw,sh=820,238\nsocial_logo=Image.open(io.BytesIO(cairosvg.svg2png(bytestring=logo_svg.encode(),output_width=sw,output_height=sh))).convert('RGBA')\nsocial.alpha_composite(social_logo,((1080-sw)//2,(1080-sh)//2))\nsocial.convert('RGB').save(dist/'og-zeroangler-square.png',quality=94,optimize=True)
(dist/'manifest.webmanifest').write_text(json.dumps({"name":"ZeroAngler","short_name":"ZeroAngler","start_url":"./","scope":"./","id":"./","display":"standalone","display_override":["standalone","minimal-ui"],"orientation":"any","prefer_related_applications":False,"categories":["sports","lifestyle"],"background_color":"#eaf4f5","theme_color":"#073b52","icons":[{"src":f"icon-{s}.png","sizes":f"{s}x{s}","type":"image/png","purpose":"any maskable"} for s in (192,512)]}, indent=1))
