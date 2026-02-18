---
name: analyze
description: Deep-dive on a single signal. Analyzes the codebase, writes a detailed signal file.
disable-model-invocation: true
argument-hint: "<slug>"
allowed-tools: Bash, Read, Write, Glob, Grep
---

# Analyze

Deep-dive on a single signal. Reads the signal index, analyzes the codebase with Glob/Grep/Read, and writes a detailed signal file at `product/signals/<slug>.md`.

## Instructions

Follow these steps exactly.

### Step 1: Resolve signal

Parse `$ARGUMENTS` as the signal slug.

If no slug provided:
- Read `product/signals/index.jsonl`
- List all signals (slug, type, reactions, summary) and ask the user to pick one
- Stop until the user responds

Read `product/signals/index.jsonl` and find the entry matching the slug. If not found, tell the user and list available slugs.

### Step 2: Read source data

From the signal's index entry, get the issue numbers and discussion numbers.

Read these files and extract matching entries:
- `product/integrations/github-issues.jsonl` — issues matching the signal's issue numbers
- `product/integrations/github-issues-comments.jsonl` — comments for those issue numbers
- `product/integrations/github-discussions.jsonl` — discussions matching the signal's discussion numbers (if file exists)
- `product/integrations/github-discussions-comments.jsonl` — comments for those discussion numbers (if file exists)
- `product/features/index.md` — for mapped features context

Check for steering docs:
- `product/steering/icp.md` — customer perspective
- `product/steering/principles.md` — commercial perspective
- `product/steering/strategy.md` — strategy perspective

Note which steering files exist and which don't. Perspectives that depend on missing files will note the limitation.

### Step 3: Analyze the codebase

The codebase is the current repo. Use Glob, Grep, and Read to explore it.

Focus on what's relevant to this signal:
- Find files, functions, data models related to the signal's feature area
- Trace request flows and patterns the codebase uses for similar features
- Identify complexity factors: how many files, what boundaries, what dependencies

If `product/features/.snapshot.txt` exists, read it for orientation first, then drill into specific files.

### Step 4: Write the signal file

Read the template at `templates/signal.md` (relative to this skill file).

Copy it to `product/signals/<slug>.md`. Replace every `{{placeholder}}` with real content.

**You are now a product signal analyst with deep technical ability.** Fill the template from source data and codebase analysis.

**Frontmatter** — replace placeholders:
- `signal`, `type`, `issues`, `discussions`, `reactions_total`, `comments_total`, `features` — copy from index entry
- `unique_commenters` — count distinct usernames across issue/discussion authors and comment authors
- `recommendation` — `build-now` (urgent + clear path), `build-next` (important, not urgent), `defer` (wait), `wont-do` (not worth it), `needs-research` (need more info)
- `effort_payoff` — `low` (high effort, low return), `medium` (proportional), `high` (great ratio)
- `complexity` — `low` (isolated, clear pattern), `medium` (multiple files, some design), `high` (crosses boundaries, new subsystem)
- `sentiment` — `frustrated` (complaints), `constructive` (problem-solving), `indifferent` (low engagement)
- `momentum` — `growing` (increasing), `sustained` (steady), `fading` (declining), `stalled` (blocked)
- `retention_risk`, `acquisition_potential`, `brand_risk`, `competitive_pressure` — low/medium/high

**## Signal section:**
- One sentence: what is this signal
- `### User need` — one paragraph: underlying problem, not surface request
- `### Who's asking` — 2-4 personas from actual commenters (don't invent)
- `### Source issues` — table with GitHub links, include issues AND discussions
- `### Key quotes` — 2-6 verbatim blockquotes. Select for core need, frustration, use cases, maintainer intent. Do NOT paraphrase.

**## Product section:**
- `### Recommendation` — state value (must match frontmatter) + 1-2 sentences rationale
- `### Mapped features` — one sentence per feature on the relationship
- `### Feature context` — where this signal sits in the product
- `### Dependencies` — prerequisites. "None" if independent.
- `### Adjacent signals` — related signals from index. "None identified" if isolated.

**## Engineering section** (requires codebase exploration):
- `### Complexity` — must match frontmatter. One sentence + code references.
- `### Codebase analysis` — what exists, data model, request flow, patterns. Cite specific files.
- `### Implementation sketch` — approach (1-2 paragraphs), affected areas table (real file paths), estimate table (S=hours, M=1-2 days, L=3-5 days, XL=1-2 weeks), ending with `**Total: <size> (<time range>)**`
- `### Risks` — 2-5 concrete risks from the codebase (not generic)
- `### Open questions` — 1-3 genuine technical uncertainties

**## Evidence section:**
- `### Demand` — metrics table + one sentence on whether metrics understate/overstate
- `### Sentiment` — value (must match frontmatter) + 2-3 sentences
- `### Momentum` — timeline table + one-line assessment (must match frontmatter)
- `### Commercial` — paragraph on retention risk, acquisition potential, brand risk, competitive pressure. If no steering docs: "No steering documents available. Assessment based on issue data only."

**Rules:**
- Every claim traceable to source data or codebase
- Quotes verbatim from issues/comments
- Frontmatter ↔ body consistency required
- Engineering must reference actual file paths
- Use `---` horizontal rules between major sections (Signal, Product, Engineering, Evidence)
- Do NOT add content after the Evidence section
- Follow the template structure exactly

### Step 5: Validate

Find the validation script. It is located relative to this skill file at `scripts/validate-signal.js`.

```bash
node <path-to-validate-signal.js> product <slug>
```

- If output starts with "PASS": continue to Step 6.
- If output starts with "FAIL": read the error lines, fix the signal file, and run the validator again.
- Maximum 3 validation attempts. If still failing after 3, show the user the remaining errors and stop.

### Step 6: Report

Tell the user:
- Signal file written at `product/signals/<slug>.md`
- Key findings: complexity, recommendation, top risk
- Suggest: review the file, or run `/origami-signals:analyze <another-slug>` for the next signal
