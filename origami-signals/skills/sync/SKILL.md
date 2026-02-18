---
name: sync
description: Fetch inputs from GitHub, integrate to JSONL, cluster into product signals.
disable-model-invocation: true
allowed-tools: Bash, Read, Write, Glob
---

# Sync

Fetch inputs from GitHub, integrate to JSONL, and cluster into product signals. First run creates the signal index. Subsequent runs re-fetch and re-cluster.

## Instructions

Follow these steps exactly.

### Step 1: Read config

Read `product/config.yaml`. If it doesn't exist, tell the user to run `/origami-signals:init` first and stop.

Extract:
- `sources.github.repo` — the GitHub repo (`owner/repo`)
- `sources.github.issues` — whether to fetch issues (default true)
- `sources.github.discussions` — whether to fetch discussions (default true)
- `cluster.with_comments` — whether to include comments in clustering (default true)
- `cluster.with_discussions` — whether to include discussions in clustering (default true)

### Step 2: Fetch raw data from GitHub

Create `product/integrations/github/` if it doesn't exist.

Fetch open issues:
```bash
gh api "repos/<owner/repo>/issues?state=open&per_page=100" --paginate --slurp > product/integrations/github/issues-open.json
```

For each issue that has comments > 0, fetch its comments:
```bash
gh api "repos/<owner/repo>/issues/<number>/comments" --paginate --slurp > product/integrations/github/comments-<number>.json
```

Read the issues file to get issue numbers and comment counts. Only fetch comments for issues where `comments > 0`.

If discussions are enabled, fetch them using the GraphQL API:
```bash
gh api graphql --paginate -f query='
  query($endCursor: String) {
    repository(owner: "<owner>", name: "<repo>") {
      discussions(first: 100, after: $endCursor) {
        pageInfo { hasNextPage endCursor }
        nodes {
          number title body state
          category { name }
          author { login }
          labels(first: 10) { nodes { name } }
          createdAt updatedAt
          reactions { totalCount }
          upvoteCount
          comments { totalCount }
          url
        }
      }
    }
  }
' --slurp > product/integrations/github/discussions-raw.json
```

Then transform the GraphQL response to match the REST format expected by the integration script. Write to `product/integrations/github/discussions.json`.

For each discussion with comments > 0, fetch comments similarly and write to `discussion-comments-<number>.json`.

Report: N issues fetched, N discussions fetched.

### Step 3: Integrate to JSONL

Find the integration script. It is located relative to this skill file at `scripts/integrate-github.js`.

```bash
node <path-to-integrate-github.js> product
```

This produces:
- `product/integrations/github-issues.jsonl`
- `product/integrations/github-issues-comments.jsonl`
- `product/integrations/github-discussions.jsonl` (if discussions exist)
- `product/integrations/github-discussions-comments.jsonl` (if discussions exist)

### Step 4: Cluster into signals

Read the integration files:
- `product/integrations/github-issues.jsonl` (required — read the entire file)
- `product/integrations/github-issues-comments.jsonl` (if `with_comments` is true)
- `product/integrations/github-discussions.jsonl` (if `with_discussions` is true)
- `product/integrations/github-discussions-comments.jsonl` (if `with_discussions` and `with_comments` are both true)
- `product/features/index.md` (if it exists — for feature mapping)

If `product/signals/index.jsonl` already exists, read it as context for re-clustering. Preserve stable slugs and signal identity where the underlying issues haven't changed.

**You are now a product signal analyst.** Group the issues (and discussions) into product signals. A signal is a distinct user need, feature request, or problem area.

**Clustering rules:**
- Multiple issues can map to one signal (convergence)
- One issue can appear in multiple signals (if it spans concerns)
- Some issues may be standalone signals (1:1)
- Name each signal with a short slug (e.g. `docker-self-hosting`, `dark-mode`)
- Classify each signal as: `feature`, `bug`, `improvement`, or `infra`
- Cluster by user need, not surface topic
- Prefer merging over splitting — fewer rich signals beats many thin ones
- Issues and discussions can freely co-exist in the same signal

**Coverage rules:**
- Every issue number from the input MUST appear in at least one signal. No exceptions.
- Every discussion number MUST appear in at least one signal, except: discussions in "Announcements", "Show and tell", or "Polls" categories may be skipped.
- After writing the output, verify coverage: collect all issue/discussion numbers from your output and confirm they match the input.

**Feature mapping** (if `features/index.md` exists):
- Map each signal to features from the Feature column, using exact names
- Prefer level 2 (child) over level 1 (parent) when specific
- Empty array `[]` for signals that don't relate to any existing feature
- Omit the `features` field entirely if no feature index exists

**Output:** Write `product/signals/index.jsonl` — one JSON line per signal:

```json
{"signal":"slug-name","type":"feature|bug|improvement|infra","issues":[123,456],"discussions":[789],"reactions_total":39,"comments_total":22,"summary":"One sentence describing the signal.","features":["Feature Name"]}
```

- `reactions_total` = sum of `reactions.total` across all issues AND discussions in the signal
- `comments_total` = sum of `comment_count` across all issues AND discussions in the signal
- Sort by `reactions_total` descending
- Summaries describe user need, not implementation
- No commentary outside the JSONL output

### Step 5: Validate

Find the validation script. It is located relative to this skill file at `scripts/validate-cluster.js`.

```bash
node <path-to-validate-cluster.js> product
```

- If output starts with "PASS": continue to Step 6.
- If output starts with "FAIL": read the error lines, fix `signals/index.jsonl` to address each error, and run the validator again.
- Maximum 3 validation attempts. If still failing after 3, show the user the remaining errors and stop.

### Step 6: Report

Tell the user:
- N signals generated from N issues (and N discussions if applicable)
- Suggest: review `product/signals/index.jsonl`, then run `/origami-signals:analyze <slug>` for any signal
