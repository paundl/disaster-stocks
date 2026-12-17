# Erzeugt die Icon-Entwürfe (f.svg = gewähltes Icon: goldenes Horn auf dem Regalbrett, Stil wie Stakeholy).
BG = ('<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6C3FC9"/>'
      '<stop offset="1" stop-color="#16A085"/></linearGradient></defs><rect width="240" height="240" fill="url(#g)"/>')

def horn(cx=120, top=50, bottom=190, half=24, sw=5):
    # wie Stakeholy: goldenes Dreieck mit dunkleren Rillen
    h = bottom - top
    lines = []
    for f, wl, wr in [(0.71, -0.67, 0.75), (0.86, -0.83, 0.88), (0.5, -0.42, 0.58), (0.29, -0.25, 0.33)]:
        y = top + h * f
        w = half * f
        lines.append(f'M{cx - w*0.85:.1f},{y + 6:.1f} L{cx + w*0.95:.1f},{y - 6:.1f}')
    return (f'<path d="M{cx},{top} L{cx-half},{bottom} L{cx+half},{bottom} Z" fill="#FFD166"/>'
            f'<path d="{" ".join(lines)}" stroke="#E0A800" stroke-width="{sw}" fill="none"/>')

W = 'stroke="#FFFFFF" fill="none"'

def shelf(x0, x1, ys, post_w=5, op=1):
    s = [f'<g opacity="{op}">']
    s.append(f'<path d="M{x0},{ys[0]-6} V{ys[-1]+16} M{x1},{ys[0]-6} V{ys[-1]+16}" {W} stroke-width="{post_w}" stroke-linecap="round"/>')
    for y in ys:
        s.append(f'<path d="M{x0},{y} H{x1}" {W} stroke-width="5" stroke-linecap="round"/>')
    s.append('</g>')
    return "".join(s)

def box(x, y, w, h, op=1): return f'<rect x="{x}" y="{y-h}" width="{w}" height="{h}" rx="3" fill="#fff" opacity="{op}"/>'
def jar(x, y, w, h, op=1):
    return (f'<g opacity="{op}"><rect x="{x}" y="{y-h+5}" width="{w}" height="{h-5}" rx="4" fill="#fff"/>'
            f'<rect x="{x+2}" y="{y-h}" width="{w-4}" height="5" rx="1.5" fill="#fff"/></g>')
def can(x, y, w, h, op=1): return f'<g opacity="{op}"><rect x="{x}" y="{y-h}" width="{w}" height="{h}" rx="2" fill="#fff"/><path d="M{x},{y-h+4} h{w} M{x},{y-4} h{w}" stroke="#7d5bd0" stroke-width="1.5" opacity=".5"/></g>'

def svg(inner):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240"><clipPath id="c"><rect width="240" height="240" rx="52"/></clipPath><g clip-path="url(#c)">{BG}{inner}</g></svg>'

# A: Regal über die ganze Breite (halbtransparent), Horn groß davor
a = shelf(36, 204, [88, 136, 184], op=.55)
for x,y in [(46,88),(70,88),(150,88),(176,88)]: a += can(x, y, 18, 26, .55)
for x,y in [(44,136),(68,136),(154,136)]: a += box(x, y, 22, 30, .55)
a += jar(178, 136, 18, 30, .55)
for x,y in [(46,184),(150,184),(176,184)]: a += jar(x, y, 20, 32, .55)
a += horn(120, 38, 200, 28)

# B: Horn in der Mitte, zwei schmale Regale links und rechts, voll deckend weiß wie bei Stakeholy
b = shelf(26, 82, [92, 140, 188]) + shelf(158, 214, [92, 140, 188])
for x in (32, 56): b += can(x, 92, 18, 26)
b += jar(34, 140, 18, 30) + jar(58, 140, 18, 30)
b += box(32, 188, 44, 26)
for x in (164, 188): b += jar(x, 92, 18, 28)
b += box(164, 140, 20, 32) + box(188, 140, 20, 32)
for x in (164, 188): b += can(x, 188, 18, 26)
b += horn(120, 46, 196, 24)

# C: Horn steht auf dem mittleren Regalbrett, Ware links und rechts daneben
c = shelf(30, 210, [70, 196], op=.5)
c += f'<path d="M30,150 H210" {W} stroke-width="7" stroke-linecap="round"/>'
c += can(40, 150, 20, 28) + can(64, 150, 20, 28) + jar(156, 150, 20, 34) + jar(182, 150, 20, 34)
for x in (40, 68, 150, 178): c += box(x, 196, 22, 24, .5)
for x in (40, 64, 160, 184): c += can(x, 70, 16, 20, .5)
c += horn(120, 34, 150, 22)

for n, s in zip('def', (a, b, c)):
    open(f'/tmp/icon/{n}.svg', 'w').write(svg(s))
