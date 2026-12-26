import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import solidPlugin from "vite-plugin-solid";

const clientFolder = path.dirname(fileURLToPath(import.meta.url));

// La misma página funciona con tres "puertas de datos" distintas:
//   production  el servidor de este proyecto (Node + SQLite)
//   firebase    Firebase Hosting + Authentication + Firestore
//   claude      la versión publicada dentro de Claude
const versions = {
  production: { gatewayFile: "httpGateway.js", outputFolder: "dist" },
  development: { gatewayFile: "httpGateway.js", outputFolder: "dist" },
  firebase: { gatewayFile: "firebaseGateway.js", outputFolder: "dist-firebase" },
  claude: { gatewayFile: "claudeGateway.js", outputFolder: "dist-claude" },
};

export default defineConfig(({ mode }) => {
  const version = versions[mode];
  const isClaudeVersion = mode === "claude";
  // Nombres fijos en la versión de Claude, para poder actualizar los mismos archivos.
  const claudeFileNames = { entryFileNames: "assets/agendadog.js", assetFileNames: "assets/[name][extname]" };

  return {
    root: clientFolder,
    base: "./",
    publicDir: isClaudeVersion ? false : "public",
    plugins: [
      solidPlugin(),
      {
        name: "version-html",
        transformIndexHtml: (html) => (isClaudeVersion
          ? html.replace(/\s*<!-- solo-web -->[\s\S]*?<!-- fin-solo-web -->/, "")
          : html.replace(/\s*<meta name="claude:search"[^>]*>/, "")),
      },
      {
        name: "sin-crossorigin", enforce: "post",
        transformIndexHtml: { order: "post", handler: (html) => (isClaudeVersion ? html.replaceAll(" crossorigin", "") : html) },
      },
    ],
    resolve: { alias: { "#gateway": path.join(clientFolder, "src/gateways", version.gatewayFile) } },
    build: {
      outDir: path.join(clientFolder, "..", version.outputFolder),
      emptyOutDir: true, assetsInlineLimit: 0, target: "es2022", minify: !isClaudeVersion, modulePreload: { polyfill: false }, chunkSizeWarningLimit: 900,
      ...(isClaudeVersion && { rollupOptions: { output: claudeFileNames } }),
    },
    server: { port: 5173, host: true, fs: { allow: [path.join(clientFolder, "..")] }, proxy: { "/api": "http://localhost:3000" } },
  };
});
