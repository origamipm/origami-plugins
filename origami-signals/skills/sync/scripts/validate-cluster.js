#!/usr/bin/env node

// Validate signals/index.jsonl against integrations/github-issues.jsonl
// Usage: node validate-cluster.js <project-dir>
// Exit 0 = pass, Exit 1 = fail (errors printed to stdout for feedback)

const fs = require("fs");
const path = require("path");

const projectDir = process.argv[2];
if (!projectDir) {
  console.error("Usage: node validate-cluster.js <project-dir>");
  process.exit(2);
}

const issuesFile = path.join(projectDir, "integrations", "github-issues.jsonl");
const discussionsFile = path.join(projectDir, "integrations", "github-discussions.jsonl");
const featuresFile = path.join(projectDir, "features", "index.md");
const indexFile = path.join(projectDir, "signals", "index.jsonl");

if (!fs.existsSync(issuesFile)) {
  console.error(`Input file not found: ${issuesFile}`);
  process.exit(2);
}

if (!fs.existsSync(indexFile)) {
  console.error(`Output file not found: ${indexFile}`);
  process.exit(2);
}

// Parse input issues
const issueLines = fs.readFileSync(issuesFile, "utf8").trim().split("\n");
const issuesByNumber = new Map();
for (const line of issueLines) {
  const issue = JSON.parse(line);
  issuesByNumber.set(issue.number, issue);
}

// Parse input discussions (if present)
const hasDiscussions = fs.existsSync(discussionsFile);
const discussionsByNumber = new Map();
const EXEMPT_CATEGORIES = new Set(["Announcements", "Show and tell", "Polls"]);
if (hasDiscussions) {
  const discLines = fs.readFileSync(discussionsFile, "utf8").trim().split("\n");
  for (const line of discLines) {
    const disc = JSON.parse(line);
    discussionsByNumber.set(disc.number, disc);
  }
}

// Parse feature names from features/index.md (if present)
const featureNames = new Set();
const hasFeatures = fs.existsSync(featuresFile);
if (hasFeatures) {
  const featuresContent = fs.readFileSync(featuresFile, "utf8");
  // Parse markdown table rows: | Level | Feature Name | Description |
  for (const line of featuresContent.split("\n")) {
    const match = line.match(/^\|\s*\d+\s*\|\s*(.+?)\s*\|/);
    if (match) {
      featureNames.add(match[1].trim());
    }
  }
}

// Parse output signals
const signalLines = fs.readFileSync(indexFile, "utf8").trim().split("\n");
const errors = [];

const VALID_TYPES = new Set(["feature", "bug", "improvement", "infra"]);
const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const signals = [];
const seenSlugs = new Set();
const coveredIssues = new Set();
const coveredDiscussions = new Set();

