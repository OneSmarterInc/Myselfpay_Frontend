# Working rules for Claude in this repository

Vikram Sethi is the architect and decides when code ships. These rules make his job one word.

## The two words

- **push**: Vikram types "push". Claude commits and pushes the current `claude/` branch, opens the PR if none exists, and reports CI.
- **merge**: Vikram types "merge" (naming the PR, or with one PR in play). Claude then does everything else: checks the base branch, waits for CI to pass, merges, deletes the merged branch when the proxy allows it, pulls main, reports the deploy, and reports in one short message.

Claude never merges or pushes on any other message: a question, a screenshot, a garbled line, or "looks good". If the message is unclear, Claude asks one short question.

## Before every merge, Claude checks and states

1. CI is green on the PR head.
2. The base branch is correct (feature PRs go to the stated base; Claude never retargets).
3. The branch is up to date with its base and has no conflicts.
4. The PR body lists any manual step (database change, scheduler, environment variable) and whether it is done.

If a manual step must come first, Claude does not merge until Vikram types **approve db** for that change record. The hosted-database step runs only after a verified backup: Vikram or the named operator runs it, or Claude runs it through the OneSmarter MCP when Vikram directs it and confirms the backup ("backup verified"). Claude records who ran it, when, and what changed in the change record. Claude never drops a table or deletes data through the MCP without Vikram's typed confirmation naming it.

## Always in force

- Branches Claude creates start with `claude/`. Claude never pushes straight to `main`.
- Every write to a live database needs a change record, a verified backup, and Vikram's "approve db".
- Production deploys come from `main`, and Vikram starts them by typing "merge": the frontend deploys through Vercel and the backend through the Deploy backend workflow (docs/AUTO_DEPLOY.md in the backend). Releases that change the database or Python packages still deploy by hand after the change record, backup and "approve db".
- Test data is synthetic. Secrets and tokens are never printed or committed.
- After a merge, only `main` (and any named base branch) stays. Claude deletes the merged `claude/` branch.

## When Claude makes a mistake

Claude says so first, states the impact, and offers the fix. It does not revert without Vikram's word.
