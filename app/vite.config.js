import { defineConfig } from 'vite';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const isolationHeaders = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
};

function pdfRoutes() {
  const rewrite = (req, _res, next) => {
    if (!req.url) return next();
    const [pathname, query = ''] = req.url.split('?');
    if (/^\/pdf\/(?:[a-z]{2}(?:-[a-z]{2})?\/?)?$/i.test(pathname)) {
      const directory = pathname.replace(/\/$/, '');
      req.url = `${directory}/index.html${query ? `?${query}` : ''}`;
    } else if (/^\/pdf\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?[a-z0-9-]+\/?$/i.test(pathname)) {
      const page = pathname.replace(/^\/pdf\//, '').replace(/\/$/, '');
      if (existsSync(resolve(__dirname, 'public', 'pdf', `${page}.html`))) {
        req.url = `/pdf/${page}.html${query ? `?${query}` : ''}`;
      }
    }
    next();
  };
  return {
    name: 'nlqh-pdf-routes',
    configureServer(server) {
      server.middlewares.use(rewrite);
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewrite);
    },
  };
}

// Share the shipped Mote renderer and motion state machine without modifying the demo files.
function siteMoteEngine() {
  const id = 'virtual:site-mote-engine';
  const resolved = '\0' + id;
  return {
    name: 'site-mote-engine',
    resolveId(source) { if (source === id) return resolved; },
    load(source) {
      if (source !== resolved) return;
      return ['pose.js', 'ink.js', 'follow.js'].map(name => {
        const file = resolve(__dirname, 'public', 'mote', 'runtime', name);
        this.addWatchFile(file);
        return readFileSync(file, 'utf8');
      }).join('\n;\n') + '\nexport { Mote };';
    },
  };
}

export default defineConfig({
  plugins: [pdfRoutes(), siteMoteEngine()],
  server: { headers: isolationHeaders },
  preview: { headers: isolationHeaders },
});
