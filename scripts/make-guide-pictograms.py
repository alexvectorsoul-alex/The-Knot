"""Pictograms for the existing guides in The Knot. Line style, yellow on transparent, red for wounds."""
import os, io, cairosvg
from PIL import Image, ImageDraw, ImageFont

Y = "#FFFB00"
R = "#E5432A"
G = "#9a9a9a"   # ground / secondary lines
OUT = "/home/claude/the-knot/public/guides"
os.makedirs(OUT, exist_ok=True)
FONT = 'font-family="Rajdhani, Arial, sans-serif" font-weight="700"'

def svg(w, h, body, title):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" role="img" aria-label="{title}" fill="none" '
            f'stroke="{Y}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><title>{title}</title>{body}</svg>')

def t(x, y, s, size=11, color=Y, anchor="middle"):
    return f'<text x="{x}" y="{y}" {FONT} font-size="{size}" fill="{color}" stroke="none" text-anchor="{anchor}">{s}</text>'

def head(x, y, r=6):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{Y}" stroke="none"/>'

def num(x, y, n):
    return f'<circle cx="{x}" cy="{y}" r="8" fill="{Y}" stroke="none"/>' + t(x, y + 4, n, 11, "#000")

def arrow(x1, y1, x2, y2, color=Y, w=3):
    import math
    a = math.atan2(y2 - y1, x2 - x1)
    l = 7
    p1 = (x2 - l * math.cos(a - 0.5), y2 - l * math.sin(a - 0.5))
    p2 = (x2 - l * math.cos(a + 0.5), y2 - l * math.sin(a + 0.5))
    return (f'<path d="M{x1} {y1} L{x2} {y2} M{p1[0]:.1f} {p1[1]:.1f} L{x2} {y2} L{p2[0]:.1f} {p2[1]:.1f}" '
            f'stroke="{color}" stroke-width="{w}"/>')

P = {}

# 1 Recovery position, seen from above, rescuer kneels on the left
def body_top(extra):
    return extra
p1 = (head(50, 20) + '<path d="M50 28 V64"/><path d="M50 64 L45 100 M50 64 L55 100"/>'
      '<path d="M50 34 H34 V18"/><path d="M50 34 L60 50 L62 64"/>')
p2 = (head(150, 20) + '<path d="M150 28 V64"/><path d="M150 64 L145 100"/><path d="M150 64 L166 80 L160 100"/>'
      '<path d="M150 34 H134 V18"/><path d="M150 34 L164 42 L144 24"/>'
      + arrow(178, 70, 178, 40) )
p3 = (head(244, 22) + '<path d="M250 28 L254 64"/><path d="M254 64 L258 100"/><path d="M254 64 L232 74 L236 96"/>'
      '<path d="M251 36 L236 42 L238 24"/><path d="M251 36 L268 46"/>')
P["recovery-position"] = svg(300, 128,
    p1 + p2 + p3 + num(14, 14, "1") + num(114, 14, "2") + num(214, 14, "3")
    + t(50, 122, "Near arm up", 9) + t(150, 122, "Hand to cheek, knee up", 9) + t(250, 122, "Roll onto side", 9),
    "Recovery position in three steps")

# 2 CPR: rescuer kneeling, straight arms, hands on centre of chest
P["cpr-hands"] = svg(250, 130,
    head(22, 92, 7) + '<path d="M30 96 H160"/>'
    f'<path d="M6 108 H224" stroke="{G}" stroke-width="2.5"/>'
    + head(66, 24, 7) +
    '<path d="M65 33 L98 70"/><path d="M98 70 L94 104 L132 106"/>'
    '<path d="M64 38 L61 86"/><path d="M68 40 L65 86"/>'
    f'<rect x="54" y="84" width="18" height="7" rx="3" fill="{Y}" stroke="none"/>'
    + arrow(38, 56, 38, 82) + t(36, 50, "5–6 cm", 11)
    + t(122, 26, "Arms straight", 11, Y, "start") + t(122, 42, "Shoulders over hands", 11, Y, "start") + t(122, 58, "100–120 / min", 11, Y, "start"),
    "CPR: kneel beside the chest, arms straight, shoulders over hands")

# 3 AED pad placement on the chest
P["aed-pads"] = svg(160, 150,
    '<path d="M70 14 h20 v12"/><path d="M70 14 v12"/>'
    '<path d="M70 26 C52 28 34 30 26 40 L22 70 M90 26 C108 28 126 30 134 40 L138 70"/>'
    '<path d="M38 52 L40 138 H120 L122 52"/>'
    '<path d="M48 38 L72 44 M112 38 L88 44" stroke-width="2.5"/>'
    f'<rect x="46" y="46" width="26" height="20" rx="4" fill="{Y}" fill-opacity="0.25"/>'
    f'<rect x="96" y="82" width="22" height="28" rx="4" fill="{Y}" fill-opacity="0.25" transform="rotate(-12 107 96)"/>'
    + t(59, 60, "1", 12) + t(107, 101, "2", 12)
    + t(80, 148, "Facing the person", 10, G),
    "AED pads: one below the right collarbone, one below the left armpit")

