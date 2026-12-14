import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'fs';

// Custom plugin to copy manifest.json, icons, and hoist sidebar.html to dist root
function copyManifestAndIcons() {
  return {
    name: 'copy-manifest-and-icons',
    closeBundle() {
      if (!existsSync('dist')) {
        mkdirSync('dist');
      }
      if (existsSync('manifest.json')) {
        copyFileSync('manifest.json', 'dist/manifest.json');
      }
      if (!existsSync('dist/icons')) {
        mkdirSync('dist/icons', { recursive: true });
      }
      // Ensure icons are copied if they exist
      const sizes = [16, 48, 128];
      for (const size of sizes) {
        const srcPath = `public/icons/icon${size}.png`;
        if (existsSync(srcPath)) {
          copyFileSync(srcPath, `dist/icons/icon${size}.png`);
        }
      }
      // Hoist dist/src/sidebar/index.html -> dist/sidebar.html and fix relative asset paths
      const nestedSidebarHtml = resolve('dist', 'src', 'sidebar', 'index.html');
      if (existsSync(nestedSidebarHtml)) {
        const html = readFileSync(nestedSidebarHtml, 'utf8')
          .replace(/(src|href)="(\.\.\/)+assets\//g, '$1="./assets/');
        writeFileSync(resolve('dist', 'sidebar.html'), html, 'utf8');
        rmSync(resolve('dist', 'src'), { recursive: true, force: true });
      }
    }
  };
}

export default defineConfig({
  plugins: [react(), copyManifestAndIcons()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    cssCodeSplit: false,
    rollupOptions: {
      input: {
        sidebar: resolve(__dirname, 'src/sidebar/index.html'),
        background: resolve(__dirname, 'src/background/index.ts'),
        content: resolve(__dirname, 'src/content/index.ts'),
      },
      output: {
        entryFileNames: (chunkInfo) => {
          if (chunkInfo.name === 'background' || chunkInfo.name === 'content') {
            return '[name].js';
          }
          return 'assets/[name].js';
        },
        chunkFileNames: 'assets/[name].js',
        assetFileNames: 'assets/[name].[ext]'
      }
    }
  }
});
