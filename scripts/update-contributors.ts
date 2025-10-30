#!/usr/bin/env bun

/**
 * Script to fetch contributors specifically for the crates/gpui path from the Zed repository
 * Run with: bun run scripts/update-contributors.ts
 */

interface ProcessedContributor {
  login: string;
  contributions: number;
  avatar: string;
}

interface GitHubCommit {
  sha: string;
  commit: {
    author: {
      name: string;
      email: string;
      date: string;
    };
    message: string;
  };
  author?: {
    login: string;
    id: number;
    avatar_url: string;
    type: string;
  };
}

interface ContributorMap {
  [login: string]: {
    contributions: number;
    avatar_url: string;
  };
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

async function fetchGPUIContributors(): Promise<ProcessedContributor[]> {
  console.log("Fetching GPUI-specific contributors from GitHub...");

  const contributorMap: ContributorMap = {};
  let page = 1;
  let hasMore = true;

  // GitHub API token (optional, but increases rate limit)
  const token = process.env.GITHUB_TOKEN;
  const headers: Record<string, string> = {
    Accept: "application/vnd.github.v3+json",
    "User-Agent": "gpui-rs-site",
  };

  if (token) {
    headers.Authorization = `token ${token}`;
    console.log("Using GitHub token for authentication");
  } else {
    console.log("No GitHub token found. API rate limits may apply.");
    console.log(
      "Set GITHUB_TOKEN environment variable to increase rate limits.",
    );
  }

  // Fetch commits for the crates/gpui path
  while (hasMore && page <= 50) {
    // Limit to 50 pages to avoid excessive API calls
    console.log(`Fetching page ${page}...`);

    const response = await fetch(
      `https://api.github.com/repos/zed-industries/zed/commits?path=crates/gpui&per_page=100&page=${page}`,
      { headers },
    );

    if (!response.ok) {
      if (response.status === 403) {
        const rateLimitRemaining = response.headers.get(
          "X-RateLimit-Remaining",
        );
        const rateLimitReset = response.headers.get("X-RateLimit-Reset");

        if (rateLimitRemaining === "0") {
          const resetTime = rateLimitReset
            ? new Date(parseInt(rateLimitReset) * 1000)
            : new Date();
          throw new Error(
            `GitHub API rate limit exceeded. Resets at ${resetTime.toISOString()}`,
          );
        }
      }
      throw new Error(
        `GitHub API error: ${response.status} ${response.statusText}`,
      );
    }

    const commits = (await response.json()) as GitHubCommit[];

    if (commits.length === 0) {
      hasMore = false;
      break;
    }

    // Process commits to extract contributors
    for (const commit of commits) {
      if (commit.author && commit.author.login) {
        const login = commit.author.login;

        if (!contributorMap[login]) {
          contributorMap[login] = {
            contributions: 0,
            avatar_url: commit.author.avatar_url,
          };
        }

        contributorMap[login].contributions++;
      } else if (
        commit.commit.author.email &&
        !commit.commit.author.email.includes("noreply.github.com")
      ) {
        // Handle commits without associated GitHub users
        // Skip these for now as we need avatar URLs
        console.log(
          `Skipping commit by ${commit.commit.author.name} (no GitHub user)`,
        );
      }
    }

    // Check if there are more pages
    if (commits.length < 100) {
      hasMore = false;
    } else {
      page++;
    }

    // Add a small delay to be respectful to the API
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  console.log(
    `Found ${Object.keys(contributorMap).length} unique contributors to crates/gpui`,
  );

  // Convert to array and sort by contributions
  const sortedContributors = Object.entries(contributorMap)
    .sort(([, a], [, b]) => b.contributions - a.contributions)
    .map(([login, data]) => ({
      login,
      contributions: data.contributions,
      avatar_url: data.avatar_url,
    }));

  // Process each contributor to add base64 avatar
  const processedContributors: ProcessedContributor[] = [];

  for (const contributor of sortedContributors) {
    console.log(
      `Processing ${contributor.login} (${contributor.contributions} contributions)...`,
    );

    // GitHub avatar URLs support size parameter
    // Request 32x32 size (doubled for retina displays)
    const avatarUrl = contributor.avatar_url + "&s=64";

    const avatar = await fetchImageAsBase64(avatarUrl);

    if (avatar) {
      processedContributors.push({
        login: contributor.login,
        contributions: contributor.contributions,
        avatar,
      });
    }
  }

  return processedContributors;
}

async function main() {
  try {
    console.log("Starting GPUI contributor update...");
    console.log(
      "This will fetch contributors who have committed to crates/gpui in the Zed repository",
    );

    const contributors = await fetchGPUIContributors();

    // Create the output object with metadata
    const output = {
      generated_at: new Date().toISOString(),
      path: "crates/gpui",
      count: contributors.length,
      contributors: contributors,
    };

    // Save to src/fixtures/contributors.json
    const outputPath = "./src/fixtures/contributors.json";
    await Bun.write(outputPath, JSON.stringify(output, null, 2));

    console.log(
      `✅ Successfully saved ${contributors.length} GPUI contributors to ${outputPath}`,
    );

    // Calculate file size
    const file = Bun.file(outputPath);
    const size = await file.size;
    console.log(`📦 File size: ${(size / 1024).toFixed(2)} KB`);

    // Show top contributors
    console.log("\n🏆 Top 10 GPUI Contributors:");
    contributors.slice(0, 10).forEach((contributor, index) => {
      console.log(
        `  ${index + 1}. ${contributor.login} - ${contributor.contributions} contributions`,
      );
    });
  } catch (error) {
    console.error("❌ Failed to update GPUI contributors:", error);
    process.exit(1);
  }
}

// Run the script
await main();
