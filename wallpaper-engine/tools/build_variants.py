#!/usr/bin/env python3
"""Empaqueta las versiones de tools/variants.json en wallpaper-engine/dist/.

Cada versión es una copia de next-level-visualizer/ con otros valores por defecto, su propio título,
su propia vista previa y una carpeta (y un .zip) con un nombre distinto, para poder instalarlas todas
a la vez en Wallpaper Engine sin que se reemplacen entre sí.

Uso: python3 wallpaper-engine/tools/build_variants.py   (necesita Node con Playwright y Pillow)
"""
import json
import re
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'next-level-visualizer'
DIST = ROOT / 'dist'
TOOLS = ROOT / 'tools'


def js_literal(v):
    if isinstance(v, bool):
        return 'true' if v else 'false'
    if isinstance(v, (int, float)):
        return repr(v)
    return "'" + str(v) + "'"


def patch_js_defaults(js_path, props):
    """Cambia los valores por defecto del objeto cfg de visualizer.js (para abrir index.html en un navegador)."""
    s = js_path.read_text(encoding='utf-8')
    start = s.index('  const cfg = {')
    end = s.index('\n  };', start)
    block = s[start:end]
    for key, value in props.items():
        block, n = re.subn(rf'^(    {key}: ).*,$', lambda m: m.group(1) + js_literal(value) + ',', block, flags=re.M)
        if n != 1:
            sys.exit(f'No encuentro la opción {key} en cfg de visualizer.js')
    js_path.write_text(s[:start] + block + s[end:], encoding='utf-8')


def build_variant(v):
    name = v['name']
    out_dir = DIST / name
    folder = out_dir / name
    shutil.rmtree(out_dir, ignore_errors=True)
    shutil.copytree(SRC, folder)

    project_path = folder / 'project.json'
    project = json.loads(project_path.read_text(encoding='utf-8'))
    project['title'] = v['title']
    for key, value in v['props'].items():
        if key not in project['general']['properties']:
            sys.exit(f'{name}: la opción {key} no existe en project.json')
        project['general']['properties'][key]['value'] = value
    project_path.write_text(json.dumps(project, ensure_ascii=False, indent='\t') + '\n', encoding='utf-8')
    patch_js_defaults(folder / 'js' / 'visualizer.js', v['props'])

    subprocess.run(['node', str(TOOLS / 'render_preview.js'), str(folder), str(folder / 'preview.jpg')], check=True)

    zip_path = DIST / f'{name}.zip'
    zip_path.unlink(missing_ok=True)
    with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for f in sorted(folder.rglob('*')):
            z.write(f, f.relative_to(out_dir).as_posix())
    shutil.rmtree(out_dir)
    print(f'{zip_path.name}  ({zip_path.stat().st_size // 1024} KB)')
    return folder / 'preview.jpg', zip_path


def contact_sheet(variants, previews, out):
    cols, cell, label_h = 5, 360, 46
    rows = (len(variants) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * cell, rows * (cell + label_h)), (8, 10, 16))
    draw = ImageDraw.Draw(sheet)
    font_path = SRC / 'fonts' / 'oswald-latin.woff2'
    try:
        font = ImageFont.truetype(str(font_path), 22)
    except OSError:
        font = ImageFont.load_default()
    for i, (v, img) in enumerate(zip(variants, previews)):
        x, y = (i % cols) * cell, (i // cols) * (cell + label_h)
        sheet.paste(img.resize((cell, cell), Image.LANCZOS), (x, y))
        text = v['title'].replace('Next Level ', '')
        draw.text((x + 12, y + cell + 10), text, fill=(235, 240, 255), font=font)
    sheet.save(out, quality=90)


def main():
    variants = json.loads((TOOLS / 'variants.json').read_text(encoding='utf-8'))['variants']
    DIST.mkdir(exist_ok=True)
    previews = []
    for v in variants:
        _, zip_path = build_variant(v)
        with zipfile.ZipFile(zip_path) as z, z.open(f"{v['name']}/preview.jpg") as f:
            previews.append(Image.open(f).convert('RGB'))
    contact_sheet(variants, previews, DIST / 'versiones.jpg')
    print('versiones.jpg')


if __name__ == '__main__':
    main()
