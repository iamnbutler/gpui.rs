#!/usr/bin/env bun

/**
 * Script to fetch contributors from GitHub and save them with base64 encoded avatars
 * Run with: bun run update-contributors.ts
 */

import type { Github } from "./types";

// Simplified contributor data for static site
interface ProcessedContributor {
  login: string;
  contributions: number;
  avatar: string;
}

async function fetchImageAsBase64(url: string): Promise<string> {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.status}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    return `data:image/jpeg;base64,${buffer.toString("base64")}`;
  } catch (error) {
    console.error(`Failed to fetch image from ${url}:`, error);
    return "";
  }
}

async function fetchContributors(): Promise<ProcessedContributor[]> {
  console.log("Fetching contributors from GitHub...");

  const response = await fetch(
    "https://api.github.com/repos/zed-industries/zed/contributors?per_page=100",
    {
      headers: {
        Accept: "application/vnd.github.v3+json",
        // Add User-Agent to avoid rate limiting issues
        "User-Agent": "gpui-rs-site",
      },
    },
  );

  if (!response.ok) {
    throw new Error(
      `GitHub API error: ${response.status} ${response.statusText}`,
    );
  }

  const contributors = (await response.json()) as Github.Contributors;

  console.log(`Found ${contributors.length} contributors`);

  // Process each contributor to add base64 avatar
  const processedContributors: ProcessedContributor[] = [];

  for (const contributor of contributors) {
    if (!contributor.login || !contributor.avatar_url) {
      continue;
    }

    console.log(`Processing ${contributor.login}...`);

    // GitHub avatar URLs support size parameter
    // Request 32x32 size (doubled for retina displays)
    const avatarUrl = contributor.avatar_url + "&s=64";

    const avatar = await fetchImageAsBase64(avatarUrl);

    processedContributors.push({
      login: contributor.login,
      contributions: contributor.contributions,
      avatar,
    });
  }

  return processedContributors;
}

async function main() {
  try {
    console.log("Starting contributor update...");

    const contributors = await fetchContributors();

    // Create the output object with metadata
    const output = {
      generated_at: new Date().toISOString(),
      count: contributors.length,
      contributors: contributors,
    };

    // Save to src/contributors.json
    const outputPath = "./src/contributors.json";
    await Bun.write(outputPath, JSON.stringify(output, null, 2));

    console.log(
      `✅ Successfully saved ${contributors.length} contributors to ${outputPath}`,
    );

    // Calculate file size
    const file = Bun.file(outputPath);
    const size = await file.size;
    console.log(`📦 File size: ${(size / 1024).toFixed(2)} KB`);
  } catch (error) {
    console.error("❌ Failed to update contributors:", error);
    process.exit(1);
  }
}

// Run the script
await main();
