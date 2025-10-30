/**
 * GPUI examples loader for static site
 * Imports pre-generated examples.json file and displays examples in a table
 */

import examplesData from "../fixtures/examples.json";

interface Example {
  name: string;
  filename: string;
  title: string;
  description: string;
  url: string;
}

interface ExamplesData {
  generated_at: string;
  repository: string;
  path: string;
  count: number;
  examples: Example[];
}

function loadExamples(): void {
  const container = document.getElementById("examples-table");
  if (!container) return;

  try {
    const data = examplesData as ExamplesData;

    // Clear container
    container.innerHTML = "";

    // Create table
    const table = document.createElement("table");

    // Add table body with examples
    const tbody = document.createElement("tbody");

    data.examples.forEach((example) => {
      const row = document.createElement("tr");

      // Title cell with link
      const titleCell = document.createElement("td");
      const link = document.createElement("a");
      link.href = example.url;
      link.textContent = example.title;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      titleCell.appendChild(link);

      // Description cell
      const descCell = document.createElement("td");
      descCell.textContent = example.description;

      row.appendChild(titleCell);
      row.appendChild(descCell);
      tbody.appendChild(row);
    });

    table.appendChild(tbody);
    container.appendChild(table);

    // Optional: Log success
    console.log(`Examples loaded: ${data.count} examples from ${data.path}`);
  } catch (error) {
    console.error("Failed to load examples:", error);

    // Fallback to static content if loading fails
    container.innerHTML = `
      <p style="color: var(--text-dim); font-size: 0.875rem;">
        Unable to load examples dynamically. View them on
        <a href="https://github.com/zed-industries/zed/tree/main/crates/gpui/examples">GitHub</a>.
      </p>
    `;
  }
}

// Load examples when DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", loadExamples);
} else {
  loadExamples();
}

export {};
