#!/usr/bin/env node

// Flatten raw GitHub API dumps into integration files
// Usage: node integrate-github.js <project-dir>
// Example: node integrate-github.js product
//
// Outputs:
//   integrations/github-issues.jsonl               — one line per issue (no comments)
//   integrations/github-issues-comments.jsonl       — one line per comment (linked by issue number)
//   integrations/github-discussions.jsonl            — one line per discussion (no comments)
//   integrations/github-discussions-comments.jsonl   — one line per comment (linked by discussion number)

const fs = require("fs");
const path = require("path");

const MAX_BODY_CHARS = 1000;

const projectDir = process.argv[2];
if (!projectDir) {
  console.error("Usage: node integrate-github.js <project-dir>");
  process.exit(1);
}

const intDir = path.join(projectDir, "integrations");
const rawDir = path.join(intDir, "github");

if (!fs.existsSync(path.join(rawDir, "issues-open.json"))) {
  console.error(`No raw data found at ${rawDir}/issues-open.json`);
  process.exit(1);
}

fs.mkdirSync(intDir, { recursive: true });

function stripImages(text) {
  if (!text) return text;
  return text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/<img[^>]*>/gi, "")
    .replace(/<picture[^>]*>[\s\S]*?<\/picture>/gi, "");
}

function truncate(text, max) {
  if (!text) return "";
  return text.length > max ? text.slice(0, max) + "..." : text;
}

function isSubstantive(comment) {
  if (comment.user.type === "Bot") return false;
  if ((comment.body || "").trim().length < 50) return false;
  return true;
}

// --- Issues ---

const issues = JSON.parse(fs.readFileSync(path.join(rawDir, "issues-open.json"), "utf8"));

const issueLines = [];
const issueCommentLines = [];

for (const issue of issues) {
  const commentsFile = path.join(rawDir, `comments-${issue.number}.json`);
  let allComments = [];
  if (fs.existsSync(commentsFile)) {
    allComments = JSON.parse(fs.readFileSync(commentsFile, "utf8"));
  }

  const commentReactions = allComments.reduce((sum, c) => sum + c.reactions.total_count, 0);

  issueLines.push(JSON.stringify({
    number: issue.number,
    title: issue.title,
    state: issue.state,
    user: issue.user.login,
    labels: issue.labels.map((l) => l.name),
    created: issue.created_at.slice(0, 10),
    updated: issue.updated_at.slice(0, 10),
    reactions: {
      total: issue.reactions.total_count,
      "+1": issue.reactions["+1"],
      "-1": issue.reactions["-1"],
      heart: issue.reactions.heart,
      rocket: issue.reactions.rocket,
      eyes: issue.reactions.eyes,
    },
    comment_count: issue.comments,
    comment_reactions: commentReactions,
    body: truncate(stripImages(issue.body), MAX_BODY_CHARS),
    url: issue.html_url,
  }));

  for (const c of allComments.filter(isSubstantive)) {
    issueCommentLines.push(JSON.stringify({
      issue: issue.number,
      user: c.user.login,
      created: c.created_at.slice(0, 10),
      reactions: c.reactions.total_count,
      body: truncate(stripImages(c.body), MAX_BODY_CHARS),
    }));
  }
}

fs.writeFileSync(path.join(intDir, "github-issues.jsonl"), issueLines.join("\n") + "\n");
fs.writeFileSync(path.join(intDir, "github-issues-comments.jsonl"), issueCommentLines.join("\n") + "\n");

console.log(`${issueLines.length} issues -> integrations/github-issues.jsonl`);
console.log(`${issueCommentLines.length} issue comments -> integrations/github-issues-comments.jsonl`);

// --- Discussions ---

const discussionsFile = path.join(rawDir, "discussions.json");
if (fs.existsSync(discussionsFile)) {
  const discussions = JSON.parse(fs.readFileSync(discussionsFile, "utf8")).flat();

  const discussionLines = [];
  const discussionCommentLines = [];

  for (const disc of discussions) {
    const commentsFile = path.join(rawDir, `discussion-comments-${disc.number}.json`);
    let allComments = [];
    if (fs.existsSync(commentsFile)) {
      allComments = JSON.parse(fs.readFileSync(commentsFile, "utf8")).flat();
    }

    const commentReactions = allComments.reduce((sum, c) => sum + (c.reactions ? c.reactions.total_count : 0), 0);

    discussionLines.push(JSON.stringify({
      number: disc.number,
      title: disc.title,
      state: disc.state,
      category: disc.category.name,
      user: disc.user.login,
      labels: disc.labels.map((l) => l.name),
      created: disc.created_at.slice(0, 10),
      updated: disc.updated_at.slice(0, 10),
      reactions: {
        total: disc.reactions.total_count,
        "+1": disc.reactions["+1"],
        "-1": disc.reactions["-1"],
        heart: disc.reactions.heart,
        rocket: disc.reactions.rocket,
        eyes: disc.reactions.eyes,
      },
      comment_count: disc.comments,
      comment_reactions: commentReactions,
      body: truncate(stripImages(disc.body), MAX_BODY_CHARS),
      url: disc.html_url,
    }));

    for (const c of allComments.filter(isSubstantive)) {
      discussionCommentLines.push(JSON.stringify({
        discussion: disc.number,
        user: c.user.login,
        created: c.created_at.slice(0, 10),
        reactions: c.reactions ? c.reactions.total_count : 0,
        body: truncate(stripImages(c.body), MAX_BODY_CHARS),
      }));
    }
  }

  fs.writeFileSync(path.join(intDir, "github-discussions.jsonl"), discussionLines.join("\n") + "\n");
  fs.writeFileSync(path.join(intDir, "github-discussions-comments.jsonl"), discussionCommentLines.join("\n") + "\n");

  console.log(`${discussionLines.length} discussions -> integrations/github-discussions.jsonl`);
  console.log(`${discussionCommentLines.length} discussion comments -> integrations/github-discussions-comments.jsonl`);
} else {
  console.log("No discussions.json found — skipping discussions.");
}
