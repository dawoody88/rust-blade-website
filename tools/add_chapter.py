"""
Add a new Rust Blade chapter to the website.

Usage (from the website folder):
    python tools/add_chapter.py 2 "Beneath the Forge" path/to/chapter-2-pages

The pages folder should hold PNG or JPG files named so they sort in order
(page-01.png, page-02.png ...). The script makes web-sized pages and thumbnails
in chapters/ch02/ and marks the chapter as out in assets/js/data.js.
Needs Python 3 and Pillow (pip install pillow).
"""
import sys, re, json
from pathlib import Path
from PIL import Image

def main():
    if len(sys.argv) < 4:
        print(__doc__); sys.exit(1)
    n, title, src = int(sys.argv[1]), sys.argv[2], Path(sys.argv[3])
    root = Path(__file__).resolve().parent.parent
    files = sorted(p for p in src.iterdir() if p.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp"))
    if not files:
        sys.exit(f"No images found in {src}")
    out = root / "chapters" / f"ch{n:02d}"
    out.mkdir(parents=True, exist_ok=True)
    for i, f in enumerate(files, 1):
        im = Image.open(f)
        im = im.convert("L") if im.mode in ("L", "LA") else im.convert("RGB")
        if im.width > 1200:
            im = im.resize((1200, round(im.height * 1200 / im.width)), Image.LANCZOS)
        im.save(out / f"{i:03d}.webp", quality=88, method=4)
        im.resize((200, round(im.height * 200 / im.width)), Image.LANCZOS).save(out / f"t{i:03d}.webp", quality=75)
        print(f"page {i}: {f.name}")
    cover = root / "assets" / "img" / f"cover-ch{n:02d}.webp"
    first = Image.open(files[0]).convert("RGB")
    first.resize((600, round(first.height * 600 / first.width)), Image.LANCZOS).save(cover, quality=85)

    data = root / "assets" / "js" / "data.js"
    js = data.read_text(encoding="utf-8")
    entry = (f'{{\n      n: {n},\n      title: {json.dumps(title)},\n      pages: {len(files)},\n'
             f'      dir: "chapters/ch{n:02d}",\n      cover: "assets/img/cover-ch{n:02d}.webp",\n'
             f'      blurb: "",\n      status: "out"\n    }}')
    pat = re.compile(r"\{\s*n:\s*%d,.*?\n    \}" % n, re.S)
    if pat.search(js):
        old = pat.search(js).group(0)
        blurb = re.search(r'blurb:\s*(".*?")', old)
        if blurb:
            entry = entry.replace('blurb: ""', f"blurb: {blurb.group(1)}")
        js = pat.sub(lambda m: entry, js, count=1)
    else:
        js = re.sub(r"\n  \]\n\};", ",\n    " + entry + "\n  ]\n};", js, count=1)
    data.write_text(js, encoding="utf-8")
    print(f"Chapter {n} added with {len(files)} pages. Write its blurb in assets/js/data.js.")

if __name__ == "__main__":
    main()
