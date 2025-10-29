console.log("🏗️  Building for GitHub Pages...");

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
console.log("✅ Created CNAME file");

console.log("✨ Build complete! Ready for GitHub Pages deployment.");
console.log("📂 Output directory: ./dist");
console.log(`📊 Built ${result.outputs.length} files`);
