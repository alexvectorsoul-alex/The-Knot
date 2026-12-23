"""Pictograms for The Knot's guides.

Line style, yellow on transparent, red for wounds and warnings. Text uses Rajdhani, the app's
heading font: the SVGs are inlined in the page, so they pick up the font the app already loads.
Run: python3 scripts/make-guide-pictograms.py  (writes src/assets/guides/*.svg)
"""
import math, os

Y = "#FFFB00"
R = "#E5432A"
G = "#8a8a8a"   # ground and helper lines
SW = 2.4        # main line weight
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "assets", "guides")
os.makedirs(OUT, exist_ok=True)
FONT = 'font-family="Rajdhani, sans-serif" font-weight="600" letter-spacing="0.2"'


def svg(w, h, body, title):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="100%" role="img" aria-label="{title}" '
            f'fill="none" stroke="{Y}" stroke-width="{SW}" stroke-linecap="round" stroke-linejoin="round">'
            f'<title>{title}</title>{body}</svg>')


def t(x, y, s, size=8.5, color=Y, anchor="middle"):
    return f'<text x="{x}" y="{y}" {FONT} font-size="{size}" fill="{color}" stroke="none" text-anchor="{anchor}">{s}</text>'


def head(x, y, r=5):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{Y}" stroke="none"/>'


def num(x, y, n):
    return f'<circle cx="{x}" cy="{y}" r="6.5" fill="{Y}" stroke="none"/>' + t(x, y + 3.2, n, 9, "#000")


def arrow(x1, y1, x2, y2, color=Y, w=2):
    a = math.atan2(y2 - y1, x2 - x1)
    l = 6
    p1 = (x2 - l * math.cos(a - 0.5), y2 - l * math.sin(a - 0.5))
    p2 = (x2 - l * math.cos(a + 0.5), y2 - l * math.sin(a + 0.5))
    return (f'<path d="M{x1} {y1} L{x2} {y2} M{p1[0]:.1f} {p1[1]:.1f} L{x2} {y2} L{p2[0]:.1f} {p2[1]:.1f}" '
            f'stroke="{color}" stroke-width="{w}"/>')


def star(cx, cy, r=3.2):
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{Y}" stroke="none"/>'


P = {}

# Recovery position, seen from above; the rescuer kneels on the left
P["recovery-position"] = svg(300, 132,
    head(50, 22) + '<path d="M50 29 V64"/><path d="M50 64 L45 98 M50 64 L55 98"/>'
    '<path d="M50 35 H35 V20"/><path d="M50 35 L59 50 L61 63"/>'
    + head(150, 22) + '<path d="M150 29 V64"/><path d="M150 64 L145 98"/><path d="M150 64 L165 79 L159 98"/>'
    '<path d="M150 35 H135 V20"/><path d="M150 35 L163 43 L144 26"/>'
    + arrow(182, 72, 182, 44)
    + head(244, 24) + '<path d="M249 30 L253 64"/><path d="M253 64 L257 98"/><path d="M253 64 L232 73 L236 94"/>'
    '<path d="M250 37 L236 43 L238 27"/><path d="M250 37 L267 46"/>'
    + num(14, 12, "1") + num(114, 12, "2") + num(214, 12, "3")
    + t(50, 122, "Near arm up") + t(150, 122, "Hand to cheek, knee up") + t(250, 122, "Roll onto the side"),
    "Recovery position in three steps")

# CPR: kneel beside the chest, arms straight, shoulders over hands
P["cpr-hands"] = svg(260, 128,
    head(22, 92, 6) + '<path d="M29 95 H160"/>'
    f'<path d="M6 106 H220" stroke="{G}" stroke-width="1.6"/>'
    + head(66, 26, 6) +
    '<path d="M65 34 L98 70"/><path d="M98 70 L94 102 L132 104"/>'
    '<path d="M64 38 L61 85"/><path d="M68 40 L65 85"/>'
    f'<rect x="54" y="85" width="18" height="6" rx="3" fill="{Y}" stroke="none"/>'
    + arrow(34, 56, 34, 82) + t(34, 48, "5–6 cm")
    + t(150, 30, "Arms straight", 9, Y, "start") + t(150, 44, "Shoulders over hands", 9, Y, "start")
    + t(150, 58, "100–120 per minute", 9, Y, "start"),
    "CPR: kneel beside the chest, arms straight, shoulders over hands")

# AED pads
P["aed-pads"] = svg(160, 152,
    '<path d="M70 14 h20 v12"/><path d="M70 14 v12"/>'
    '<path d="M70 26 C52 28 34 30 26 40 L22 70 M90 26 C108 28 126 30 134 40 L138 70"/>'
    '<path d="M38 52 L40 136 H120 L122 52"/>'
    '<path d="M48 38 L72 44 M112 38 L88 44" stroke-width="1.8"/>'
    f'<rect x="46" y="48" width="26" height="20" rx="4" fill="{Y}" fill-opacity="0.22"/>'
    f'<rect x="96" y="84" width="22" height="28" rx="4" fill="{Y}" fill-opacity="0.22" transform="rotate(-12 107 98)"/>'
    + t(59, 62, "1", 10) + t(107, 102, "2", 10)
    + t(80, 150, "As you face the person", 8, G),
    "AED pads: one below the right collarbone, one below the left armpit")

