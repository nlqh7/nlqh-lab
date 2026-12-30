# 小恐龙 / 荒野单跳 — H5 candidate
Base: upstream BSD-3-Clause mirror https://github.com/wayou/t-rex-runner, commit 5455bfa408ec6b707c7300ff194b7390733a766d, Chromium source https://chromium.googlesource.com/chromium/src/+/refs/heads/main/components/neterror/resources/dino_game/.
The exact original repository is preserved; this subfolder is an independent candidate. Retains Chromium runner and original sprite assets, paired with upstream LICENSE and Chromium LICENSE. Removes external fonts, audio data, and the original overlay. No Google endorsement.
Single tap or space/up/enter; fixed jump. Duck disabled. Pterodactyl height is only low jumpable or high passable, avoiding middle mandatory-duck obstacles; both desktop and mobile align. No external resources. Candidate not sent to Douyin. Review account eligibility, official SDK, feed safe area and platform review before submitting.

V2 2026-12-29: classic monochrome UI, one-tap start without WebKit animation dependency, resize does not stop active game, local best restored, simulated iPhone restart clock handled. Actual Chromium QA: 320x640, 390x844 (touch and iPhone UA), 1440x900 keyboard; each starts, encounters obstacles, crashes, restarts, jumps again, reloads with best preserved; 0 page errors or external requests. No Douyin submission.

NLQH web edition: ArrowDown / touch-and-hold right side ducks; left side or Space jumps. Middle pterodactyl height restored.
