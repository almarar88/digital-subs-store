"""Code / كود — custom geometric monoline logotype (same system as v1.1: one grid, x-height 100, stroke 22, round caps).
Every Latin letter is drawn from circles and straight strokes. Clever detail: a plus (+) sits in the counter of the "o"
(the store's identity: "more" behind every subscription). The monogram is "c+": an open c followed by a full-weight plus."""
import math, os, uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
OUT = '/workspace/digital-subs-store/brand'
W = 22            # stroke
R = (100 - W) / 2 # bowl centreline radius (outer edge spans 0..100)
ARM = 30          # plus arm length
def P(x, y): return f"{x:.2f} {-y:.2f}"   # y-up → svg
def arc(cx, cy, r, a0, a1, sweep_ccw=True):
    # arc from angle a0 to a1 (degrees, y-up, ccw positive)
    x0, y0 = cx + r*math.cos(math.radians(a0)), cy + r*math.sin(math.radians(a0))
    x1, y1 = cx + r*math.cos(math.radians(a1)), cy + r*math.sin(math.radians(a1))
    span = (a1 - a0) % 360 if sweep_ccw else (a0 - a1) % 360
    large = 1 if span > 180 else 0
    sweep = 0 if sweep_ccw else 1   # y flipped → ccw in y-up = sweep 0
    return f"M{P(x0,y0)} A{r:.2f} {r:.2f} 0 {large} {sweep} {P(x1,y1)}"
def circle(cx, cy, r): return f"M{P(cx-r,cy)} A{r} {r} 0 1 0 {P(cx+r,cy)} A{r} {r} 0 1 0 {P(cx-r,cy)}"

def glyph_t(x):   # stem axis at x+ARM ; returns (paths, advance)
    sx = x + ARM + W/2 - 2
    top = 100 + ARM            # upper arm = ARM → plus
    paths = [f"M{P(sx,top)} L{P(sx,26)} " + f"A24 24 0 0 0 {P(sx+24,2+W/2-11)}",   # stem + soft foot hook
             f"M{P(sx-ARM,100)} L{P(sx+ARM,100)}"]                                    # crossbar (y = x-height)
    return paths, sx + ARM + W/2
def glyph_a(x):
    cx = x + W/2 + R
    return [circle(cx, 50, R), f"M{P(cx+R,100-W/2)} L{P(cx+R,W/2)}"], cx + R + W/2
def glyph_z(x):
    x0, x1 = x + W/2, x + W/2 + 66
    yt, yb = 100 - W/2, W/2
    return [f"M{P(x0,yt)} L{P(x1,yt)} L{P(x0,yb)} L{P(x1,yb)}"], x1 + W/2
def glyph_e(x):
    cx = x + W/2 + R
    return [f"M{P(cx-R,50)} L{P(cx+R,50)} " + arc(cx, 50, R, 0, 318)[0:0] + f"A{R} {R} 0 1 0 {P(cx+R*math.cos(math.radians(-42)), 50+R*math.sin(math.radians(-42)))}"], cx + R + W/2
def glyph_d(x):
    cx = x + W/2 + R
    return [circle(cx, 50, R), f"M{P(cx+R,100+ARM+20)} L{P(cx+R,W/2)}"], cx + R + W/2

def glyph_c(x):
    cx = x + W/2 + R
    return [arc(cx, 50, R, 42, 318)], cx + R*math.cos(math.radians(42)) + W/2
PLUS_A, PLUS_W = 10, 12   # plus in the o counter (inner radius 28 → clear air all round)
PLUS = []
def glyph_o(x):
    cx = x + W/2 + R
    PLUS.append(f"M{P(cx-PLUS_A,50)} L{P(cx+PLUS_A,50)} M{P(cx,50-PLUS_A)} L{P(cx,50+PLUS_A)}")
    return [circle(cx, 50, R)], cx + R + W/2

# spacing (outer-edge gaps), tuned optically: straight-round pairs tighter than straight-straight
SEQ = [('c', glyph_c, 0), ('o', glyph_o, 9), ('d', glyph_d, 10), ('e', glyph_e, 11)]
def wordmark():
    x, paths = 0, []
    for _, fn, gap in SEQ:
        x += gap
        ps, x = fn(x); paths += ps
    return paths, x
paths, width = wordmark()
TOP = 100 + ARM + 20 + W/2    # ascender outer
def svg_word(color='currentColor', pad=6, plus=None):
    vb = f"{-pad} {-TOP-pad} {width+2*pad} {TOP+W/2+2*pad}"
    body = ''.join(f'<path d="{d}"/>' for d in paths) + ''.join(f'<path d="{d}" stroke-width="{PLUS_W}"/>' for d in PLUS)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-label="Code">'
            f'<g fill="none" stroke="{color}" stroke-width="{W}" stroke-linecap="round" stroke-linejoin="round">{body}</g></svg>')