# Tourniquet
P["tourniquet"] = svg(220, 120,
    '<path d="M10 46 C40 42 90 44 140 48 L196 52"/><path d="M10 82 C40 84 90 82 140 78 L196 72"/>'
    '<path d="M196 52 c10 2 14 8 12 12 c-2 4 -6 8 -12 8"/>'
    f'<path d="M150 55 l7 5 l-5 4 l7 5" stroke="{R}" stroke-width="2.4"/>'
    f'<rect x="97" y="40" width="12" height="48" rx="3" fill="{Y}" stroke="none"/>'
    '<path d="M103 40 v-9"/><path d="M96 31 h14"/>'
    + arrow(112, 100, 148, 100, Y, 1.8) + arrow(148, 100, 112, 100, Y, 1.8)
    + t(130, 113, "5–7 cm")
    + '<circle cx="18" cy="16" r="7" stroke-width="1.8"/><path d="M18 12 v4 l3 2" stroke-width="1.8"/>'
    + t(30, 19, "Note the time", 8.5, Y, "start") + t(158, 40, "Wound", 8.5, R),
    "Tourniquet: 5 to 7 cm above the wound; note the time")

# Splint
P["splint"] = svg(220, 104,
    '<path d="M10 44 H100 L210 40"/><path d="M10 62 H100 L210 60"/>'
    f'<circle cx="62" cy="53" r="6" stroke="{G}" stroke-width="1.6"/><circle cx="160" cy="51" r="6" stroke="{G}" stroke-width="1.6"/>'
    f'<path d="M104 37 l7 7 l-7 5 l7 7 l-7 6" stroke="{R}" stroke-width="2.4"/>'
    f'<rect x="34" y="28" width="160" height="7" rx="3" fill="{Y}" fill-opacity="0.28"/>'
    f'<rect x="34" y="67" width="160" height="7" rx="3" fill="{Y}" fill-opacity="0.28"/>'
    '<path d="M44 23 v56 M86 23 v56 M136 23 v56 M182 23 v56" stroke-width="2"/>'
    + t(62, 96, "Joint above") + t(160, 96, "Joint below") + t(110, 14, "Break", 8.5, R),
    "Splint: pad it and tie it past the joint above and the joint below the break")

# Bow drill
P["bow-drill"] = svg(200, 146,
    f'<path d="M6 124 H194" stroke="{G}" stroke-width="1.6"/>'
    '<path d="M60 114 h90 v10 h-90 z"/>'
    '<path d="M78 114 l-6 10" stroke-width="1.8"/>'
    '<path d="M118 114 h40 v-8 h-30"/>'
    '<path d="M100 114 V44"/>'
    '<path d="M86 44 h28 v-8 h-28 z"/><path d="M92 36 c0 -10 16 -10 16 0"/>'
    '<path d="M24 70 q76 -24 156 0"/>'
    '<path d="M24 70 L96 80 L104 73 L180 70" stroke-width="1.4"/>'
    + arrow(40, 52, 16, 56, Y, 1.8) + arrow(164, 52, 188, 56, Y, 1.8)
    + t(100, 16, "Press down on the block") + t(138, 140, "Saw the bow back and forth", 8.5)
    + t(40, 140, "Notch + tinder", 8, G),
    "Bow drill: foot on the board, block on top of the spindle, saw the bow back and forth")

# Shadow stick
P["shadow-stick"] = svg(210, 136,
    '<path d="M105 116 V102" stroke-width="4"/>'
    f'<path d="M105 108 L44 74" stroke="{G}" stroke-width="1.4" stroke-dasharray="3 4"/>'
    f'<path d="M105 108 L166 74" stroke="{G}" stroke-width="1.4" stroke-dasharray="3 4"/>'
    + '<path d="M26 74 H184"/>' + num(44, 74, "1") + num(166, 74, "2")
    + t(14, 78, "W", 11) + t(196, 78, "E", 11)
    + arrow(105, 74, 105, 18, R, 2.2) + t(117, 22, "N", 11, R)
    + t(44, 58, "First mark") + t(166, 58, "15 min later") + t(105, 130, "Stick", 8, G),
    "Shadow stick: the first shadow tip is west, the second is east; north is at right angles")

