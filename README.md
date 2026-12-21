# Rust Blade — manga reading website

A plain website (HTML, CSS and JavaScript, no build step) for reading Rust Blade.

## Look at it on your computer
1. Unzip the folder.
2. Double-click `index.html`. It opens in your browser and works offline.

(Use Chrome, Edge, Firefox or Safari. Everything, including the reader, works straight from the folder.)

## What's in it
- `index.html`: the home page (opening hammer strike, prologue, story, chapters, page reel, characters, Sabimaru, final call to read).
- `read.html`: the reader. Open a chapter with `read.html?c=1`, or a page with `read.html?c=1&p=12`.
  - **Pages mode:** one page at a time, right to left like printed manga (switch to left to right with the button). Tap or click the sides, swipe, or use the arrow keys. Double-tap or pinch to zoom.
  - **Scroll mode:** all pages in one long column, best on phones (the default on small screens).
  - Page grid (G), full screen (F), switch mode (M). The reader remembers where each visitor stopped.
- `chapters/ch01/`: Chapter 1's 57 pages as web-sized `.webp` files plus thumbnails.
- `assets/js/data.js`: the chapter list. Titles, blurbs and "coming soon" are set here.

## Add a new chapter
With Python 3 and Pillow installed (`pip install pillow`), from this folder:

```
python tools/add_chapter.py 2 "Beneath the Forge" "path/to/your chapter 2 pages"
```

Page files must sort in reading order (page-01.png, page-02.png …). The script makes the web pages, thumbnails and cover, and switches the chapter from "coming soon" to "out" in `data.js`.
Then update the line "Chapter 2 · Beneath the Forge · coming soon" in the Sabimaru section of `index.html`.

## Put it online
The site is static, so free hosts work:
- **Cloudflare:** drag the whole folder onto https://cloudflare.com/drop (or create a Pages project). Add your domain later under the project's Custom domains.
- **Netlify:** drag the folder onto https://app.netlify.com/drop, then add your domain in Domain settings.

Upload the folder that contains `index.html`, not the zip.

## Credits
Fonts: Anton, Barlow, Barlow Condensed and Shippori Mincho B1, all under the SIL Open Font License (licences in `assets/fonts/`).
All artwork and story © Rust Blade.
