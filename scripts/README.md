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

## Examples Script (`update-examples.ts`)

Fetches and processes GPUI examples from the `crates/gpui/examples` directory in the Zed repository.

### Usage

```bash
# Basic usage
bun run update-examples

# With GitHub token for higher rate limits (recommended)
GITHUB_TOKEN=your_github_token bun run update-examples
```

### What it does

1. **Fetches examples list**: Uses GitHub's Contents API to get all files in the examples directory
2. **Processes each example**: Extracts metadata from each `.rs` file
3. **Extracts descriptions**: Attempts to parse doc comments from the source files
4. **Generates output**: Creates `src/fixtures/examples.json` with structured example data

### Output Format

The script generates `src/fixtures/examples.json` with the following structure:

```json
{
  "generated_at": "2024-10-29T20:38:00.000Z",
  "repository": "zed-industries/zed",
  "path": "crates/gpui/examples",
  "count": 30,
  "examples": [
    {
      "name": "hello_world",
      "filename": "hello_world.rs",
      "title": "Hello World",
      "description": "The basic \"Hello, World!\" example",
      "url": "https://github.com/zed-industries/zed/blob/main/crates/gpui/examples/hello_world.rs"
    }
  ]
}
```

### Implementation Details

- Fetches example files from GitHub API
- Automatically generates titles from filenames (snake_case to Title Case)
- Attempts to extract descriptions from doc comments in the source files
- Falls back to predefined descriptions for known examples
- Sorts examples alphabetically by title
- Links directly to the source files on GitHub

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
- `bun run update-examples` - Update the GPUI examples list
- `bun run build` - Build the site (includes updating contributors and examples)
- `bun run dev` - Start development server
- `bun run preview` - Preview the built site

## Notes

- Contributors data is embedded as base64 to avoid external image requests
- Examples data is fetched directly from the Zed repository's examples directory
- Both data files are stored in `src/fixtures/` for organization
- The scripts focus specifically on GPUI-related content from the Zed repository
- Contributors file size is typically 500KB-1MB depending on the number of contributors
- Examples file is much smaller (typically 5-10KB)
- The frontend dynamically loads both datasets on page load