# Arabic companion: كود set in Readex Pro (OFL) SemiBold, shaped with HarfBuzz and outlined to paths
def arabic_path(text='كود', wght=600, size=100):
    font = TTFont('/tmp/readex.ttf')
    from fontTools.varLib.instancer import instantiateVariableFont
    font = instantiateVariableFont(font, {'wght': wght, 'HEXP': 0})
    font.save('/tmp/readex-inst.ttf')
    blob = hb.Blob.from_file_path('/tmp/readex-inst.ttf'); face = hb.Face(blob); hfont = hb.Font(face)
    buf = hb.Buffer(); buf.add_str(text); buf.guess_segment_properties(); hb.shape(hfont, buf, {})
    gs = font.getGlyphSet(); upm = font['head'].unitsPerEm; s = size / upm
    order = font.getGlyphOrder(); x = 0; ds = []
    # RTL: harfbuzz returns visual order already (left→right)
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        pen = SVGPathPen(gs); tp = TransformPen(pen, (s, 0, 0, -s, (x + pos.x_offset) * s, -pos.y_offset * s))
        gs[order[info.codepoint]].draw(tp); ds.append(pen.getCommands()); x += pos.x_advance
    return ' '.join(ds), x * s
AR_D, AR_W = arabic_path()

def lockup(color='currentColor', accent=None):
    # wordmark + thin divider + Arabic, baseline aligned
    gap = 34; scale_ar = 1.18
    ar_x = width + gap*2 + 4
    vb_w = ar_x + AR_W*scale_ar + 8
    body = ''.join(f'<path d="{d}"/>' for d in paths) + ''.join(f'<path d="{d}" stroke-width="{PLUS_W}"/>' for d in PLUS)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-8 {-TOP-8} {vb_w+8} {TOP+W/2+16+30}" role="img" aria-label="Code كود">'
            f'<g fill="none" stroke="{color}" stroke-width="{W}" stroke-linecap="round" stroke-linejoin="round">{body}</g>'
            f'<path d="M{width+gap+2} {-110} V{18}" stroke="{color}" stroke-opacity=".25" stroke-width="3"/>'
            f'<path transform="translate({ar_x} 0) scale({scale_ar})" fill="{color}" d="{AR_D}"/></svg>')

# Monogram: "c+" on the iOS-style rounded square, same blue→violet gradient
def monogram(size=512, bg=True, full_bleed=False):
    sw = 72; cy = 256; cx = 197; r = 116; oa = 50; px = 377; arm = 54
    rx = 0 if full_bleed else 114
    g = ('<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0a84ff"/><stop offset=".55" stop-color="#5e5ce6"/><stop offset="1" stop-color="#bf5af2"/></linearGradient>'
         '<radialGradient id="h" cx=".25" cy=".1" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>')
    back = f'<rect width="512" height="512" rx="{rx}" fill="url(#g)"/><rect width="512" height="512" rx="{rx}" fill="url(#h)"/>' if bg else ''
    col = '#fff' if bg else 'currentColor'
    x0 = cx + r*math.cos(math.radians(oa)); y0 = r*math.sin(math.radians(oa))
    mark = (f'<g fill="none" stroke="{col}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">'
            f'<path d="M{x0:.1f} {cy-y0:.1f} A{r} {r} 0 1 0 {x0:.1f} {cy+y0:.1f}"/>'
            f'<path d="M{px-arm} {cy} H{px+arm} M{px} {cy-arm} V{cy+arm}"/></g>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="{size}" height="{size}">{g}{back}{mark}</svg>'

os.makedirs(OUT, exist_ok=True)
open(f'{OUT}/code-wordmark.svg', 'w').write(svg_word())
open(f'{OUT}/code-wordmark-black.svg', 'w').write(svg_word('#1d1d1f'))
open(f'{OUT}/code-wordmark-white.svg', 'w').write(svg_word('#f5f5f7'))
open(f'{OUT}/code-lockup.svg', 'w').write(lockup())
open(f'{OUT}/code-lockup-black.svg', 'w').write(lockup('#1d1d1f'))
open(f'{OUT}/code-lockup-white.svg', 'w').write(lockup('#f5f5f7'))
open(f'{OUT}/code-monogram.svg', 'w').write(monogram())
open(f'{OUT}/code-monogram-fullbleed.svg', 'w').write(monogram(full_bleed=True))
open(f'{OUT}/code-mark-mono.svg', 'w').write(monogram(bg=False))
# inline snippets for the site (currentColor)
open(f'{OUT}/_inline_wordmark.txt', 'w').write(svg_word())
print('width', round(width), 'top', TOP, 'arabic width', round(AR_W))
