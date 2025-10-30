#!/usr/bin/env bun

/**
 * Script to fetch GPUI examples from the Zed repository
 * and generate descriptions using Claude Haiku
 * Run with: bun run scripts/update-examples.ts
 */

import Anthropic from "@anthropic-ai/sdk";

interface GitHubFile {
  name: string;
  path: string;
  sha: string;
  size: number;
  url: string;
  html_url: string;
  git_url: string;
  download_url: string;
  type: "file" | "dir";
}

interface Example {
  name: string;
  filename: string;
  title: string;
  description: string;
  url: string;
}

// Examples to ignore (not included in the generated list)
const IGNORED_EXAMPLES = ["ownership_post"];

/**
 * Convert snake_case filename to Title Case
 */
function filenameToTitle(filename: string): string {
  const name = filename.replace(/\.rs$/, "");
  return name
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

async function fetchExampleContent(url: string): Promise<string | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    return await response.text();
  } catch (error) {
    console.error(`Failed to fetch content from ${url}:`, error);
    return null;
  }
}

/**
 * Use Claude Haiku to generate a description for the example
 */
async function generateDescription(
  anthropic: Anthropic,
  filename: string,
  content: string,
): Promise<string> {
  try {
    const prompt = `You are writing a description for a GPUI example file that will help developers learn the framework.
Write a concise, action-oriented description (5-15 words) focusing on what the reader will learn or can do.

GOOD examples:
- "Learn how to implement drag and drop"
- "Render linear gradients with color transitions"
- "Build interactive data tables with virtual scrolling"
- "Create animated SVG graphics"
- "Handle keyboard and mouse input events"
- "Explore image loading and manual cache management"

NEVER use these phrases:
- "Demonstrates..." or "Demonstrating..."
- "...in GPUI" or "...in a GPUI application"
- "Example showing..." or "Example of..."
- "...functionality"
- Generic terms like "techniques" or "methods"

Be specific about the actual feature or skill being taught.

Filename: ${filename}

First 500 lines of code:
${content.split("\n").slice(0, 500).join("\n")}

Respond with ONLY the description, no other text.`;

    const message = await anthropic.messages.create({
      model: "claude-3-5-haiku-20241022",
      max_tokens: 100,
      temperature: 0,
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
    });

    const description = (message.content[0] as any).text.trim();
    return description;
  } catch (error) {
    console.error(`Failed to generate description for ${filename}:`, error);
    // Fallback to a generic description
    return `Example demonstrating ${filename.replace(/\.rs$/, "").replace(/_/g, " ")} functionality`;
  }
}

async function fetchExamples(): Promise<Example[]> {
  console.log("Fetching GPUI examples from GitHub...");

  const headers: Record<string, string> = {
    Accept: "application/vnd.github.v3+json",
    "User-Agent": "gpui-rs-site",
  };

  // Add GitHub token if available
  const githubToken = process.env.GITHUB_TOKEN;
  if (githubToken) {
    headers.Authorization = `token ${githubToken}`;
    console.log("Using GitHub token for authentication");
  }

  // Initialize Anthropic client
  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  if (!anthropicKey) {
    console.error(
      "❌ ANTHROPIC_API_KEY is required. Please set it in your environment.",
    );
    console.error(
      "   Get your API key at: https://console.anthropic.com/settings/keys",
    );
    process.exit(1);
  }

  const anthropic = new Anthropic({
    apiKey: anthropicKey,
  });
  console.log("Using Anthropic API for description generation");

  // Fetch the contents of the examples directory
  const response = await fetch(
    "https://api.github.com/repos/zed-industries/zed/contents/crates/gpui/examples",
    { headers },
  );

  if (!response.ok) {
    throw new Error(
      `GitHub API error: ${response.status} ${response.statusText}`,
    );
  }

  const files = (await response.json()) as GitHubFile[];

  console.log(`Found ${files.length} files in examples directory`);

  const examples: Example[] = [];

  for (const file of files) {
    // Only process .rs files (skip directories and other files)
    if (file.type !== "file" || !file.name.endsWith(".rs")) {
      continue;
    }

    // Skip ignored examples
    const exampleName = file.name.replace(/\.rs$/, "");
    if (IGNORED_EXAMPLES.includes(exampleName)) {
      console.log(`Skipping ignored example: ${file.name}`);
      continue;
    }

    console.log(`Processing ${file.name}...`);

    const title = filenameToTitle(file.name);
    let description = "";

    // Fetch the file content and generate description with Claude
    if (file.download_url) {
      const content = await fetchExampleContent(file.download_url);
      if (content) {
        description = await generateDescription(anthropic, file.name, content);
        console.log(`  Generated description: ${description}`);
      } else {
        description = `Example demonstrating ${exampleName.replace(/_/g, " ")} functionality`;
      }
    } else {
      description = `Example demonstrating ${exampleName.replace(/_/g, " ")} functionality`;
    }

    examples.push({
      name: exampleName,
      filename: file.name,
      title,
      description,
      url: file.html_url,
    });

    // Add a small delay to be respectful to the APIs
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  // Sort examples alphabetically by title
  examples.sort((a, b) => a.title.localeCompare(b.title));

  return examples;
}

async function main() {
  try {
    console.log("Starting GPUI examples update...");
    console.log(
      "This will use Claude Haiku to generate descriptions for each example",
    );

    const examples = await fetchExamples();

    // Create the output object with metadata
    const output = {
      generated_at: new Date().toISOString(),
      repository: "zed-industries/zed",
      path: "crates/gpui/examples",
      count: examples.length,
      ignored_examples: IGNORED_EXAMPLES,
      examples,
    };

    // Save to src/fixtures/examples.json
    const outputPath = "./src/fixtures/examples.json";
    await Bun.write(outputPath, JSON.stringify(output, null, 2));

    console.log(
      `✅ Successfully saved ${examples.length} examples to ${outputPath}`,
    );

    // Calculate file size
    const file = Bun.file(outputPath);
    const size = await file.size;
    console.log(`📦 File size: ${(size / 1024).toFixed(2)} KB`);

    // Show examples
    console.log("\n📚 GPUI Examples:");
    examples.forEach((example) => {
      console.log(`  • ${example.title}: ${example.description}`);
    });

    if (IGNORED_EXAMPLES.length > 0) {
      console.log(
        `\n⚠️  Ignored ${IGNORED_EXAMPLES.length} example(s): ${IGNORED_EXAMPLES.join(", ")}`,
      );
    }
  } catch (error) {
    console.error("❌ Failed to update examples:", error);
    process.exit(1);
  }
}

// Run the script
await main();
