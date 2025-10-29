import type { Github } from "../types";

async function loadContributors(): Promise<void> {
  const container = document.getElementById("contributors");
  if (!container) return;

  try {
    const response = await fetch(
      "https://api.github.com/repos/zed-industries/zed/contributors?per_page=30",
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const contributors: Github.Contributors = await response.json();

    container.innerHTML = "";

    contributors.forEach((contributor) => {
      if (contributor.login && contributor.avatar_url && contributor.html_url) {
        const link = document.createElement("a");
        link.href = contributor.html_url;
        link.title = contributor.login;
        link.target = "_blank";
        link.rel = "noopener noreferrer";

        const img = document.createElement("img");
        img.src = contributor.avatar_url;
        img.alt = contributor.login;
        img.className = "contributor";
        img.loading = "lazy";

        link.appendChild(img);
        container.appendChild(link);
      }
    });
  } catch (error) {
    console.error("Failed to load contributors:", error);
    container.innerHTML =
      '<p style="color: var(--text-dim); font-size: 0.875rem;">Contributors loading failed</p>';
  }
}

// Load contributors when DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => loadContributors());
} else {
  void loadContributors();
}

export {};
