# Media Tools – acceptance and operation

- Base: 5f3dbb77638c634e563dd036c47e7a30b506e12c (verified remote main on 2026-12-28).
- Separate Mote navigation change: 19d0182 (only app/public/mote/index.html). Runtime files unchanged; 'Lab' back link goes directly in the same tab to /#/games, preserving Mote internal home.
- New routes: #/downloads/video and #/downloads/audio. 2 links on the existing #/downloads section. No new hosting service, accounts, server proxy, keys, or paid dependency.

## Download behavior

X: FxEmbed public status metadata (GET/no credentials, 12s timeout, source disclosure) and official video.twimg.com MP4 media, with user rights confirmation. URL allowlists prevent arbitrary proxying and protected-account response is rejected. For a shared post with no accessible metadata, open the original post as fallback. For X GIFs, MP4 is the platform's original video container; no GIF re-encoding currently.
Douyin / Bilibili: platform links are recognized; creator-authorized direct media URLs may download directly if CORS permits, with browser open-original fallback. Short/share post links expose truthful official save/cache/export routes, not generalized scraping, credentials, paid media or bypass. No third-party processing service beyond FxEmbed metadata.
Nothing automatically loads media or sends a link on entry; user submits the source.

## Audio behavior

Files explicitly chosen or dropped by the user only. Limit 12 per batch, 128 MB each, decoded duration <=30 minutes and <=2 channels. Standard NCM container parsed locally using its public format; malformed or unsupported/additional-access-control files fail. No music URL, online account, music API, external acquisition or upload. Actual audio signatures checked; existing MP3 payload exported byte-identically; FLAC/WAV/OGG/M4A decoded by the browser and encoded to real MP3 by a separate Worker (128/192/320 kbps). Browser audio decoder support varies; failed types produce a per-file error. Filenames come from selected file names. Standard format only; cover art and metadata not reconstructed, internal audio tags preserved if original MP3 bytes contain them. Separate original inputs are never changed.
LAME 1.2.7 unmodified standalone module under LGPL-3.0; source/instructions/full notices at /media-tools/NOTICE.txt. CryptoJS 4.2.0 MIT. No music samples committed; tests generate silence.

## Reproduce

From app: `npm ci`; `node --test tests/media-tools.test.mjs`; `npm run build`; `npm run preview -- --host 127.0.0.1 --port 4428 --strictPort`.
To run browser acceptance, install playwright@1.62.1 into the root workspace ignored tmp/browser-check directory (npm --prefix tmp/browser-check install --no-save playwright@1.62.1), ensure Chrome + ffmpeg/ffprobe, then run `node tests/media-tools.browser.mjs` from app. Optional MEDIA_TEST_PROXY and MEDIA_TOOLS_TEST_URL env vars. The actual user example X animated GIF is confirmed silent; no other external audio or music is used. If source metadata provider temporarily fails, set MEDIA_TEST_REPLAY_X=1 only after real example MP4 is already in ignored tmp/media-tools-qa/x-example-silent.mp4; replay uses known observed metadata and the same actual silent file, not an invented network success.

## Verified 2026-12-28

- Unit tests: 3 suites pass (link host/visible public status/invalid host, format byte-exact extraction and malformed data).
- Production Vite build passes.
- Real Chrome 1440x900 and 390x844 views load; zero JS errors; no horizontal overflow on Tools, Video, Audio and Mote; desktop and mobile return from /mote/#play to /#/games in the same tab.
- Real X metadata returned 200 with ACAO *, direct origin HEAD returned video/mp4 and valid CORS for https://nlqh.online; first browser attempt successfully downloaded example X MP4, 172105 bytes, H264 240x470, only video stream, 14.63 s; source on second attempt timed out, so subsequent regression uses independently saved bytes. It has no protected music or audio track. UI handles result and timeouts.
- Browser batch conversion uses generated 1s silence; local NCM MP3 payload yields byte-identical 16971-byte MP3, NCM FLAC and WAV actual 24768-byte MP3 (ffprobe codec_mp3, 1.032s @ 48 kHz), corrupt NCM correctly failed. No external network requests during local conversion (only same-origin code assets).
- Browser checks recognize Douyin/Bilibili short/share links, return official routes and working href; generalized extraction not claimed. Direct files work only where the source allows browser download or direct navigation.
- QA screenshots and result JSON in ignored tmp/media-tools-qa. Code/fixtures generation only committed, not resulting media/assets downloaded externally. No deployment.

### Standard cover frame compatibility
The parser uses CRC32 + flag, reserved cover frame length, actual image length, then takes the entire frame. The newer padded no-cover case and nonempty cover shorter than reserved frame are independently synthesized and unit checked, malformed image size > frame rejected. The browser's NCM-FLAC fixture now contains a 7680-byte zero-image cover padding frame and still decodes real MP3. No cover fetched. Reference https://github.com/taurusxin/ncmdump and https://github.com/lovstudio/ncm2mp3-skill/blob/main/references/ncm-format.md.
