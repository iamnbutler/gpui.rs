import { mkdir, exists, rm, copyFile } from "node:fs/promises";

console.log("🏗️  Building for GitHub Pages...");

// Clean and create dist directory
const distPath = "./dist";
if (await exists(distPath)) {
  await rm(distPath, { recursive: true });
}
await mkdir(distPath, { recursive: true });

// Fetch contributors data and generate static HTML
console.log("📥 Fetching contributors...");
try {
  const response = await fetch(
    "https://api.github.com/repos/zed-industries/zed/contributors?per_page=30",
  );
  const contributors = await response.json();

  // Read the template HTML
  const htmlContent = await Bun.file("./src/index.html").text();

  // Generate contributors HTML
  const contributorsHtml = contributors
    .filter((c: any) => c.login && c.avatar_url && c.html_url)
    .map(
      (contributor: any) =>
        `<a href="${contributor.html_url}" title="${contributor.login}" target="_blank" rel="noopener noreferrer">
        <img src="${contributor.avatar_url}" alt="${contributor.login}" class="contributor" loading="lazy">
      </a>`,
    )
    .join("\n        ");

  // Replace the placeholder with actual contributors HTML
  const finalHtml = htmlContent.replace(
    '<div class="contributors" id="contributors">\n                            <!-- Contributors will be loaded here -->\n                        </div>',
    `<div class="contributors" id="contributors">\n        ${contributorsHtml}\n    </div>`,
  );

  // Update script reference from .ts to .js
  const htmlWithJsScript = finalHtml.replace(
    'src="script.ts"',
    'src="script.js"',
  );

  // Remove the script tag since we're pre-rendering (optional - keep if you want dynamic fallback)
  const staticHtml = htmlWithJsScript.replace(
    '<script src="script.js"></script>',
    "",
  );

  // Write the final HTML
  await Bun.write("./dist/index.html", staticHtml);
  console.log("✅ Generated static HTML with contributors");
} catch (error) {
  console.warn("⚠️  Could not fetch contributors, copying as-is");
  // Just copy the HTML as-is if we can't fetch contributors
  const htmlContent = await Bun.file("./src/index.html").text();
  // Update script reference from .ts to .js
  const htmlWithJsScript = htmlContent.replace(
    'src="script.ts"',
    'src="script.js"',
  );
  await Bun.write("./dist/index.html", htmlWithJsScript);
}

// Copy CSS file
await copyFile("./src/styles.css", "./dist/styles.css");
console.log("✅ Copied styles.css");

// Compile TypeScript to JavaScript (only if needed)
try {
  const distHtml = await Bun.file("./dist/index.html").text();
  if (distHtml.includes("script.js")) {
    // Use Bun's built-in TypeScript transpiler
    const tsFile = await Bun.file("./src/script.ts").text();
    const transpiler = new Bun.Transpiler({
      loader: "ts",
      target: "browser",
    });
    const jsCode = transpiler.transformSync(tsFile);
    await Bun.write("./dist/script.js", jsCode);
    console.log("✅ Compiled script.ts to script.js");
  }
} catch (error) {
  console.warn("⚠️  Could not compile TypeScript:", error);
  // Fallback: try to copy existing JS if available
  if (await exists("./src/script.js")) {
    await copyFile("./src/script.js", "./dist/script.js");
    console.log("✅ Copied existing script.js");
  }
}

// Create a .nojekyll file for GitHub Pages
await Bun.write("./dist/.nojekyll", "");
console.log("✅ Created .nojekyll file");

// Optional: Create CNAME file if you have a custom domain
// await Bun.write("./dist/CNAME", "gpui.rs");

console.log("✨ Build complete! Ready for GitHub Pages deployment.");
console.log("📦 Deploy with: npm run deploy");
console.log("📂 Output directory: ./dist");
