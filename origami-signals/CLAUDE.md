# Origami Signals

A plugin that extracts product signals from raw inputs (GitHub issues, discussions) and turns them into prioritized, codebase-aware signal files.

## Data directory

All generated data lives in `product/` at the repo root:

```
product/
  config.yaml           # repo URL, sources, settings
  steering/             # product context (optional, user-created)
    icp.md
    strategy.md
    principles.md
  integrations/         # raw API dumps + JSONL (generated)
    github/             # raw JSON from gh api
    github-issues.jsonl
    github-issues-comments.jsonl
    github-discussions.jsonl
    github-discussions-comments.jsonl
  features/             # feature taxonomy (generated)
    index.md
    .snapshot.txt
  signals/              # signal files (generated)
    index.jsonl
    {slug}.md
```

## Rules

- Always read `product/config.yaml` before any signals work.
- The codebase IS the current repo. No cloning needed. Use Glob, Grep, Read directly on the working directory.
- Steering docs (`steering/icp.md`, `steering/principles.md`, `steering/strategy.md`) are optional. If they don't exist, signal writeups note the limitation.
- Everything in `integrations/` is reproducible without AI. `features/` and `signals/` are where AI processing begins.
- JSONL files use one JSON object per line. Stream-parseable, grep-friendly.
- Validation scripts output "PASS" or "FAIL" to stdout. On FAIL, errors are listed. Fix the output and re-validate. Max 3 attempts.
- No Python. Node and shell only for scripts.

## Skills

| Skill | What it does |
|-------|-------------|
| `/origami-signals:init` | One-time setup. Create `product/`, extract feature taxonomy from codebase. |
| `/origami-signals:sync` | Fetch inputs from GitHub, integrate to JSONL, cluster into signals. |
| `/origami-signals:analyze <slug>` | Deep-dive on one signal. Analyze codebase, write detail file. |

## Pipeline

```
/init
  features/index.md                             <- AI taxonomy from codebase

/sync
  integrations/github/                          <- raw API dumps
  integrations/github-issues.jsonl              <- mechanical flatten
  integrations/github-issues-comments.jsonl     <- mechanical flatten
  integrations/github-discussions.jsonl         <- mechanical flatten
  integrations/github-discussions-comments.jsonl <- mechanical flatten
  signals/index.jsonl                           <- AI clustering + mechanical validation

/analyze <slug>
  signals/{slug}.md                             <- AI codebase analysis + mechanical validation
```
