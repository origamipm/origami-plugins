# Origami Plugins

Product management plugins for Claude Code.

---

## Plugins

### origami-signals

Extract product signals from GitHub issues and discussions. Fetches raw inputs, clusters them into prioritized signals, and writes codebase-aware analysis.

**Skills:**

| Skill | What it does |
|-------|-------------|
| `/origami-signals:init` | One-time setup. Create `product/` directory, extract feature taxonomy from the codebase. |
| `/origami-signals:sync` | Fetch inputs from GitHub, integrate to JSONL, cluster into signals. |
| `/origami-signals:analyze <slug>` | Deep-dive on one signal. Analyze codebase, write detail file. |

**Pipeline:**

```
/init  →  feature taxonomy from codebase
/sync  →  fetch GitHub issues/discussions → cluster into signals
/analyze <slug>  →  codebase-aware signal writeup
```

---

## Installation

```bash
# Add the marketplace
/plugin marketplace add origamipm/origami-plugins

# Install a plugin
/plugin menu
```

Select `origami-signals` from the menu. Restart Claude Code after.

---

## License

MIT — See [LICENSE](LICENSE)
