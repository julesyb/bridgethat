#!/usr/bin/env python3
"""Compose store marketing frames from raw captures (see capture.js).

usage: python3 docs/store/compose.py <rawDir> <outDir> <fontDir>
  rawDir has iphone67/, ipad129/, play/ with 1-home.png ... 6-friends.png
  fontDir holds InterTight_700Bold.ttf and Inter_500Medium.ttf
Writes <outDir>/<device>/<nn>-<name>.png at the exact store size.
"""
import os
import sys
from PIL import Image, ImageDraw, ImageFont

BLUE = (0x5B, 0x8C, 0xFF)
NAVY = (0x0F, 0x1B, 0x47)

DEVICES = {
    # raw folder: (output folder, width, height)
    'iphone67': ('iphone-6.7', 1290, 2796),
    'ipad129': ('ipad-12.9', 2048, 2732),
    'play': ('google-play-phone', 1080, 1920),
}

FRAMES = [
    ('1-home', '01-home', 'Learn bridge. Play bridge.', 'No account, no ads, no subscription.'),
    ('2-learn', '02-learn', 'Learn at the table', '14 modules, each with a short test.'),
    ('3-bidding-hints', '03-hints', 'Hints when you want them', 'The recommended call, your point count and play tips.'),
    ('4-play-table', '04-play', 'A real auction and play, every hand', 'Chicago or rubber. Easy, Medium, Hard or Expert.'),
    ('5-hand-review', '05-review', 'Every hand reviewed', 'Your bidding against the guideline, then the play trick by trick.'),
    ('6-friends', '06-friends', 'Play with friends by Game PIN', '1 to 3 friends. The computer fills empty seats.'),
]


def wrap(draw, text, font, max_w):
    words, lines, cur = text.split(), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if draw.textlength(t, font=font) <= max_w or not cur:
            cur = t
        else:
            lines.append(cur)
            cur = w
    lines.append(cur)
    if len(lines) == 2:
        # balance two lines so no single word is left on its own
        best = None
        for i in range(1, len(words)):
            a, b = ' '.join(words[:i]), ' '.join(words[i:])
            wmax = max(draw.textlength(a, font=font), draw.textlength(b, font=font))
            if wmax <= max_w and (best is None or wmax < best[0]):
                best = (wmax, [a, b])
        if best:
            lines = best[1]
    return lines


def rounded(img, r):
    mask = Image.new('L', img.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, img.size[0] - 1, img.size[1] - 1), r, fill=255)
    out = Image.new('RGBA', img.size)
    out.paste(img, (0, 0), mask)
    return out


def compose(src, dst, W, H, head, sub, fonts):
    bold, med = fonts
    canvas = Image.new('RGB', (W, H), BLUE)
    d = ImageDraw.Draw(canvas)
    side = int(W * 0.07)
    hsize = int(min(W, H * 0.6) * 0.068)
    ssize = int(hsize * 0.48)
    fh = ImageFont.truetype(bold, hsize)
    fs = ImageFont.truetype(med, ssize)

    y = int(H * 0.045)
    for line in wrap(d, head, fh, W - 2 * side):
        tw = d.textlength(line, font=fh)
        d.text(((W - tw) / 2, y), line, font=fh, fill=NAVY)
        y += int(hsize * 1.15)
    y += int(ssize * 0.35)
    for line in wrap(d, sub, fs, W - 2 * side):
        tw = d.textlength(line, font=fs)
        d.text(((W - tw) / 2, y), line, font=fs, fill=NAVY)
        y += int(ssize * 1.35)
    y += int(H * 0.03)

    shot = Image.open(src).convert('RGB')
    box_w, box_h = W - 2 * side, H - y - int(H * 0.04)
    scale = min(box_w / shot.width, box_h / shot.height)
    sw, sh = int(shot.width * scale), int(shot.height * scale)
    shot = shot.resize((sw, sh), Image.LANCZOS)
    x0, y0 = (W - sw) // 2, y
    r = int(sw * 0.05)
    border = max(4, int(W * 0.006))
    d.rounded_rectangle((x0 - border, y0 - border, x0 + sw + border, y0 + sh + border), r + border, fill=NAVY)
    canvas.paste(rounded(shot, r), (x0, y0), rounded(shot, r))

    # corner brackets, the app's motif, just outside the screenshot
    arm, wgt, gap = int(W * 0.06), max(5, int(W * 0.008)), int(W * 0.02)
    L, T, R, B = x0 - border - gap, y0 - border - gap, x0 + sw + border + gap, y0 + sh + border + gap
    for (cx, cy, dx, dy) in ((L, T, 1, 1), (R, T, -1, 1), (L, B, 1, -1), (R, B, -1, -1)):
        if cy == B and B > H:
            continue
        d.rectangle(sorted_box(cx, cy, cx + dx * arm, cy + dy * wgt), fill=NAVY)
        d.rectangle(sorted_box(cx, cy, cx + dx * wgt, cy + dy * arm), fill=NAVY)

    # reduce to a palette for a smaller PNG; UI art has few colours
    q = canvas.quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    q.save(dst, optimize=True)


def sorted_box(x1, y1, x2, y2):
    return (min(x1, x2), min(y1, y2), max(x1, x2), max(y1, y2))


def main():
    raw, out, fontdir = sys.argv[1], sys.argv[2], sys.argv[3]
    fonts = (os.path.join(fontdir, 'InterTight_700Bold.ttf'), os.path.join(fontdir, 'Inter_500Medium.ttf'))
    for key, (folder, W, H) in DEVICES.items():
        os.makedirs(os.path.join(out, folder), exist_ok=True)
        for src, name, head, sub in FRAMES:
            p = os.path.join(raw, key, src + '.png')
            if not os.path.exists(p):
                print('missing', p)
                continue
            dst = os.path.join(out, folder, name + '.png')
            compose(p, dst, W, H, head, sub, fonts)
            print(dst, os.path.getsize(dst) // 1024, 'KB')


if __name__ == '__main__':
    main()
