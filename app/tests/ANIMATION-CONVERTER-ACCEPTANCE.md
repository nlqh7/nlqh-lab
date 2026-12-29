# Animation converter acceptance — 2026-12-29

Scope: existing Video Download tool, local GIF↔MP4 and public X animated GIF when the user confirms saving rights. No uploads, external conversion service, FFmpeg WASM, or homepage codec load. X ordinary videos retain the original MP4 path; only metadata type `gif` offers direct GIF. If CDN CORS fails, user can save their authorized MP4 and use the local tool.

## Implementation
- Worker: browser Mediabunny WebCodecs (MP4 decode / H.264 encode), gifenc quantization, gifuct-js patch composition with restore/clear disposal. Silent visual track only.
- Input limits: 32 MiB, 30 seconds, 4096 px maximum source edge, GIF 900 frames and 80M decoded patch pixels. Output longest edge ≤720 px; MP4 dimensions rounded even, transparent GIF gets white background; GIF sampled at 15 FPS with cumulative centisecond timing.
- Browser: requires supported WebCodecs/OffscreenCanvas and H.264 support for MP4, with user-visible errors. No claims of full Safari/Firefox/iOS hardware support.
- Lazy bundle: production worker 369.53 kB, conversion loader 0.94 kB; no worker requests on home or before converting. Every conversion runs in a disposable worker; progress, cancellation, timeout, bounded input; no music track.
- Third-party notices and full licenses stored with resolver tool, versions locked.

## Actual QA
`npm --prefix app run build` passed.
`node --test app/tests/media-tools.test.mjs`: 3/3 pass (existing resolver and local NCM tests).
`node app/tests/animation-converter.browser.mjs`: Playwright Chrome on Windows, 1440×900 and 390×844; six actual downloads plus two unchanged MP4 originals, both originals byte-identical. Synthetic silent 160×120 15 fps 1.2s source, no protected source media fetched. FFprobe confirmed each output has exactly one video stream, 18 frames, 1.2 seconds, and correct codec (GIF or H.264); signatures GIF89a and ftyp verified. Corrupt GIF, cancellation, source failure fallback, normal-video-only MP4 result, no browser JS errors, no horizontal overflow, and no off-origin local conversion requests passed. Screenshots and results under ignored `tmp/animation-qa`. Metadata service response and X CDN in this QA are simulated with the synthetic fixture; live CDN behavior can vary.
