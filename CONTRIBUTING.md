# Contributing to M3

Thank you for contributing. This document describes the Git workflow maintainers expect for features and fixes.

## Prerequisites

- **Node.js** suitable for Next.js 16.x (see [`package.json`](package.json))
- **npm** — install deps after clone:

```bash
npm install
```

## Workflow overview

**Fork → clone → sync → feature branch → commit → push → pull request.**

### 1. Fork and clone

Fork the repository on GitHub under your account, then clone **your fork**:

```bash
git clone https://github.com/<your-username>/<fork-name>.git
cd <fork-name>
npm install
```

Optional: add the canonical repo as `upstream` so you can pull latest main easily:

```bash
git remote add upstream https://github.com/<upstream-owner>/<repo-name>.git
git fetch upstream
```

Use the real upstream URL from the GitHub page of the project you want to contribute to.

### 2. Create a feature branch

Branch off the **default branch** (usually `main`):

```bash
git checkout main
git pull upstream main
git checkout -b feature/short-description
```

Examples: `feature/bounty-board-readonly`, `fix/normalize-lab-codex-loop`.

Keep branches focused—one cohesive change set per PR makes review faster.

### 3. Develop and verify locally

```bash
npm run dev     # http://localhost:3000
npm run lint
npm test
npm run build
```

Fix lint failures and failing tests before opening a PR.

### 4. Open a pull request

Push your branch to **your fork**:

```bash
git push -u origin HEAD
```

On GitHub, open a pull request targeting the upstream **default branch**.

**PR description should include:**

- What changed and why (user-visible behavior).
- How you tested it (manual steps + commands run).
- Links to issues (`Fixes #123` / `Closes #456`) when applicable.

Respond to review feedback with additional commits on the same branch (or as requested by maintainers).

## Demo capsules & documentation

Long-term conventions for sandboxed demos and bounty-linked PRs are outlined in [`ROADMAP.md`](ROADMAP.md) (Phase A–D). Until those templates land in-repo, follow maintainer guidance on issue threads.

If you add or change a **major system**, update [`M3_SYSTEMS.md`](M3_SYSTEMS.md) and the completion snapshot in [`TASKS.md`](TASKS.md) in the same PR when practical.

## License

The repository license may still be unsettled for external contributions—see [`ROADMAP.md`](ROADMAP.md) §6 (Open Questions). Confirm with maintainers before assuming redistribution terms.