# 4 Tourniquet 5-7 cm above the wound
P["tourniquet"] = svg(220, 110,
    '<path d="M10 38 C40 34 90 36 140 40 L196 44"/><path d="M10 74 C40 76 90 74 140 70 L196 64"/>'
    '<path d="M196 44 c10 2 14 8 12 12 c-2 4 -6 8 -12 8"/>'
    f'<path d="M150 46 l8 6 l-6 4 l8 6" stroke="{R}" stroke-width="3.5"/>'
    f'<rect x="96" y="32" width="14" height="48" rx="3" fill="{Y}" stroke="none"/>'
    '<path d="M103 32 v-12"/><path d="M95 20 h16"/>'
    + arrow(110, 92, 150, 92, Y, 2.5) + arrow(150, 92, 110, 92, Y, 2.5)
    + t(130, 106, "5–7 cm", 11)
    + '<circle cx="20" cy="16" r="8" stroke-width="2.5"/><path d="M20 11 v5 l4 3" stroke-width="2.5"/>'
    + t(34, 20, "Note the time", 10, Y, "start") + t(160, 20, "Wound", 10, R),
    "Tourniquet: 5 to 7 cm above the wound, never on a joint; note the time")

# 5 Improvised splint: fixes the joint above and below
P["splint"] = svg(220, 100,
    '<path d="M10 44 H100 L210 40"/><path d="M10 62 H100 L210 60"/>'
    f'<circle cx="62" cy="53" r="7" stroke="{G}" stroke-width="2"/><circle cx="160" cy="51" r="7" stroke="{G}" stroke-width="2"/>'
    f'<path d="M104 36 l8 8 l-8 6 l8 8 l-8 8" stroke="{R}" stroke-width="3.5"/>'
    f'<rect x="34" y="28" width="160" height="8" rx="3" fill="{Y}" fill-opacity="0.3"/>'
    f'<rect x="34" y="66" width="160" height="8" rx="3" fill="{Y}" fill-opacity="0.3"/>'
    '<path d="M44 24 v54 M86 24 v54 M136 24 v54 M182 24 v54" stroke-width="3"/>'
    + t(62, 94, "Joint above", 10) + t(160, 94, "Joint below", 10),
    "Splint: pad and tie it past the joint above and the joint below the break")

# 6 Bow drill
P["bow-drill"] = svg(200, 140,
    f'<path d="M6 122 H194" stroke="{G}" stroke-width="2.5"/>'
    '<path d="M60 112 h90 v10 h-90 z"/>'
    '<path d="M78 112 l-6 10" stroke-width="2.5"/><path d="M70 122 l-8 8" stroke-width="2.5"/>'
    '<path d="M118 112 h40 v-8 h-30"/>'
    '<path d="M100 112 V40"/>'
    '<path d="M86 40 h28 v-8 h-28 z"/><path d="M92 32 c0 -10 16 -10 16 0" />'
    '<path d="M24 66 q76 -24 156 0"/>'
    '<path d="M24 66 L96 78 L104 70 L180 66" stroke-width="2"/>'
    + arrow(44, 88, 22, 88, Y, 2.5) + arrow(156, 88, 178, 88, Y, 2.5)
    + t(100, 22, "Press down", 10) + t(100, 92, "Saw back and forth", 10)
    + t(54, 136, "Notch + tinder", 9, G),
    "Bow drill: foot on the board, hand block on top, saw the bow back and forth")

# 7 Shadow stick
P["shadow-stick"] = svg(200, 130,
    '<path d="M100 110 V96" stroke-width="5"/>'
    f'<path d="M100 104 L40 70" stroke="{G}" stroke-width="2" stroke-dasharray="3 5"/>'
    f'<path d="M100 104 L160 70" stroke="{G}" stroke-width="2" stroke-dasharray="3 5"/>'
    + '<path d="M22 70 H178"/>' + num(40, 70, "1") + num(160, 70, "2")
    + t(12, 74, "W", 13) + t(190, 74, "E", 13)
    + arrow(100, 70, 100, 14, R, 3) + t(112, 18, "N", 13, R)
    + t(40, 56, "First mark", 9) + t(160, 56, "15 min later", 9) + t(100, 124, "Stick", 9, G),
    "Shadow stick: first shadow tip is west, second is east; north is at right angles")

