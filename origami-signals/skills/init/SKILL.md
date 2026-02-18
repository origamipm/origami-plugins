---
name: init
description: One-time setup. Create product/ directory and extract feature taxonomy from the codebase.
disable-model-invocation: true
allowed-tools: Bash, Read, Write, Glob, Grep
---

# Init

One-time setup for origami-signals. Creates the `product/` directory and extracts a MECE feature taxonomy from the codebase.

## Instructions

Follow these steps exactly.

### Step 1: Check for existing setup

Check if `product/` exists at the repo root.

- If it exists and `product/features/index.md` exists: **STOP**. Tell the user signals is already initialized. Ask if they want to re-extract features.
- If it exists but no `features/index.md`: continue from Step 3 (skip directory creation).
- If it does not exist: continue.

### Step 2: Create product/ directory

Ask the user for the GitHub repo (`owner/repo` format).

Create the directory structure:

```
product/
  config.yaml
  steering/
  integrations/
    github/
  features/
  signals/
```

Write `product/config.yaml`:

```yaml
project: "<repo-name>"
sources:
  github:
    repo: "<owner/repo>"
    issues: true
    discussions: true
cluster:
  with_comments: true
  with_discussions: true
```

Replace `<repo-name>` with the repo name (e.g. "dub" from "dubinc/dub") and `<owner/repo>` with the full value the user provided.

### Step 3: Generate codebase snapshot

Run the snapshot script to generate a structural overview of the codebase. The codebase is the current repo — use `.` as the codebase directory.

Find the plugin's snapshot script. It is located relative to this skill file at `scripts/snapshot.sh`.

```bash
bash <path-to-snapshot.sh> . product/features/.snapshot.txt
```

Read the generated `product/features/.snapshot.txt` to understand the codebase structure.

### Step 4: Extract feature taxonomy

You are now a product analyst. Read the snapshot and produce a MECE feature taxonomy.

**Before writing the taxonomy, determine:**

1. **Scope** — which part of the codebase is the product? Exclude marketing sites, docs, blog, changelog, CI config. In a monorepo, scope to one product surface.
2. **Identity** — what kind of product is this? SaaS, CLI, library, API service, etc.

**Then produce the taxonomy:**

- Every product capability must land somewhere (collectively exhaustive)
- No capability belongs in two places (mutually exclusive)
- Hierarchy is max 2 levels deep (parent + children)
- Include backend, infrastructure, and platform features — not just user-facing
- Name features as product capabilities, not code modules

Write the output to `product/features/index.md` with this exact format:

```markdown
---
product: <Product Name>
type: <saas|cli|library|api|other>
scope:
  - <path/to/product/code>
excluded:
  - <path/excluded> (reason)
created: <YYYY-MM-DD>
---

<Product name> is <one sentence describing what the product is>.

# Features

| Level | Feature | Description |
|-------|---------|-------------|
| 1 | Parent Feature | What this feature area covers |
| 2 | Child Feature | Specific capability within the parent |
```

**Table rules:**
- Level 1 = top-level feature group. Level 2 = child of preceding level 1.
- Every row has a Description — short, factual, one sentence.
- Aim for 8-15 top-level features.
- Children immediately follow their parent (no interleaving).

**Taxonomy quality rules:**
- MECE is the primary constraint. Every capability in one place, no overlaps.
- Group by product domain, not code organization.
- Prefer fewer, richer top-level groups over many thin ones.
- Children should be concrete capabilities, not vague categories.
- Do NOT list implementation details (middleware, migrations, utilities).
- Do NOT list content (blog, docs, marketing pages).
- Use Title Case, 2-4 words per feature name.
- No commentary outside the frontmatter, summary, and table.

### Step 5: Self-validate

After writing `features/index.md`, validate it against the snapshot. Check:

**Structure:**
- Has YAML frontmatter with: product, type, scope, excluded, created
- Has a one-sentence product summary between frontmatter and `# Features`
- Feature list is a markdown table with columns: Level, Feature, Description
- Level values are 1 or 2
- No duplicate feature names
- 4-20 top-level features
- Every row has a Description
- Level 2 rows immediately follow their parent level 1 row

**MECE quality:**
- No two features describe the same capability (mutually exclusive)
- Every significant capability in the snapshot is covered (collectively exhaustive)
- Features at the same level are roughly the same size
- Children belong to their parent

**Accuracy:**
- Scope and excluded paths match the codebase
- Feature descriptions are factually accurate
- Product type is correct

If you find issues, fix them in the file and re-validate. If everything checks out, continue.

### Step 6: Report

Tell the user what was created:
- `product/config.yaml` with the configured repo
- `product/features/index.md` with N top-level features, N total features
- Suggest next step: run `/origami-signals:sync` to fetch issues and build the signal index
