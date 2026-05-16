<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Agent & contributor coding notes

Skim `node_modules/next/dist/docs/` when touching routing, caching, server/client boundaries, or anything that smells like older Next.js patterns.

## Where truth lives

| Doc | Purpose |
|-----|---------|
| [`ROADMAP.md`](ROADMAP.md) | Product vision, bounty/demo roadmap, codebase snapshot |
| [`TASKS.md`](TASKS.md) | Sprint checklist and what is shipped vs pending |
| [`M3_SYSTEMS.md`](M3_SYSTEMS.md) | Architecture and system reference |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Fork → branch → PR workflow |

## Standards for new features and fixes

1. **Minimal scope** — Change only what the task requires; avoid unrelated refactors and unsolicited docs (unless explicitly requested).
2. **Follow local conventions** — Match import style, naming, component structure, and typing patterns in the files you edit.
3. **Immutable game state** — Zustand updates must produce new objects/arrays where needed; never mutate nested draft state in place.
4. **Subscriptions & effects** — Do not list unstable object roots as React effect dependencies when those objects are recreated every store tick (e.g. prefer `planet.id` or stable booleans over `planet.researchLab`). Store actions should **no-op** (skip `set`) when nothing actually changed to avoid render storms.
5. **Static export** — Respect `next.config` constraints for static hosting; prefer client-side game logic in `'use client'` modules where appropriate.
6. **Verify** — For non-trivial changes run `npm run build`, `npm test`, and `npm run lint`; fix regressions before requesting review.

## Tests

```bash
npm test
```
