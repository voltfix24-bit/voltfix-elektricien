import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

/** Zet stijl en script in de pagina zelf, zodat het één los bestand is. */
const eenBestand = (): Plugin => ({
  name: "een-bestand",
  enforce: "post",
  generateBundle(_o, bundel) {
    const pagina = bundel["index.html"];
    if (pagina?.type !== "asset") return;
    let html = String(pagina.source);
    for (const [naam, deel] of Object.entries(bundel)) {
      if (deel.type === "chunk") {
        const code = deel.code.replace(/<\/script/gi, "<\\/script");
        html = html
          .replace(/<script type="module"[^>]*><\/script>/, "")
          .replace("</body>", () => `<script type="module">\n${code}</script>\n</body>`);
        delete bundel[naam];
      } else if (naam.endsWith(".css")) {
        html = html.replace(
          new RegExp(`<link rel="stylesheet"[^>]*${naam.split("/").pop()}[^>]*>`),
          () => `<style>\n${String(deel.source)}</style>`,
        );
        delete bundel[naam];
      }
    }
    pagina.source = html;
  },
});

export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  base: "./",
  publicDir: false,
  css: { postcss: { plugins: [] } },
  define: { "process.env.NODE_ENV": '"production"' },
  resolve: { alias: { "@": fileURLToPath(new URL("../../src", import.meta.url)) } },
  plugins: [react(), eenBestand()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    assetsInlineLimit: 100_000,
    minify: false,
    cssMinify: false,
    target: "es2022",
    cssTarget: "safari17.2",
    modulePreload: false,
  },
});
