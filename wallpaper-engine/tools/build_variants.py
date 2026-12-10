#!/usr/bin/env python3
"""Empaqueta las versiones de tools/variants.json en wallpaper-engine/dist/.

Cada versión es una copia de next-level-visualizer/ con otros valores por defecto, su propio título,
su propia vista previa y una carpeta (y un .zip) con un nombre distinto, para poder instalarlas todas
a la vez en Wallpaper Engine sin que se reemplacen entre sí. Con "logo": "<nombre>" la versión lleva
el logo de wallpaper-engine/logos/<nombre>/ (logo.png y su silhouette.js, generado con
silhouette_contours.py) en lugar del logo de next-level-visualizer/ (que se llama "clasico").
Con "logos": [...] la versión lleva además los otros logos de la lista, para la rotación de estilos
(cada estilo usa el logo con el que se diseñó). Con "collage": [...] la vista previa se arma con
las vistas previas de esas otras versiones (ya empaquetadas en dist/).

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


def logo_files(name, logo):
    """Imagen y silueta de un logo: "clasico" es el de next-level-visualizer/, el resto está en logos/."""
    if logo == 'clasico':
        files = SRC / 'assets' / 'logo.png', SRC / 'js' / 'silhouette.js'
    else:
        files = LOGOS / logo / 'logo.png', LOGOS / logo / 'silhouette.js'
    for f in files:
        if not f.is_file():
            sys.exit(f'{name}: falta {f}')
    return files


def install_logos(v, folder):
    """Pone el logo principal de la versión y, si hay más, los demás con su silueta renombrada."""
    name, base = v['name'], v.get('logo', 'clasico')
    png, sil = logo_files(name, base)
    if base != 'clasico':
        shutil.copyfile(png, folder / 'assets' / 'logo.png')
        shutil.copyfile(sil, folder / 'js' / 'silhouette.js')
    sets = {base: ('assets/logo.png', 'NL_SILHOUETTE')}
    tags = []
    for extra in v.get('logos', []):
        if extra in sets:
            continue
        png, sil = logo_files(name, extra)
        var = 'NL_SILHOUETTE_' + re.sub(r'\W', '_', extra).upper()
        shutil.copyfile(png, folder / 'assets' / f'logo-{extra}.png')
        text = sil.read_text(encoding='utf-8')
        if text.count('window.NL_SILHOUETTE =') != 1:
            sys.exit(f'{name}: {sil} no define window.NL_SILHOUETTE')
        (folder / 'js' / f'silhouette-{extra}.js').write_text(text.replace('window.NL_SILHOUETTE =', f'window.{var} ='), encoding='utf-8')
        sets[extra] = (f'assets/logo-{extra}.png', var)
        tags.append(f'<script src="js/silhouette-{extra}.js"></script>\n')
    lines = ''.join(f"  {k}: {{ src: '{src}', sil: '{var}' }},\n" for k, (src, var) in sets.items())
    (folder / 'js' / 'logos.js').write_text(
        '// Logos de esta versión (los genera build_variants.py): imagen y silueta de cada uno.\n'
        f'window.NL_LOGO_SETS = {{\n{lines}}};\n', encoding='utf-8')
    if tags:
        index = folder / 'index.html'
        html, anchor = index.read_text(encoding='utf-8'), '<script src="js/logos.js"></script>'
        if html.count(anchor) != 1:
            sys.exit(f'{name}: index.html no carga js/logos.js')
        index.write_text(html.replace(anchor, ''.join(tags) + anchor), encoding='utf-8')


def dist_preview(name_prefix):
    for zip_path in sorted(DIST.glob(f'{name_prefix}*.zip')):
        with zipfile.ZipFile(zip_path) as z, z.open(f'{zip_path.stem}/preview.jpg') as f:
            return Image.open(f).convert('RGB')
    return None


def collage_preview(v, out):
    """Vista previa 2x2 con cuatro de los estilos que mezcla, y una etiqueta en el centro."""
    tiles = [dist_preview(p) for p in v['collage']]
    if len(tiles) != 4 or None in tiles:
        return False
    size = 1024
    sheet = Image.new('RGB', (size, size))
    for i, img in enumerate(tiles):
        sheet.paste(img.resize((size // 2, size // 2), Image.LANCZOS), ((i % 2) * size // 2, (i // 2) * size // 2))
    draw = ImageDraw.Draw(sheet, 'RGBA')
    draw.line([(size // 2, 0), (size // 2, size)], fill=(0, 0, 0, 255), width=6)
    draw.line([(0, size // 2), (size, size // 2)], fill=(0, 0, 0, 255), width=6)
    try:
        font = ImageFont.truetype(str(SRC / 'fonts' / 'oswald-latin.woff2'), 64)
        small = ImageFont.truetype(str(SRC / 'fonts' / 'oswald-latin.woff2'), 30)
    except OSError:
        font = small = ImageFont.load_default()
    label, sub = v.get('badge', ['MIX', ''])
    w1 = draw.textlength(label, font=font)
    w2 = draw.textlength(sub, font=small) if sub else 0
    bw, bh = max(w1, w2) + 90, 150 if sub else 110
    x0, y0 = (size - bw) / 2, (size - bh) / 2
    draw.rounded_rectangle([x0, y0, x0 + bw, y0 + bh], radius=22, fill=(6, 9, 16, 225), outline=(30, 143, 255, 255), width=4)
    draw.text((size / 2, y0 + 18), label, font=font, fill=(255, 255, 255), anchor='mt')
    if sub:
        draw.text((size / 2, y0 + bh - 20), sub, font=small, fill=(150, 200, 255), anchor='mb')
    sheet.save(out, quality=88)
    return True


def build_variant(v):
    name = v['name']
    out_dir = DIST / name
    folder = out_dir / name
    shutil.rmtree(out_dir, ignore_errors=True)
    shutil.copytree(SRC, folder)
    install_logos(v, folder)

    project_path = folder / 'project.json'
    project = json.loads(project_path.read_text(encoding='utf-8'))
    project['title'] = v['title']
    for key, value in v['props'].items():
        if key not in project['general']['properties']:
            sys.exit(f'{name}: la opción {key} no existe en project.json')
        project['general']['properties'][key]['value'] = value
    project_path.write_text(json.dumps(project, ensure_ascii=False, indent='\t') + '\n', encoding='utf-8')
    patch_js_defaults(folder / 'js' / 'visualizer.js', v['props'])

    if not (v.get('collage') and collage_preview(v, folder / 'preview.jpg')):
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
