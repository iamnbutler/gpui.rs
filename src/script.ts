// GitHub contributor type from their API
interface GitHubContributor {
	login?: string;
	id?: number;
	node_id?: string;
	avatar_url?: string;
	gravatar_id?: string;
	url?: string;
	html_url?: string;
	followers_url?: string;
	following_url?: string;
	gists_url?: string;
	starred_url?: string;
	subscriptions_url?: string;
	organizations_url?: string;
	repos_url?: string;
	events_url?: string;
	received_events_url?: string;
	type?: string;
	site_admin?: boolean;
	contributions?: number;
}

// Load contributors from GitHub API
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

		const contributors: GitHubContributor[] = await response.json();

		// Clear any existing content
		container.innerHTML = "";

		// Add each contributor
		contributors.forEach((contributor: GitHubContributor) => {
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
		// Show a fallback message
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