# 8 Big Dipper to the North Star
stars = [(30, 92), (52, 84), (70, 88), (92, 96), (104, 118), (138, 112), (140, 86)]
dip = "".join(f'<circle cx="{x}" cy="{y}" r="4" fill="{Y}" stroke="none"/>' for x, y in stars)
P["north-star"] = svg(225, 140,
    '<path d="M30 92 L52 84 L70 88 L92 96 L104 118 L138 112 L140 86 L92 96" stroke-width="1.6" stroke-opacity="0.6"/>'
    + dip +
    f'<path d="M138 112 L146 18" stroke="{Y}" stroke-width="2" stroke-dasharray="4 5"/>'
    '<path d="M146 6 l3 7 l7 1 l-5 5 l1 7 l-6 -3 l-6 3 l1 -7 l-5 -5 l7 -1 z" fill="#FFFB00" stroke="none"/>'
    + t(176, 22, "North Star", 10, Y)
    + t(160, 104, "Pointers", 10, Y) + t(56, 134, "Big Dipper", 10, G)
    + t(176, 44, "≈ 5×", 10, G),
    "Follow the two pointer stars of the Big Dipper about five times their gap to the North Star")

# 9 Signal mirror aim
P["signal-mirror"] = svg(220, 110,
    head(20, 50, 9) +
    '<path d="M32 40 v20 h7 v-20 z"/>'
    '<path d="M24 62 L122 58"/>'
    '<path d="M122 58 L136 38 M122 58 L140 52"/>'
    '<path d="M196 34 h20 M206 26 v16 M200 42 l6 4 l6 -4" stroke-width="3"/>'
    f'<path d="M39 48 L196 34" stroke="{Y}" stroke-width="1.6" stroke-dasharray="3 5"/>'
    + t(110, 92, "Aim the flash through your V fingers", 10) + t(206, 60, "Target", 9, G),
    "Signal mirror: aim through a V made with your fingers and keep the flash on the target")

# 10 A-frame shelter
P["a-frame"] = svg(220, 120,
    f'<path d="M6 104 H214" stroke="{G}" stroke-width="2.5"/>'
    '<path d="M30 104 V40 M24 34 L30 40 L36 34"/><path d="M190 104 V40 M184 34 L190 40 L196 34"/>'
    '<path d="M24 40 H196"/>'
    + "".join(f'<path d="M{x} 40 L{x-30} 104" stroke-width="2.5"/>' for x in range(48, 186, 18))
    + "".join(f'<path d="M{x} 40 L{x+30} 104" stroke-width="2.5" stroke-opacity="0.45"/>' for x in range(48, 186, 18))
    + t(110, 30, "Ridge pole ≈ 1 m high", 10) + t(36, 118, "45°", 10)
    + arrow(212, 70, 196, 70, R, 2.5) + t(206, 62, "Wind", 9, R),
    "A-frame: ridge pole about 1 m high, branches at 45 degrees, back to the wind")

# 11 Solar still
P["solar-still"] = svg(220, 120,
    f'<path d="M6 40 H64 M156 40 H214" stroke="{G}" stroke-width="2.5"/>'
    f'<path d="M64 40 Q110 128 156 40" stroke="{G}" stroke-width="2.5"/>'
    '<path d="M56 40 L110 74 L164 40"/>'
    f'<path d="M50 40 q6 -8 14 0 M156 40 q6 -8 14 0" stroke="{G}" stroke-width="4"/>'
    '<circle cx="110" cy="70" r="5" fill="#FFFB00" stroke="none"/>'
    '<path d="M98 82 h24 v14 h-24 z"/>'
    '<path d="M110 78 v4" stroke-width="2"/>'
    '<path d="M86 60 v4 M134 60 v4 M96 66 v4 M124 66 v4" stroke-width="2"/>'
    + t(110, 20, "Plastic sheet, edges buried", 10) + t(110, 34, "Stone in the centre", 10)
    + t(110, 114, "Container", 10),
    "Solar still: container in the hole, plastic over it, stone in the centre above the container")

for name, s in P.items():
    with open(f"{OUT}/{name}.svg", "w") as f:
        f.write(s)

# review sheet
cw, ch, cols = 420, 280, 3
rows = (len(P) + cols - 1) // cols
sheet = Image.new("RGB", (cols * cw, rows * ch), (20, 20, 20))
d = ImageDraw.Draw(sheet)
font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 15)
for i, (name, s) in enumerate(P.items()):
    png = cairosvg.svg2png(bytestring=s.encode(), output_width=380)
    im = Image.open(io.BytesIO(png)).convert("RGBA")
    if im.height > 230:
        im = im.resize((int(im.width * 230 / im.height), 230))
    x, y = (i % cols) * cw, (i // cols) * ch
    sheet.paste(im, (x + (cw - im.width) // 2, y + 12), im)
    d.text((x + cw / 2, y + ch - 20), name, fill="#bbb", font=font, anchor="mm")
sheet.save("/home/claude/picto/guides-sheet.png")
print(len(P))
