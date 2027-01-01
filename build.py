import json, shutil, pathlib, io
from PIL import Image, ImageDraw, ImageFont
import cairosvg, xml.etree.ElementTree as ET

root = pathlib.Path(__file__).parent
src, dist = root/'src', root/'dist'
dist.mkdir(exist_ok=True)
for public_file in ('robots.txt', 'sitemap.xml', 'llms.txt'):
    shutil.copy(root/public_file, dist/public_file)
html = (src/'template.html').read_text()
for tag, name in [('/*CSS*/','styles.css'),('/*SUNCALC*/','suncalc.js'),('/*CORE*/','core.js'),('/*APP*/','app.js')]:
    html = html.replace(tag, (src/name).read_text())
(dist/'index.html').write_text(html)
# The private admin portal is a separate, manually entered route.
admin_html = html.replace('<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1">','<meta name="robots" content="noindex,nofollow,noarchive">')
admin_html = admin_html.replace('<link rel="canonical" href="https://jcsorillo.github.io/ZeroAngler/">','<link rel="canonical" href="https://jcsorillo.github.io/ZeroAngler/admin.html">')
admin_html = admin_html.replace('<meta property="og:url" content="https://jcsorillo.github.io/ZeroAngler/">','<meta property="og:url" content="https://jcsorillo.github.io/ZeroAngler/admin.html">')
admin_html = admin_html.replace('<title>ZeroAngler | Fishing Forecasts, Tide & Weather Planner</title>','<title>ZeroAngler | Administrator Portal</title>')
(dist/'admin.html').write_text(admin_html)
shutil.copy(src/'sw.js', dist/'sw.js')

logo_path = root/'assets'/'zeroangler-logo.svg'
logo_svg = logo_path.read_text()
ET.register_namespace('', 'http://www.w3.org/2000/svg')
logo_root = ET.fromstring(logo_svg)
ns = '{http://www.w3.org/2000/svg}'
shutil.copy(logo_path, dist/'zeroangler-logo.svg')
shutil.copy(logo_path, dist/'logo-horizontal.svg')

def svg_doc(view, children, label):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view}" role="img" aria-label="{label}">{children}</svg>'

square_children = '<defs><linearGradient id="sea" x2="1" y2="1"><stop stop-color="#052c43"/><stop offset="1" stop-color="#087b83"/></linearGradient></defs><rect width="512" height="512" rx="92" fill="url(#sea)"/><g transform="translate(58 198) scale(.36)">'
circle_children = '<defs><linearGradient id="seaIcon" x2="1" y2="1"><stop stop-color="#f7ffff"/><stop offset="1" stop-color="#b8e5e2"/></linearGradient></defs><rect width="512" height="512" fill="#eaf4f5"/><circle cx="256" cy="256" r="247" fill="url(#seaIcon)" stroke="#f1b33e" stroke-width="12"/><circle cx="256" cy="256" r="233" fill="none" stroke="#073b52" stroke-opacity=".22" stroke-width="3"/><g transform="translate(52 197) scale(.371)">'
for child in list(logo_root):
    if child.tag != ns+'title':
        fragment = ET.tostring(child, encoding='unicode')
        square_children += fragment
        circle_children += fragment
square_children += '</g>'
circle_children += '</g>'
(dist/'logo-square.svg').write_text(svg_doc('0 0 512 512', square_children, 'ZeroAngler square logo'))
(dist/'logo-circle.svg').write_text(svg_doc('0 0 512 512', circle_children, 'ZeroAngler circular logo'))

def svg_png(svg, width, height):
    raw = cairosvg.svg2png(bytestring=svg.encode(), output_width=width, output_height=height)
    return Image.open(io.BytesIO(raw)).convert('RGBA')

def gradient_canvas(size, top=(245,250,250), bottom=(204,233,235)):
    w,h = size
    im = Image.new('RGBA', size)
    px = im.load()
    for y in range(h):
        t = y/max(1,h-1)
        col = tuple(round(top[i]*(1-t)+bottom[i]*t) for i in range(3))+(255,)
        for x in range(w): px[x,y] = col
    return im

square_svg = (dist/'logo-square.svg').read_text()
circle_svg = (dist/'logo-circle.svg').read_text()
for size in (192,512):
    svg_png(circle_svg,size,size).convert('RGB').save(dist/f'icon-{size}.png', optimize=True)
svg_png(circle_svg,512,512).save(dist/'icon-circle-512.png', optimize=True)

# Landscape preview leaves wide crop-safe margins around the complete fish logo.
og = gradient_canvas((1200,630))
logo_w, logo_h = 704, 204
og.alpha_composite(svg_png(logo_svg,logo_w,logo_h),((1200-logo_w)//2,174))
draw = ImageDraw.Draw(og)
try:
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',24)
except OSError:
    font = ImageFont.load_default()
tagline = 'FISH SMARTER. RESPECT THE WATER.'
bbox = draw.textbbox((0,0),tagline,font=font)
draw.text(((1200-(bbox[2]-bbox[0]))/2,432),tagline,font=font,fill='#174454')
draw.rounded_rectangle((520,490,680,496),radius=3,fill='#f1b33e')
og.convert('RGB').save(dist/'og-zeroangler.png',quality=95,optimize=True)

# Square social preview keeps the full fish and wordmark comfortably inside the frame.
social = gradient_canvas((1080,1080),top=(245,250,250),bottom=(204,233,235))
social_w, social_h = 790,229
social.alpha_composite(svg_png(logo_svg,social_w,social_h),((1080-social_w)//2,365))
draw = ImageDraw.Draw(social)
bbox = draw.textbbox((0,0),tagline,font=font)
draw.text(((1080-(bbox[2]-bbox[0]))/2,650),tagline,font=font,fill='#e5f4f5')
social.convert('RGB').save(dist/'og-zeroangler-square.png',quality=95,optimize=True)

manifest = {
  'id':'./','name':'ZeroAngler','short_name':'ZeroAngler','start_url':'./','scope':'./',
  'display':'standalone','display_override':['standalone','minimal-ui'],'orientation':'any',
  'prefer_related_applications':False,'categories':['sports','lifestyle'],
  'background_color':'#eaf4f5','theme_color':'#073b52',
  'icons':[
    {'src':'icon-192.png','sizes':'192x192','type':'image/png','purpose':'any maskable'},
    {'src':'icon-512.png','sizes':'512x512','type':'image/png','purpose':'any maskable'},
    {'src':'icon-circle-512.png','sizes':'512x512','type':'image/png','purpose':'any'}
  ]
}
(dist/'manifest.webmanifest').write_text(json.dumps(manifest,indent=2))
