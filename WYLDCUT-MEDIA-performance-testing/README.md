# WYLDCUT MEDIA — Director’s Cut V3

[Private testing website](https://wyldcut-media-performance.ripplingleopard32.chatgpt.site) · [Testing branch](https://github.com/yashmharav047/WYLDCUT-MEDIA/tree/performance-testing)

Develop on `performance-testing` under `yashmharav047`. Keep `main` and production Pages settings unchanged without explicit owner approval. The private preview requires the owning ChatGPT account. It is deployed separately and does not update automatically on GitHub pushes.

## Recovery on 21 December 2026

- The new repository started at `f90fe46` with only a README.
- [Recovery point](https://github.com/yashmharav047/WYLDCUT-MEDIA/commit/b0daae74ee262cab9d9648c6318fdf67983fa0d9) imports the historical performance branch at `20ac08f`.
- [Optimized build](https://github.com/yashmharav047/WYLDCUT-MEDIA/commit/85ac1a98172cf560fdfe29c8aca9bcd79d3165f0) corresponds to local `f20feee`. The 13 runtime files match private preview version 3, hosting commit `6c93d75`.
- The original 92-commit history, legacy animated hero fallback and its standalone autoplay diagnostic are in WYLDCUT-Performance-Recovery.zip. This repository uses snapshot commits. Neither archived file is needed for the homepage.

## Development

Run `python -m http.server 8000` at the repository root and visit http://localhost:8000/. Use an HTTP server for module loading.

The opening is manually scroll-driven. Preserve the original SVG logo, typography, camera visuals and footage. The masked title and hero share one video element. The indexed MP4 retains the original 668 frames and timestamps. Still posters support reduced motion and blocked autoplay. Keep the introductory 3D lens disabled. The separate Optical Journey and particle finale use lazy-loaded Three.js r170 with one renderer, instanced barrel ribs and offscreen suspension. GSAP and ScrollTrigger drive the chapter transitions.

## Testing

Install Python Playwright and its Chromium and WebKit browsers. Run `python tests/smoke.py chromium` and `python tests/smoke.py webkit`. Use CHROME_BIN for Chrome with H.264 support if needed. The tests intercept requests and exclude remote photos.

The eight local functional cases passed on Chrome for Testing 151 and Linux WebKit 26.5. Both engines looped the full 26.72-second hero from local files. Simulated network playback stalled near 18.6 seconds in Linux WebKit. Verify real byte-range delivery, looping and repeated reverse scrolling on the signed-in preview in Safari on macOS and iOS before any production decision. Slow frames remain in the Chrome measurements.

## Sources and assets

Titan Studios (https://titanstudios.vercel.app/) is the primary presentation reference; Kronos and Igloo inform interaction and rendering techniques. No reference site branding or source code was copied into the page. The Three.js distribution is used with its retained MIT header; GSAP files retain their standard-license headers.
Illustrative photography: Pexels (photo IDs 8088381, 38058993, 40680178) and Unsplash. Stock footage: Ron Lach, Pexels video 9810801, https://www.pexels.com/video/a-cameraman-taking-the-movie-scene-9810801/ . The site uses local MP4 files and local still posters. No assets are represented as WYLDCUT client work.
The enquiry form downloads a local draft. No email, CMS or backend is connected.
