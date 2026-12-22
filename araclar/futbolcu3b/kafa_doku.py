# Kafa dokuları: python kafa_doku.py <rocketbox figürleri klasörü> <çıktı.webp>. Beş kafa ve iki saç dokusu tek atlasta (3x2 kare). Kaynak: Microsoft Rocketbox (MIT)
import sys, glob
from PIL import Image, ImageFilter
K, CIK = sys.argv[1:3]; B = 512; A = Image.new('RGBA', (B * 3, B * 2))
bul = lambda a, t: Image.open(glob.glob(f'{K}/Male_Adult_{a}/[Tt]extures/*_{t}_color.tga')[0])
for a, x, y in (('07', 0, 0), ('08', 1, 0), ('20', 2, 0), ('13', 0, 1), ('03', 1, 1)): im = bul(a, 'head').convert('RGB').resize((B, B), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2, 60, 2)); im.putalpha(255); A.paste(im, (x * B, y * B))
for a, x in (('07', 0), ('08', 1)): A.paste(bul(a, 'opacity').convert('RGBA').resize((B // 2, B), Image.LANCZOS), (2 * B + x * B // 2, B))
A.save(CIK, quality=84, method=6, exact=True)
for a in ('07', '08', '20', '13', '03'): im = bul(a, 'head').convert('RGB').resize((256, 256)).crop((100, 118, 156, 138)).resize((1, 1), Image.BOX); print(a, 'boyun rengi #%02x%02x%02x' % im.getpixel((0, 0)))
