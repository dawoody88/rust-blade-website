/*
  Rust Blade — chapter list.
  To add a chapter: put its pages in chapters/chNN/ as 001.webp, 002.webp ...
  (and thumbnails t001.webp ...), then add an entry below.
  tools/add_chapter.py does both steps for you.
*/
window.RB = {
  title: "Rust Blade",
  // Reading direction for paged mode: "rtl" (manga, right to left) or "ltr".
  direction: "rtl",
  chapters: [
    {
      n: 1,
      title: "Hollow Ren",
      pages: 57,
      dir: "chapters/ch01",
      cover: "assets/img/cover-ch01.webp",
      blurb: "In a village on the edge of the Ashlands, a forge kid with no blade of his own picks a fight he can't win.",
      status: "out"
    },
    {
      n: 2,
      title: "Beneath the Forge",
      pages: 0,
      dir: "chapters/ch02",
      cover: "assets/img/cover-ch02.webp",
      blurb: "Something has been waiting under the Tetsuno forge.",
      status: "soon"
    }
  ]
};
