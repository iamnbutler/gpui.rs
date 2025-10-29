import { Github } from "./src/types";

console.log("🏗️  Building for GitHub Pages...");

let contributorsHtml = "";
try {
  console.log("📥 Fetching contributors...");
  const response = await fetch(
    "https://api.github.com/repos/zed-industries/zed/contributors?per_page=30",
  );
  const contributors: Github.Contributors = await response.json();

  contributorsHtml = contributors
    .map(
      (contributor) =>
        `<a href="${contributor.html_url}" title="${contributor.login}" target="_blank" rel="noopener noreferrer">
          <img src="${contributor.avatar_url}" alt="${contributor.login}" class="contributor" loading="lazy">
        </a>`,
    )
    .join("\n        ");
  console.log("✅ Fetched contributors");
} catch (error) {
  console.warn(
    "⚠️  Could not fetch contributors, will use client-side loading",
  );
}

// Build the static site using Bun's native bundler
const result = await Bun.build({
  entrypoints: ["./src/index.html"],
  outdir: "./dist",
  minify: true,
  naming: {
    // Keep simple names for HTML/CSS/JS files
    entry: "[name].[ext]",
    // Add content hash to assets for cache busting
    asset: "[name]-[hash].[ext]",
  },
  plugins: contributorsHtml
    ? [
        {
          name: "contributor-prerender",
          setup(build) {
            build.onLoad({ filter: /\.html$/ }, async (args) => {
              const html = await Bun.file(args.path).text();

              const rewriter = new HTMLRewriter()
                .on("#contributors", {
                  element(element) {
                    if (contributorsHtml) {
                      element.setInnerContent(contributorsHtml, { html: true });
                    }
                  },
                })
                .on('script[src*="contributors"]', {
                  element(element) {
                    if (contributorsHtml) {
                      element.remove();
                    }
                  },
                });

              const transformedResponse = rewriter.transform(
                new Response(html),
              );
              const transformedHtml = await transformedResponse.text();

              return {
                contents: transformedHtml,
                loader: "html",
              };
            });
          },
        },
      ]
    : [],
});

if (!result.success) {
  console.error("❌ Build failed:");
  for (const message of result.logs) {
    console.error(message);
  }
  process.exit(1);
}

// .nojekyll file for Pages
await Bun.write("./dist/.nojekyll", "");
console.log("✅ Created .nojekyll file");

// CNAME
await Bun.write("./dist/CNAME", "gpui.rs");

console.log("✨ Build complete! Ready for GitHub Pages deployment.");
console.log("📂 Output directory: ./dist");
console.log(`📊 Built ${result.outputs.length} files`);
