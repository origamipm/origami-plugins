#!/usr/bin/env node

// Validate a signal detail file against index.jsonl and features/index.md
// Mechanical checks only — structure, schema, consistency
//
// Usage: node validate-signal.js <project-dir> <signal-slug>
// Exit 0 = pass, Exit 1 = fail (errors printed to stdout for feedback)

const fs = require("fs");
const path = require("path");

const projectDir = process.argv[2];
const slug = process.argv[3];

if (!projectDir || !slug) {
  console.error("Usage: node validate-signal.js <project-dir> <signal-slug>");
  process.exit(2);
}

const signalFile = path.join(projectDir, "signals", `${slug}.md`);
const indexFile = path.join(projectDir, "signals", "index.jsonl");
const featuresFile = path.join(projectDir, "features", "index.md");

if (!fs.existsSync(signalFile)) {
  console.error(`Signal file not found: ${signalFile}`);
  process.exit(2);
}

if (!fs.existsSync(indexFile)) {
  console.error(`Index file not found: ${indexFile}`);
  process.exit(2);
}

const content = fs.readFileSync(signalFile, "utf8");
const errors = [];

// --- Parse frontmatter ---

const fmMatch = content.match(/^---\n([\s\S]*?)\n---/);
if (!fmMatch) {
  errors.push("Missing YAML frontmatter (must start with --- and end with ---)");
} else {
  const fm = fmMatch[1];

  // Required frontmatter fields
  const requiredFields = [
    "signal",
    "type",
    "issues",
    "reactions_total",
    "comments_total",
    "unique_commenters",
    // product
    "recommendation",
    "effort_payoff",
    "complexity",
    // evidence
    "sentiment",
    "momentum",
    "retention_risk",
    "acquisition_potential",
    "brand_risk",
    "competitive_pressure",
  ];
  for (const field of requiredFields) {
    if (!fm.includes(`${field}:`)) {
      errors.push(`Frontmatter missing field: ${field}`);
    }
  }

  // Signal slug must match filename
  const slugMatch = fm.match(/^signal:\s*(.+)$/m);
  if (slugMatch && slugMatch[1].trim() !== slug) {
    errors.push(`Frontmatter signal "${slugMatch[1].trim()}" does not match filename "${slug}"`);
  }

  // Type must be valid
  const typeMatch = fm.match(/^type:\s*(.+)$/m);
  if (typeMatch) {
    const validTypes = ["feature", "bug", "improvement", "infra"];
    if (!validTypes.includes(typeMatch[1].trim())) {
      errors.push(`Frontmatter type "${typeMatch[1].trim()}" is invalid — must be one of: ${validTypes.join(", ")}`);
    }
  }

  // Enum field validation
  const enumFields = {
    sentiment: ["frustrated", "constructive", "indifferent"],
    momentum: ["growing", "sustained", "fading", "stalled"],
    complexity: ["low", "medium", "high"],
    retention_risk: ["low", "medium", "high"],
    acquisition_potential: ["low", "medium", "high"],
    brand_risk: ["low", "medium", "high"],
    competitive_pressure: ["low", "medium", "high"],
    effort_payoff: ["low", "medium", "high"],
    recommendation: ["build-now", "build-next", "defer", "wont-do", "needs-research"],
  };
  for (const [field, validValues] of Object.entries(enumFields)) {
    const match = fm.match(new RegExp(`^${field}:\\s*(.+)$`, "m"));
    if (match && !validValues.includes(match[1].trim())) {
      errors.push(`Frontmatter ${field} "${match[1].trim()}" is invalid — must be one of: ${validValues.join(", ")}`);
    }
  }

  // unique_commenters must be a positive integer
  const ucMatch = fm.match(/^unique_commenters:\s*(\d+)/m);
  if (ucMatch && parseInt(ucMatch[1]) < 1) {
    errors.push("Frontmatter unique_commenters must be at least 1");
  }

  // Cross-check against index entry
  const indexSignals = fs
    .readFileSync(indexFile, "utf8")
    .trim()
    .split("\n")
    .map((l) => JSON.parse(l));
  const indexEntry = indexSignals.find((s) => s.signal === slug);

  if (!indexEntry) {
    errors.push(`Signal "${slug}" not found in index.jsonl`);
  } else {
    const reactionsMatch = fm.match(/^reactions_total:\s*(\d+)/m);
    if (reactionsMatch && parseInt(reactionsMatch[1]) !== indexEntry.reactions_total) {
      errors.push(`Frontmatter reactions_total (${reactionsMatch[1]}) does not match index (${indexEntry.reactions_total})`);
    }

    const commentsMatch = fm.match(/^comments_total:\s*(\d+)/m);
    if (commentsMatch && parseInt(commentsMatch[1]) !== indexEntry.comments_total) {
      errors.push(`Frontmatter comments_total (${commentsMatch[1]}) does not match index (${indexEntry.comments_total})`);
    }
  }

  // Validate feature names against features/index.md
  if (fs.existsSync(featuresFile)) {
    const featuresContent = fs.readFileSync(featuresFile, "utf8");
    const featureNames = new Set();
    for (const line of featuresContent.split("\n")) {
      const match = line.match(/^\|\s*\d+\s*\|\s*(.+?)\s*\|/);
      if (match) featureNames.add(match[1].trim());
    }

    const featuresSection = fm.match(/^features:\s*\n((?:\s+-\s+.+\n?)*)/m);
    if (featuresSection) {
      const featureLines = featuresSection[1].match(/^\s+-\s+(.+)$/gm) || [];
      for (const line of featureLines) {
        const name = line.replace(/^\s+-\s+/, "").replace(/^["']|["']$/g, "").trim();
        if (!featureNames.has(name)) {
          errors.push(`Feature "${name}" in frontmatter not found in features/index.md`);
        }
      }
    }
  }

  // --- Frontmatter-body consistency checks ---

  // Sentiment consistency
  const sentimentMatch = fm.match(/^sentiment:\s*(.+)$/m);
  if (sentimentMatch) {
    const fmSentiment = sentimentMatch[1].trim();
    const sentimentSection = content.split("### Sentiment")[1];
    if (sentimentSection) {
      const sentimentBody = sentimentSection.split("###")[0].toLowerCase();
      if (!sentimentBody.includes(fmSentiment)) {
        errors.push(`Frontmatter sentiment is "${fmSentiment}" but Sentiment section doesn't contain the word "${fmSentiment}"`);
      }
    }
  }

  // Momentum consistency
  const momentumMatch = fm.match(/^momentum:\s*(.+)$/m);
  if (momentumMatch) {
    const fmMomentum = momentumMatch[1].trim();
    const momentumSection = content.split("### Momentum")[1];
    if (momentumSection) {
      const momentumBody = momentumSection.split("###")[0].toLowerCase();
      if (!momentumBody.includes(fmMomentum)) {
        errors.push(`Frontmatter momentum is "${fmMomentum}" but Momentum section doesn't contain the word "${fmMomentum}"`);
      }
    }
  }

  // Complexity consistency
  const complexityMatch = fm.match(/^complexity:\s*(.+)$/m);
  if (complexityMatch) {
    const fmComplexity = complexityMatch[1].trim();
    const complexitySection = content.split("### Complexity")[1];
    if (complexitySection) {
      const complexityBody = complexitySection.split("###")[0];
      const firstLine = complexityBody.trim().split("\n")[0].toLowerCase();
      if (!firstLine.includes(fmComplexity)) {
        errors.push(`Frontmatter complexity is "${fmComplexity}" but Complexity section first line says "${firstLine.trim()}"`);
      }
    }
  }

  // Recommendation consistency
  const recMatch = fm.match(/^recommendation:\s*(.+)$/m);
  if (recMatch) {
    const fmRec = recMatch[1].trim();
    const recSection = content.split("### Recommendation")[1];
    if (recSection) {
      const recBody = recSection.split("###")[0].toLowerCase();
      const displayRec = fmRec.replace(/-/g, " ").replace("wont", "won't");
      if (!recBody.includes(displayRec) && !recBody.includes(fmRec)) {
        errors.push(`Frontmatter recommendation is "${fmRec}" but Recommendation section doesn't contain "${displayRec}"`);
      }
    }
  }
}

// --- Check required sections ---

const requiredSections = [
  // Signal
  { heading: "## Signal", label: "Signal" },
  { heading: "### User need", label: "User need" },
  { heading: "### Who's asking", label: "Who's asking" },
  { heading: "### Source issues", label: "Source issues" },
  { heading: "### Key quotes", label: "Key quotes" },
  // Product
  { heading: "## Product", label: "Product" },
  { heading: "### Recommendation", label: "Recommendation" },
  { heading: "### Mapped features", label: "Mapped features" },
  { heading: "### Feature context", label: "Feature context" },
  { heading: "### Dependencies", label: "Dependencies" },
  { heading: "### Adjacent signals", label: "Adjacent signals" },
  // Engineering
  { heading: "## Engineering", label: "Engineering" },
  { heading: "### Complexity", label: "Complexity" },
  { heading: "### Codebase analysis", label: "Codebase analysis" },
  { heading: "### Implementation sketch", label: "Implementation sketch" },
  { heading: "### Risks", label: "Risks" },
  { heading: "### Open questions", label: "Open questions" },
  // Evidence
  { heading: "## Evidence", label: "Evidence" },
  { heading: "### Demand", label: "Demand" },
  { heading: "### Sentiment", label: "Sentiment" },
  { heading: "### Momentum", label: "Momentum" },
  { heading: "### Commercial", label: "Commercial" },
];

for (const section of requiredSections) {
  if (!content.includes(section.heading)) {
    errors.push(`Missing section: ${section.label} (expected "${section.heading}")`);
  }
}

// --- Section order check ---

const sectionOrder = ["## Signal", "## Product", "## Engineering", "## Evidence"];
let lastIndex = -1;
for (const heading of sectionOrder) {
  const idx = content.indexOf(heading);
  if (idx !== -1) {
    if (idx < lastIndex) {
      errors.push(`Section order wrong: "${heading}" appears before a preceding section`);
    }
    lastIndex = idx;
  }
}

// --- Check source issues table has GitHub links ---

const sourceIssuesSection = content.split("### Source issues")[1];
if (sourceIssuesSection) {
  const tableArea = sourceIssuesSection.split("###")[0];
  if (!tableArea.includes("github.com")) {
    errors.push("Source issues table should contain GitHub links");
  }
}

// --- Check key quotes are blockquotes ---

const keyQuotesSection = content.split("### Key quotes")[1];
if (keyQuotesSection) {
  const quotesArea = keyQuotesSection.split(/^## /m)[0];
  const blockquoteCount = (quotesArea.match(/^> /gm) || []).length;
  if (blockquoteCount < 1) {
    errors.push(`Key quotes section has no blockquotes — expected at least 1`);
  }
}

// --- Check Engineering has file path references ---

const engineeringSection = content.split("## Engineering")[1];
if (engineeringSection) {
  const engContent = engineeringSection.split(/^## /m)[0];
  // Look for file path patterns (e.g. apps/web/lib/something or packages/prisma/schema)
  const hasFilePaths = /(?:apps|packages|src|lib)\/[\w\-\/\.]+/.test(engContent);
  if (!hasFilePaths) {
    errors.push("Engineering section should reference actual file paths from the codebase");
  }
}

// --- Check estimate table has sizes ---

const implSection = content.split("### Implementation sketch")[1];
if (implSection) {
  const implContent = implSection.split("###")[0];
  const hasSize = /\b[SMLX]{1,2}\b/.test(implContent);
  if (!hasSize) {
    errors.push("Implementation sketch should contain an estimate table with size values (S, M, L, XL)");
  }
  const hasTotal = /\*\*Total:/.test(implContent);
  if (!hasTotal) {
    errors.push("Implementation sketch missing **Total:** summary line");
  }
}

// --- Result ---

if (errors.length > 0) {
  console.log(`FAIL — ${errors.length} error(s):\n`);
  for (const e of errors) {
    console.log(`  - ${e}`);
  }
  process.exit(1);
} else {
  console.log(`PASS — ${slug}.md validated`);
  process.exit(0);
}
