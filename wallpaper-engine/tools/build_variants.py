#!/usr/bin/env python3
"""Empaqueta las versiones de tools/variants.json en wallpaper-engine/dist/.

Cada versión es una copia de next-level-visualizer/ con otros valores por defecto, su propio título,
su propia vista previa y una carpeta (y un .zip) con un nombre distinto, para poder instalarlas todas
a la vez en Wallpaper Engine sin que se reemplacen entre sí. Con "logo": "<nombre>" la versión lleva
el logo de wallpaper-engine/logos/<nombre>/ (logo.png y su silhouette.js, generado con
silhouette_contours.py) en lugar del logo de next-level-visualizer/.

Uso: python3 wallpaper-engine/tools/build_variants.py [NL-11 NL-12 ...]   (necesita Node con Playwright y Pillow)
Sin argumentos empaqueta todas; con argumentos, solo las que empiezan así. versiones.jpg reúne
siempre todas las que hay en dist/.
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
LOGOS = ROOT / 'logos'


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
    if v.get('logo'):
        logo_dir = LOGOS / v['logo']
        for src, dst in ((logo_dir / 'logo.png', folder / 'assets' / 'logo.png'),
                         (logo_dir / 'silhouette.js', folder / 'js' / 'silhouette.js')):
            if not src.is_file():
                sys.exit(f'{name}: falta {src}')
            shutil.copyfile(src, dst)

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
    only = tuple(sys.argv[1:])
    DIST.mkdir(exist_ok=True)
    for v in variants:
        if not only or v['name'].startswith(only):
            build_variant(v)
    built, previews = [], []
    for v in variants:
        zip_path = DIST / f"{v['name']}.zip"
        if not zip_path.is_file():
            continue
        with zipfile.ZipFile(zip_path) as z, z.open(f"{v['name']}/preview.jpg") as f:
            previews.append(Image.open(f).convert('RGB'))
        built.append(v)
    contact_sheet(built, previews, DIST / 'versiones.jpg')
    print('versiones.jpg')


if __name__ == '__main__':
    main()
