---
signal: {{SLUG}}
type: {{TYPE}}
issues: {{ISSUES}}
discussions: {{DISCUSSIONS}}
reactions_total: {{REACTIONS_TOTAL}}
comments_total: {{COMMENTS_TOTAL}}
unique_commenters: {{UNIQUE_COMMENTERS}}
features:
  - {{FEATURE}}
# product
recommendation: {{build-now|build-next|defer|wont-do|needs-research}}
effort_payoff: {{low|medium|high}}
complexity: {{low|medium|high}}
# evidence
sentiment: {{frustrated|constructive|indifferent}}
momentum: {{growing|sustained|fading|stalled}}
retention_risk: {{low|medium|high}}
acquisition_potential: {{low|medium|high}}
brand_risk: {{low|medium|high}}
competitive_pressure: {{low|medium|high}}
---

# {{Signal Title}}

## Signal

{{One sentence: what is this signal.}}

### User need

{{One paragraph: the underlying problem, not the surface request. What users can't do today and why it matters.}}

### Who's asking

- **{{Persona}}** — {{context from actual commenters}}

### Source issues

| # | Source | Title | Created | Reactions | Comments |
|---|--------|-------|---------|-----------|----------|
| [#N](url) | Issue/Discussion | Title | YYYY-MM-DD | N | N |

### Key quotes

> {{Verbatim quote from issue or comment.}}

— @username (source context)

---

## Product

### Recommendation

**{{Build now / Build next / Defer / Won't do / Needs research}}** — {{1-2 sentences of rationale. Why this priority level.}}

### Mapped features

- **{{Feature Name}}** — {{one sentence: extends, fixes gap, or adjacent capability}}

### Feature context

{{1-2 paragraphs: where does this signal sit in the product? Which surface does it affect? How does it relate to surrounding features?}}

### Dependencies

- {{Prerequisites — other signals, infrastructure work, or external conditions that must be in place first.}}

### Adjacent signals

- **{{signal-slug}}** — {{one sentence: shared infrastructure, overlapping code paths, or ordering dependency}}

---

## Engineering

### Complexity

**{{Low/Medium/High}}** — {{one sentence justification. What makes this easy or hard.}}

### Codebase analysis

{{What already exists that's relevant? Cite specific files. What's the current data model and request flow? What patterns does the codebase use for similar features? Keep it focused — only what's needed to understand the implementation.}}

### Implementation sketch

**Approach:** {{1-2 paragraphs: what to build, which patterns to follow.}}

**Affected areas:**

| Area | Files/Paths | Change Type |
|------|-------------|-------------|
| {{area}} | {{file path}} | new/modify/remove |

**Estimate:**

| Task | Size | Notes |
|------|------|-------|
| {{task}} | S/M/L/XL | {{notes}} |

**Total: {{size}} ({{time range}})**

### Risks

- **{{Risk title}}** — {{one sentence. Concrete risk from the codebase.}}

### Open questions

- {{Genuine technical uncertainty. Why it matters.}}

---

## Evidence

### Demand

| Metric | Value |
|--------|-------|
| Total reactions | {{N}} |
| Total comments | {{N}} |
| Unique commenters | {{N}} |

{{One sentence: do metrics understate or overstate demand, and why.}}

### Sentiment

**{{Frustrated/Constructive/Indifferent}}** — {{2-3 sentences on tone and engagement.}}

### Momentum

| Date | Event |
|------|-------|
| YYYY-MM-DD | {{event}} |

**{{Growing/Sustained/Fading/Stalled}}** — {{one sentence assessment.}}

### Commercial

{{One paragraph. State each with level: retention risk (low/medium/high), acquisition potential, brand risk, competitive pressure. If no steering documents exist, state: "No steering documents available. Assessment based on issue data only."}}
