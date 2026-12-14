# Makes the round photo for the saved-scenario email in the B6 look (Chris, Dec 6, 2026).
#
#   python3 tools/make-email-photo.py                      (Chris's photo, tools/b6-headshot.jpg)
#   python3 tools/make-email-photo.py their-photo.jpg      (another lender's square-ish photo)
#
# Writes email/headshot-b6.png: 198 x 198 pixels (shown at 66 x 66, so it stays sharp on phones),
# the photo in a circle inside a sky-blue ring, and see-through corners so it sits on any header color.
# The ring is drawn OUTSIDE the photo: no sliver of the photo can show past it.
# (The first version drew the ring a few pixels inside the photo's edge. Chris spotted it on his phone.)
# tools/check-email.js checks the result. Needs Pillow (pip install pillow).
import os
import sys
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'b6-headshot.jpg')
OUT = os.path.join(HERE, '..', 'email', 'headshot-b6.png')
N = 198                       # pixels across
SS = 4                        # drawn 4 times larger, then shrunk: smooth edges
S = N * SS
RING = (156, 211, 255)        # the look's sky blue, #9CD3FF (same as the calculator's b6-skin style block and the PDF)
ring_w = round(S * 0.047)     # about 3 of the 66 pixels it is shown at

photo = Image.open(SRC).convert('RGB')
side = min(photo.size)
left = (photo.width - side) // 2
photo = photo.crop((left, 0, left + side, side))             # same crop as the PDF: centred, from the top
inner = S - 2 * ring_w
photo = photo.resize((inner + 4, inner + 4), Image.LANCZOS)  # 2 px under the ring all round: no seam can show

canvas = Image.new('RGBA', (S, S), (0, 0, 0, 0))
# 1. the ring: a sky-blue disc the full size of the picture
disc = Image.new('L', (S, S), 0)
ImageDraw.Draw(disc).ellipse((0, 0, S - 1, S - 1), fill=255)
canvas.paste(Image.new('RGBA', (S, S), RING + (255,)), (0, 0), disc)
# 2. the photo, cut to a circle that ends where the ring begins
mask = Image.new('L', (inner + 4, inner + 4), 0)
ImageDraw.Draw(mask).ellipse((2, 2, inner + 1, inner + 1), fill=255)
canvas.paste(photo.convert('RGBA'), (ring_w - 2, ring_w - 2), mask)
# 3. shrink by averaging each 4 x 4 block, with the see-through part weighted in (exact colors, no dark fringe)
final = canvas.convert('RGBa').resize((N, N), Image.BOX).convert('RGBA')
final.save(OUT, optimize=True)
print('Wrote email/headshot-b6.png (%d x %d, %d bytes)' % (N, N, os.path.getsize(OUT)))