# North Star from the Big Dipper
dipper = [(30, 96), (52, 88), (70, 92), (92, 100), (104, 122), (138, 116), (140, 90)]
P["north-star"] = svg(230, 146,
    '<path d="M30 96 L52 88 L70 92 L92 100 L104 122 L138 116 L140 90 L92 100" stroke-width="1.1" stroke-opacity="0.55"/>'
    + "".join(star(x, y) for x, y in dipper)
    + f'<path d="M138 116 L148 24" stroke-width="1.4" stroke-dasharray="3 4"/>'
    '<path d="M148 10 l2.6 6 l6.4 .8 l-4.8 4.4 l1.2 6.4 l-5.4 -3 l-5.4 3 l1.2 -6.4 l-4.8 -4.4 l6.4 -.8 z" fill="#FFFB00" stroke="none"/>'
    + t(164, 22, "North Star", 9, Y, "start") + t(156, 60, "5× the gap", 8, G, "start")
    + t(152, 110, "Pointer stars", 8.5, Y, "start") + t(64, 140, "Big Dipper", 8.5, G),
    "Follow the two pointer stars of the Big Dipper about five times their gap to the North Star")

# Southern Cross to south
P["southern-cross"] = svg(230, 150,
    f'<path d="M6 132 H224" stroke="{G}" stroke-width="1.6"/>'
    '<path d="M60 14 L60 62 M44 34 L78 40" stroke-width="1.1" stroke-opacity="0.55"/>'
    + star(60, 14, 3.4) + star(60, 62, 3.8) + star(44, 34, 3) + star(78, 40, 3.2) + star(68, 48, 1.8)
    + f'<path d="M60 62 L60 112" stroke-width="1.4" stroke-dasharray="3 4"/>'
    + f'<path d="M60 112 L60 132" stroke="{R}" stroke-width="1.4" stroke-dasharray="2 3"/>'
    + f'<circle cx="60" cy="112" r="3" stroke="{Y}" stroke-width="1.6"/>'
    + t(84, 20, "Southern Cross", 9, Y, "start") + t(74, 90, "Long axis × 4.5", 8, G, "start")
    + t(70, 115, "Point in the sky", 8, Y, "start") + t(60, 146, "S", 11, R)
    ,
    "Extend the long axis of the Southern Cross 4.5 times, then drop straight down to the horizon: that is south")

# Signal mirror
P["signal-mirror"] = svg(220, 112,
    head(22, 48, 8) +
    '<path d="M33 38 v20 h6 v-20 z"/>'
    '<path d="M26 60 L120 56"/>'
    '<path d="M120 56 L133 37 M120 56 L137 50"/>'
    '<path d="M194 30 h20 M204 22 v16 M198 38 l6 4 l6 -4" stroke-width="2"/>'
    f'<path d="M39 46 L194 30" stroke-width="1.2" stroke-dasharray="3 4"/>'
    + t(204, 56, "Target", 8, G) + t(36, 76, "Mirror", 8, G)
    + t(110, 100, "Aim the flash through a V made with your fingers"),
    "Signal mirror: aim through a V made with your fingers and keep the flash on the target")

# A-frame shelter
P["a-frame"] = svg(230, 128,
    f'<path d="M6 108 H224" stroke="{G}" stroke-width="1.6"/>'
    '<path d="M30 108 V44 M24 38 L30 44 L36 38"/><path d="M190 108 V44 M184 38 L190 44 L196 38"/>'
    '<path d="M24 44 H196"/>'
    + "".join(f'<path d="M{x} 44 L{x-30} 108" stroke-width="1.8"/>' for x in range(48, 186, 18))
    + "".join(f'<path d="M{x} 44 L{x+30} 108" stroke-width="1.8" stroke-opacity="0.4"/>' for x in range(48, 186, 18))
    + t(110, 28, "Ridge pole about 1 m high") + t(38, 122, "45°")
    + arrow(224, 74, 206, 74, R, 2) + t(214, 66, "Wind", 8, R),
    "A-frame: ridge pole about 1 m high, branches at 45 degrees, back to the wind")

# Solar still
P["solar-still"] = svg(220, 128,
    f'<path d="M6 46 H64 M156 46 H214" stroke="{G}" stroke-width="1.6"/>'
    f'<path d="M64 46 Q110 134 156 46" stroke="{G}" stroke-width="1.6"/>'
    '<path d="M56 46 L110 80 L164 46"/>'
    f'<path d="M50 46 q6 -7 14 0 M156 46 q6 -7 14 0" stroke="{G}" stroke-width="3"/>'
    '<circle cx="110" cy="76" r="4.5" fill="#FFFB00" stroke="none"/>'
    '<path d="M98 88 h24 v13 h-24 z"/>'
    '<path d="M110 83 v4" stroke-width="1.4"/>'
    '<path d="M86 66 v3 M134 66 v3 M96 72 v3 M124 72 v3" stroke-width="1.4"/>'
    + t(110, 14, "Plastic sheet, edges buried") + t(110, 27, "Stone in the centre")
    + t(110, 122, "Container"),
    "Solar still: container in the hole, plastic over it, a stone in the centre above the container")

for name, s in P.items():
    with open(os.path.join(OUT, f"{name}.svg"), "w") as f:
        f.write(s)
print(len(P), "pictograms ->", os.path.normpath(OUT))
