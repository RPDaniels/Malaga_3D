# half-size ground, edges and rooms for the light (phone) version; run from the working copy root after bake_street.py or pack_rooms.py
from PIL import Image
D = 'site/data/'
for f in ('edges', 'ground'):
    im = Image.open(D + f + '.webp'); im.resize((im.width // 2, im.height // 2), Image.BOX).save(D + f + '_s.webp', lossless=True, quality=60, method=4)
Image.open(D + 'rooms.webp').resize((2048, 1976), Image.LANCZOS).save(D + 'rooms_s.webp', quality=82, method=5, exact=True)
