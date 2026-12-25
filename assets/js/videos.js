/*
  Rust Blade — video list for watch.html.
  Add a video: put the .mp4 (H.264) and a poster .jpg in assets/video/, then add an entry.
  The first entry is the default. Share links look like watch.html?v=<id>&t=<seconds>.
*/
window.RB_VIDEOS = [
  {
    id: "duel",
    title: "The duel, animated",
    kicker: "Chapter 1 · Hollow Ren",
    description: "Ren and his stick against Tobari Shinsuke and Breath of Ruin, Sovereign Blade No. 74.",
    src: "assets/video/rust-blade-duel.mp4",
    poster: "assets/video/duel-poster.jpg",
    duration: "0:41",
    added: "2026-12-25"
  }
];
