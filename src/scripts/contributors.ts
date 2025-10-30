/**
 * GPUI contributors loader for static site
 * Imports pre-generated contributors.json file with GPUI-specific contributors
 */

import contributorsData from "../fixtures/contributors.json";

interface ProcessedContributor {
  login: string;
  contributions: number;
  avatar: string;
}

interface ContributorsData {
  generated_at: string;
  path?: string;
  count: number;
  contributors: ProcessedContributor[];
}

function loadContributors(): void {
  const container = document.getElementById("contributors");
  if (!container) return;

  try {
    const data = contributorsData as ContributorsData;

    // Clear container
    container.innerHTML = "";

    // Render each contributor
    data.contributors.forEach((contributor) => {
      if (contributor.login && contributor.avatar) {
        const link = document.createElement("a");
        link.href = `https://github.com/${contributor.login}`;
        link.title = `${contributor.login} (${contributor.contributions} contributions)`;
        link.target = "_blank";
        link.rel = "noopener noreferrer";

        const img = document.createElement("img");
        img.src = contributor.avatar;
        img.alt = contributor.login;
        img.className = "contributor";
        img.loading = "lazy";
        img.width = 32;
        img.height = 32;

        link.appendChild(img);
        container.appendChild(link);
      }
    });

    // Optional: Log when data was generated
    console.log(`Contributors loaded (generated: ${data.generated_at})`);
  } catch (error) {
    console.error("Failed to load contributors:", error);
    container.innerHTML =
      '<p style="color: var(--text-dim); font-size: 0.875rem;">Unable to load contributors</p>';
  }
}

// Load contributors when DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", loadContributors);
} else {
  loadContributors();
}

export {};
