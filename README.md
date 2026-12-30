# NLQH Lab

[![CI](https://github.com/nlqh7/nlqh-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/nlqh7/nlqh-lab/actions/workflows/ci.yml)

Personal tools, experiments, and ideas at [nlqh.online](https://nlqh.online).

## Projects in this repository

- `app/`: the NLQH Lab main site, built with Vite.
- `references/bentopdf-main/`: the NLQH-adapted BentoPDF source, including its AGPL-3.0 license and modification notes.
- `assemble_pdf.py`: assembles the PDF module into the main site and splits large engine assets to comply with Cloudflare Pages limits.
- `.github/workflows/ci.yml`: installs locked dependencies and verifies a complete production build on every push and pull request.

## Local development

Requirements: Node.js 22.12 or newer, Python 3.12 or newer, and npm.

```bash
npm run ci:install
npm run build
```

For the main-site development server:

```bash
npm --prefix app run dev
```

## Adding a collection entry

Add a topic to `app/src/catalog.js` with a stable slug, Chinese title, short description, categories, and search keywords. An existing tool can use a direct `href`. For a new local view, add its route and cleanup in `app/src/main.js`. Use the optional `art` key to reuse a print from `app/src/covers.js`, or supply a new illustration there. Categories and both directory layouts use this same list. The six pins on the illustrated home screen are curated separately in `app/src/coast.js`. Their order maps to `app/public/stamps.webp`. Keep new topics in the searchable directory unless they should replace a shortcut. The landing page uses two aligned coastal paintings and independent canvas animation. Use the moon button to switch scenes, click the paper airplane to launch it, or press `/` to search.

Keep unavailable tools out of the main catalog. The five-card draw in `app/src/discovery.js` uses a separate pool of playable or immediately usable actions. The tearing and dealing interaction is inspired by [Yash’s Card pack](https://holo.yashb.xyz/). The spring model, segmented foil seal, synthesizer and character sprites are adapted from [PRISM](https://github.com/Lone3m-tech/prism-holo-pack) under MIT, with card foil rendering by [cards-css](https://github.com/kongyo2/cards-css).

## Ability challenges

Open `/#/games` to play eight browser-based reaction, speed and memory challenges. They are original implementations inspired by the publicly described test mechanics at [Human Benchmark](https://humanbenchmark.com/), with original artwork, wording and word/passage lists. No Human Benchmark implementation, scores or percentile data are included. Personal bests are stored locally; timing depends on browser, hardware and device. The site's animated cursor is suppressed inside the test field to keep pointing and timing consistent.
## Standalone arcade

The arcade links to the original free-flight browser runtime (Petalwake MIT adaptation, see games/flight/CREDITS.md), the Chromium BSD dinosaur runner, five-second local timing challenge, and Snowbody (third-party shared Claude artifact, see games/snowbody/CREDITS.md). These load independently of the main site; no embedded Claude page. Private flight preview extras and user-supplied soundtrack are not included.

## Mote playground

Open `/#/games` then Mote, or visit `/mote/index.html#play`. The independent Mote demo is delivered as a minified browser build of revision `41a1cb09c577f235401fe8990aa3026c50f3d2b5`, without source maps. The HTML adds a return link to NLQH Lab and the site favicon. Its separately maintained development repository, research files and original-site resources are excluded. The Mote demo has a separate distribution notice in `app/public/mote/NOTICE.txt`; this delivery build is not part of the site AGPL source. All interactions are local to the browser.

## Motion Atlas

Open `/#/interfaces` for the interactive gallery. Each title opens the corresponding editor. The separate UI demos are available at `/#/interfaces?filter=all`. Parameterized links such as `/#/interfaces?effect=spring&damping=24` can be shared. The playground previews the same browser module it shows and exports. Adjusted downloads embed the selected defaults.

For agents, fetch `/motion/registry.json`, select an item using its group, keywords and use case, then resolve `module` and `preview` relative to the registry URL. Verify the SHA-256 of the original module. Mount it in an empty container with an explicit height, call `fx.update(options)` to adjust it and `fx.destroy()` on unmount. Check the interaction against the item's `check` field.

The site adapts 46 standalone examples from Motion Atlas revision `38d849fbed1be9e2cfbc781d5fb36f0c3f2c4a63`. The sync step applies the designs in `app/motion-art.mjs` to each module. The registry records both `upstreamSha256` and the distributed module's `sha256`. To refresh, build the reviewed upstream project, then run `node app/sync-motion.mjs <atlas-project-root>` here. The script checks the selected modules before writing them, omits note references and rewrites preview links. Run `node app/sync-motion.mjs` without an upstream path or environment variable to verify the local snapshot. No private site, notes or local paths are required at runtime.

## Deployment

Cloudflare Pages runs `npm run build:cloudflare` and publishes `app/dist`. The `main` branch deploys to production; other branches and pull requests can use preview deployments. All repository paths are watched so source and workflow changes trigger a deployment. The Cloudflare GitHub App is authorized for this repository, allowing pushes to be received automatically. Deployment status is visible in Cloudflare Pages and GitHub commit checks. GitHub Actions performs CI build validation independently and does not create a competing deployment.

## Licensing and credits

The integrated PDF workshop is adapted from [BentoPDF](https://github.com/alam00000/bentopdf) under AGPL-3.0. Upstream license, third-party notices, and NLQH modification records are retained in the repository and the published source offer. Other third-party credits are listed in `app/THIRD_PARTY_NOTICES.md`.
