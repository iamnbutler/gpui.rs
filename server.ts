import { serve } from "bun";

const PORT = 3000;

serve({
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url);
    let path = url.pathname;

    // Default to index.html for root path
    if (path === "/") {
      path = "/index.html";
    }

    // Check if requesting a JS file that might have a TS source
    if (path.endsWith(".js")) {
      const tsPath = path.replace(/\.js$/, ".ts");
      const tsFile = Bun.file(`./src${tsPath}`);

      if (await tsFile.exists()) {
        // Transpile TypeScript on the fly
        try {
          const tsContent = await tsFile.text();
          const transpiler = new Bun.Transpiler({
            loader: "ts",
            target: "browser",
          });
          const jsContent = transpiler.transformSync(tsContent);

          return new Response(jsContent, {
            headers: {
              "Content-Type": "application/javascript; charset=utf-8",
            },
          });
        } catch (error) {
          console.error(`Error transpiling ${tsPath}:`, error);
        }
      }
    }

    // Try to serve the file from the src directory
    const file = Bun.file(`./src${path}`);

    if (await file.exists()) {
      // Set appropriate content-type
      const ext = path.split(".").pop();
      const contentType = getContentType(ext);

      return new Response(file, {
        headers: {
          "Content-Type": contentType,
        },
      });
    }

    // If file doesn't exist, serve index.html (for potential client-side routing)
    const indexFile = Bun.file("./src/index.html");
    if (await indexFile.exists()) {
      return new Response(indexFile, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
        },
      });
    }

    // 404 if nothing found
    return new Response("404 Not Found", { status: 404 });
  },
});

function getContentType(ext?: string): string {
  const types: Record<string, string> = {
    html: "text/html; charset=utf-8",
    css: "text/css; charset=utf-8",
    js: "application/javascript; charset=utf-8",
    ts: "application/typescript; charset=utf-8",
    json: "application/json",
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    gif: "image/gif",
    svg: "image/svg+xml",
    ico: "image/x-icon",
    woff: "font/woff",
    woff2: "font/woff2",
    ttf: "font/ttf",
    otf: "font/otf",
  };

  return types[ext || ""] || "text/plain";
}

console.log(`🚀 Server running at http://localhost:${PORT}`);
console.log(`📁 Serving files from ./src`);
console.log(`🔧 TypeScript transpilation enabled`);
