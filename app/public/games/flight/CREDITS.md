# 自由飞行 / Petalwake Lite
An independently adapted free-flight edition of [Petalwake by Jacob Miller](https://github.com/jjcm/petalwake), MIT.
Upstream flight-first revision: 8b773736f40388e88218a82ff9ed69608592acd6.
Original runtime, shaders, flight and camera, wind and meadow/particles, terrain, rider and prop assets retained under the upstream license notice. Original README credits Three.js r187 (MIT, bundled license), meshoptimizer (MIT, Arseny Kapoulkine), Meshy and fal for generated models/materials. Removed external Google Fonts references. Asset credits retained; verify any third-party generation terms before public commercial distribution. This is an adaptation, not an original reimplementation or official release.
Local changes: no tasks or collectible seeds, unrestricted boost, simplified HUD; separate left flight stick and right swipe camera, persistent offset plus recenter, throttle and brake. Mobile lower meadow density and 2048x2048 height field (3m sampling); original 4096x4096 remains in git. Full render and wind wake unchanged otherwise. Sound is upstream procedural environmental noise, no soundtrack; no external audio files.


Music: Breeze over the meadows, original procedural offline composition for this project, rendered from review/compose-flight-score.py; no third-party recordings, lyrics, melodies or source audio used.

SFX: original offline synthesized hyper-flight air-pressure burst (review/compose-hyper-burst.py); no external recording. Not a physically accurate supersonic event.

Hyper-burst additional transient: Sonic Boom, qubodup, Freesound https://freesound.org/people/qubodup/sounds/182050/ (CC0 1.0, uploader states US Government public-domain source). Public HQ sample, cropped 0.77–2.15s, EQ + fade, mixed with original air-pressure sound. No music.
