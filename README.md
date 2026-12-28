# Maiztro

> **What this is:** A harness for planning agent work: a draft plan has to be approved before any files are written · **Created:** 2026-12-28 · **Status:** portfolio extract

This is a copy prepared for a portfolio. It is disconnected from live systems and ships with blank config.

## Problem

Agent builders that write files as soon as they are asked leave no point to check what is about to happen.

## Architecture

- `src/cli`, `src/core`, `src/utils`: a TypeScript CLI. `plan:create` makes a draft, `plan:validate` checks it, `plan:approve` approves it, `artifacts:preview` shows the diff and `artifacts:write` writes the files. Plans, runs and logs live under `.maiztro/`.
- `src/maiztro`: a small Python runtime with an agent registry, a skill interface, a bounded file tool and a plan status model.
- `agents/`: two sample outputs.
- `docs/operating-patterns.md`: the rules and workflows pattern.

## What it proves

A human approval gate enforced in code: `artifacts:write` refuses a plan that is still a draft. Covered by TypeScript unit and integration tests.

## What it does not claim

- **No model is called.** Plans and artifacts come from templates based on the intent text.
- The Python web search, database, GitHub, Cursor and model client pieces are stubs.
- The approval gate can be turned off in config.
- Nothing schedules or runs the generated agents.

## Status

Early version (0.1.0), extracted from the branch holding the code.

## Run locally

```bash
npm install
npm test
node dist/cli/index.js init
node dist/cli/index.js plan:create --intent "Build a daily digest agent" --auto-save
```

Needs Node 20 or later. `npm install` builds the CLI. The git tests make commits in temporary repos, so a global commit hook can block them.
