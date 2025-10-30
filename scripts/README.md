# Scripts

This directory contains build and maintenance scripts for the gpui.rs website.

## Contributors Script (`update-contributors.ts`)

Fetches and processes contributors specifically for the `crates/gpui` path in the Zed repository.

### Usage

```bash
# Basic usage (uses GitHub API without authentication)
bun run update-contributors

# With GitHub token for higher rate limits (recommended)
GITHUB_TOKEN=your_github_token bun run update-contributors
```

### What it does

1. **Fetches commit history**: Uses GitHub's Commits API to fetch all commits to `crates/gpui` in the zed-industries/zed repository
2. **Identifies contributors**: Extracts unique GitHub users who have contributed to GPUI
3. **Counts contributions**: Tallies the number of commits per contributor
4. **Downloads avatars**: Fetches and converts each contributor's avatar to base64 to embed directly in the JSON
5. **Generates output**: Creates `src/contributors.json` with all contributor data

### Output Format

The script generates `src/contributors.json` with the following structure:

```json
{
  "generated_at": "2024-10-29T20:38:00.000Z",
  "path": "crates/gpui",
  "count": 225,
  "contributors": [
    {
      "login": "github-username",
      "contributions": 100,
      "avatar": "data:image/jpeg;base64,..."
    }
  ]
}
```

### Rate Limits

- **Without authentication**: 60 requests/hour
- **With GitHub token**: 5,000 requests/hour

To avoid rate limits when fetching many pages of commits, set the `GITHUB_TOKEN` environment variable:

```bash
export GITHUB_TOKEN=ghp_your_token_here
```

### Implementation Details

- Fetches up to 50 pages of commits (5,000 commits max)
- Processes 100 commits per page
- Adds 100ms delay between API calls to be respectful
- Skips commits from users without GitHub accounts (e.g., commits made via git but not linked to GitHub)
- Sorts contributors by number of contributions (descending)
- Avatars are fetched at 64x64 pixels for retina display support

## Build Script (`build.ts`)

Builds the static site for GitHub Pages deployment.

### Usage

```bash
# Build the site (also updates contributors)
bun run build

# Build without updating contributors
bun run scripts/build.ts
```

### What it does

1. Bundles all HTML, CSS, and JavaScript files
2. Minifies output for production
3. Creates `.nojekyll` file for GitHub Pages
4. Creates `CNAME` file for custom domain (gpui.rs)
5. Outputs to `dist/` directory

## Package Scripts

The following npm scripts are available:

- `bun run update-contributors` - Update the GPUI contributors list
- `bun run build` - Build the site (includes updating contributors)
- `bun run dev` - Start development server
- `bun run preview` - Preview the built site

## Notes

- Contributors data is embedded as base64 to avoid external image requests
- The script focuses specifically on GPUI contributions, not the entire Zed project
- File size is typically 500KB-1MB depending on the number of contributors
- The frontend automatically displays contribution badges for users with 25+ contributions
