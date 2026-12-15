import react from '@vitejs/plugin-react';
import { copyFileSync } from 'fs';
import { join } from 'path';
import { defineConfig, loadEnv, type Plugin } from 'vite';

const VENDOR_CHUNKS: Record<string, string> = {
  react: 'react-vendor',
  'react-dom': 'react-vendor',
  'react-router': 'react-vendor',
  'react-router-dom': 'react-vendor',
  scheduler: 'react-vendor',
  primereact: 'prime-vendor',
  primeicons: 'prime-vendor',
  i18next: 'i18n-vendor',
  'react-i18next': 'i18n-vendor',
  'i18next-browser-languagedetector': 'i18n-vendor',
  'i18next-http-backend': 'i18n-vendor',
};

const vendorChunk = (id: string): string | undefined => {
  const packageName = id.match(/.*node_modules[\\/]((?:@[^\\/]+[\\/])?[^\\/]+)/)?.[1];
  return packageName ? (VENDOR_CHUNKS[packageName] ?? 'vendor') : undefined;
};

// GitHub Pages answers unknown paths with 404.html, so a copy of the app lets the router handle deep links.
const spaFallbackPlugin = (): Plugin => ({
  name: 'spa-fallback',
  apply: 'build',
  closeBundle() {
    const dist = join(process.cwd(), 'dist');
    copyFileSync(join(dist, 'index.html'), join(dist, '404.html'));
  },
});

// GitHub Pages cannot set response headers, so the policy goes into a <meta> tag of the production build.
// An injected script can neither load code from another origin nor send the session token anywhere but the API.
// Dev mode is left out because Vite injects inline scripts there.
const cspPlugin = (apiUrl: string): Plugin => {
  let apiOrigin = '';
  try {
    apiOrigin = new URL(apiUrl).origin;
  } catch {
    throw new Error(`VITE_API_URL must be an origin like https://api.example.com, got "${apiUrl}"`);
  }
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    // PrimeReact sets some styles through the style attribute.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self' ${apiOrigin}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
  return {
    name: 'csp-meta',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(
        '<meta charset="UTF-8" />',
        `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`
      );
    },
  };
};

export default defineConfig(({ mode }) => ({
  base: '/cardlesson/',
  plugins: [
    react(),
    spaFallbackPlugin(),
    cspPlugin(loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL || 'http://localhost:8080'),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks: vendorChunk,
      },
    },
    chunkSizeWarningLimit: 1000,
  },
}));
