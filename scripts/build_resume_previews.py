"""Regenerate faithful vector previews after editing either public resume PDF.

Requires PyMuPDF locally; deployment builds only verify the checked-in hashes.
"""
import hashlib
import json
from pathlib import Path

import fitz

root = Path(__file__).resolve().parent.parent
output = root / 'public' / 'resume'
output.mkdir(parents=True, exist_ok=True)
manifest = {}
for language, filename in [('en', 'Resume.pdf'), ('zh', 'Resume-zh.pdf')]:
    source = root / 'public' / filename
    document = fitz.open(source)
    pages = []
    for index, page in enumerate(document):
        name = f'{language}-{index + 1}.svg'
        svg = page.get_svg_image(text_as_path=True)
        svg_hash = hashlib.sha256(svg.encode('utf-8')).hexdigest()
        (output / name).write_bytes(svg.encode('utf-8'))
        links = []
        for link in page.get_links():
            uri, rect = link.get('uri', ''), link.get('from')
            if rect and uri.startswith(('https://', 'http://', 'mailto:')):
                links.append({'href': uri, 'x': rect.x0 / page.rect.width, 'y': rect.y0 / page.rect.height, 'width': rect.width / page.rect.width, 'height': rect.height / page.rect.height})
        pages.append({'src': f'/resume/{name}?v={svg_hash[:12]}', 'sha256': svg_hash, 'width': page.rect.width, 'height': page.rect.height, 'text': page.get_text(), 'links': links})
    manifest[language] = {'pdf': f'/{filename}', 'sha256': hashlib.sha256(source.read_bytes()).hexdigest(), 'pages': pages}
(output / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
print('Generated resume vector previews:', ', '.join(f'{language}: {len(doc["pages"])} page(s)' for language, doc in manifest.items()))