for (let i = 0; i < signalLines.length; i++) {
  const lineNum = i + 1;
  const raw = signalLines[i].trim();
  if (!raw) continue;

  // 1. Valid JSON
  let sig;
  try {
    sig = JSON.parse(raw);
  } catch (e) {
    errors.push(`Line ${lineNum}: invalid JSON — ${e.message}`);
    continue;
  }

  // 2. Required fields
  for (const field of ["signal", "type", "issues", "reactions_total", "comments_total", "summary"]) {
    if (!(field in sig)) {
      errors.push(`Line ${lineNum} (${sig.signal || "?"}): missing field "${field}"`);
    }
  }

  if (!sig.signal) continue;

  // 3. Type values
  if (sig.type && !VALID_TYPES.has(sig.type)) {
    errors.push(`Signal "${sig.signal}": invalid type "${sig.type}" — must be one of: feature, bug, improvement, infra`);
  }

  // 4. Slug format
  if (!SLUG_RE.test(sig.signal)) {
    errors.push(`Signal "${sig.signal}": invalid slug format — must be lowercase alphanumeric with hyphens`);
  }

  // 5. No duplicate slugs
  if (seenSlugs.has(sig.signal)) {
    errors.push(`Signal "${sig.signal}": duplicate slug`);
  }
  seenSlugs.add(sig.signal);

  // 6. Issues array
  if (!Array.isArray(sig.issues)) {
    errors.push(`Signal "${sig.signal}": "issues" must be an array`);
    signals.push(sig);
    continue;
  }

  // 7. No phantom issues
  for (const num of sig.issues) {
    if (!issuesByNumber.has(num)) {
      errors.push(`Signal "${sig.signal}": issue #${num} does not exist in input`);
    }
    coveredIssues.add(num);
  }

  // 7b. No phantom discussions
  const sigDiscussions = sig.discussions || [];
  if (hasDiscussions && !Array.isArray(sigDiscussions)) {
    errors.push(`Signal "${sig.signal}": "discussions" must be an array`);
  } else {
    for (const num of sigDiscussions) {
      if (!discussionsByNumber.has(num)) {
        errors.push(`Signal "${sig.signal}": discussion #${num} does not exist in input`);
      }
      coveredDiscussions.add(num);
    }
  }

  // 8. Reactions math (issues + discussions)
  const issueReactions = sig.issues
    .filter((n) => issuesByNumber.has(n))
    .reduce((sum, n) => sum + issuesByNumber.get(n).reactions.total, 0);
  const discReactions = sigDiscussions
    .filter((n) => discussionsByNumber.has(n))
    .reduce((sum, n) => sum + discussionsByNumber.get(n).reactions.total, 0);
  const expectedReactions = issueReactions + discReactions;
  if (sig.reactions_total !== expectedReactions) {
    errors.push(`Signal "${sig.signal}": reactions_total is ${sig.reactions_total} but sum of inputs is ${expectedReactions}`);
  }

  // 9. Comments math (issues + discussions)
  const issueComments = sig.issues
    .filter((n) => issuesByNumber.has(n))
    .reduce((sum, n) => sum + issuesByNumber.get(n).comment_count, 0);
  const discComments = sigDiscussions
    .filter((n) => discussionsByNumber.has(n))
    .reduce((sum, n) => sum + discussionsByNumber.get(n).comment_count, 0);
  const expectedComments = issueComments + discComments;
  if (sig.comments_total !== expectedComments) {
    errors.push(`Signal "${sig.signal}": comments_total is ${sig.comments_total} but sum of inputs is ${expectedComments}`);
  }

  // 10. Features validation (if feature index exists)
  if (hasFeatures && sig.features !== undefined) {
    if (!Array.isArray(sig.features)) {
      errors.push(`Signal "${sig.signal}": "features" must be an array`);
    } else {
      for (const name of sig.features) {
        if (!featureNames.has(name)) {
          errors.push(`Signal "${sig.signal}": feature "${name}" not found in features/index.md`);
        }
      }
    }
  }
  if (hasFeatures && sig.features === undefined) {
    errors.push(`Signal "${sig.signal}": missing "features" field (feature index is available)`);
  }
  if (hasDiscussions && sig.discussions === undefined) {
    errors.push(`Signal "${sig.signal}": missing "discussions" field (discussions file is available)`);
  }

  signals.push(sig);
}

// 11. Coverage — every input issue must appear
const allInputNumbers = [...issuesByNumber.keys()];
const missing = allInputNumbers.filter((n) => !coveredIssues.has(n));
if (missing.length > 0) {
  errors.push(`Missing issues not in any signal: ${missing.join(", ")}`);
}

// 11b. Coverage — every non-exempt discussion must appear
if (hasDiscussions) {
  const allDiscNumbers = [...discussionsByNumber.keys()];
  const missingDisc = allDiscNumbers.filter((n) => {
    if (coveredDiscussions.has(n)) return false;
    const disc = discussionsByNumber.get(n);
    return !EXEMPT_CATEGORIES.has(disc.category);
  });
  if (missingDisc.length > 0) {
    errors.push(`Missing discussions not in any signal: ${missingDisc.join(", ")}`);
  }
}

// 12. Sort order — reactions_total descending
for (let i = 1; i < signals.length; i++) {
  if (signals[i].reactions_total > signals[i - 1].reactions_total) {
    errors.push(`Sort order: signal "${signals[i].signal}" (${signals[i].reactions_total}) has more reactions than previous signal "${signals[i - 1].signal}" (${signals[i - 1].reactions_total})`);
    break;
  }
}

if (errors.length > 0) {
  console.log(`FAIL — ${errors.length} error(s):\n`);
  for (const e of errors) {
    console.log(`  - ${e}`);
  }
  process.exit(1);
} else {
  console.log(`PASS — ${signals.length} signals, ${coveredIssues.size} issues covered`);
  process.exit(0);
}
