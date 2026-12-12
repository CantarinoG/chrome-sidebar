# Contribution workflow

We keep `main` releasable and use focused branches and atomic commits.

## Branches

- Start each task from an up-to-date `main`.
- Use one branch per task, named `feat/<short-name>`, `fix/<short-name>`,
  `docs/<short-name>`, or `chore/<short-name>`.
- Keep unrelated work on separate branches.

## Atomic commits

- Make each commit one complete, coherent change that can be understood and
  reviewed on its own.
- Include the relevant tests or documentation with the change.
- Avoid mixing refactors, formatting, and behavior changes unless they are
  inseparable.
- Use an imperative subject, preferably in the form
  `<type>: <short description>` (for example, `fix: handle empty sidebar state`).
- Run the most relevant checks before committing; record any checks that cannot
  be run.

## Pull requests and merging

- Open a pull request from the task branch to `main`, with a concise summary,
  rationale, and test results.
- Resolve requested changes and ensure checks pass before merging.
- Preserve useful atomic commits when merging; prefer rebase merge when the host
  supports it. Do not squash several meaningful commits into one.
- Delete the task branch after a successful merge.

The repository currently has no remote configured. A hosting remote is needed
to open and merge pull requests; until then, branches and commits are managed
locally.
