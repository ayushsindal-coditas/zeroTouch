# zeroTouch: Product Factory

Ticket in, tested software out. You give it a local git repository and a requirement. A team of agents runs the
whole line, and nobody touches the code in between:

```
requirement ─▶ planner ─▶ [plan gate] ─▶ per issue, each in its own git worktree:
     tester (acceptance tests from the ticket) ─▶ builder (+ up to 3 repairs) ─▶ checks ─▶ reviewer
     ─▶ changes requested? back to the builder (2 rework rounds max, then blocked for a human)
     ─▶ [merge gate] ─▶ merge into the run's integration branch ─▶ re-run every check (roll back on regression) ─▶ done
─▶ the next stage unlocks ─▶ all done: fast-forward the base branch ─▶ report
```

It is the [product-factory](https://github.com/multica-ai/multica) skill, rebuilt to run on its own on **opencode
with free models** (no Claude at run time), with a Sunset UI control screen.

## Quick start

```bash
npm install                    # needs access to the @coditas-ai registry (.npmrc)
npm i -g opencode-ai           # the agent runtime
cp .env.example .env           # OPENCODE_MODEL=opencode/big-pickle (free); see `opencode models`
npm run web:build && npm run dev   # control screen at http://127.0.0.1:3000
npm run demo                   # end-to-end run on a generated sample repo
npm run run:cli -- <repo> "<requirement>"   # headless, autonomous
npm test                       # 34 tests, no AI calls (agents are scripted)
```

## The team

| Role | Who | Job | Permissions |
|---|---|---|---|
| Lead | deterministic code ([src/factory/lead.ts](src/factory/lead.ts)) | Schedules issues, runs checks, writes every hand-off to the board, merges | — |
| Planner | opencode | Turns the requirement into issues with acceptance criteria. Defaults to one issue, and splits by behaviour into stages only when that's justified | read-only |
| Tester | opencode | Writes acceptance tests **from the ticket, before any code exists**. Any non-test edit is thrown away | edit (tests only) |
| Builder | opencode | Implements one issue on its own branch, with a repair loop on failing checks | edit, plus the discovered check commands |
| Reviewer | opencode, can be a different model | Judges the diff against the ticket and posts `VERDICT: APPROVE / CHANGES_REQUESTED` | read-only |

The lead is code, not an LLM, so free models can't derail the process. Agents return text; the lead records it.

## Nobody marks their own homework

- The tester's tests are committed before the builder starts. **If the builder edits them, the edit is reverted**
  and logged. The same happens if it deletes or weakens any test that already existed.
- If the builder disputes a test (`TEST_DISPUTE:`), the tester, not the builder, gets one chance to fix it against
  the ticket.
- A separate reviewer judges the work. Set `OPENCODE_MODEL_REVIEWER` to give it a different model.
- **Gate:** a merge needs reviewer APPROVE *and* green checks. An approval never overrides red checks.
- After every merge the full suite runs again on the integration branch. A regression rolls the merge back and blocks
  the issue.

## Human gates (optional)

Autonomous is the default. Turn on **Require human approval** (UI switch or `REQUIRE_APPROVAL=1`) and the run:

- stops for plan approval;
- stops before every merge;
- waits for answers on blocked issues.

All three are done in the UI: the Approve plan dialog, the issue drawer's Approve merge, and Answer.

## The board

`<repo>/.factory/board/PF-<n>.md` (git-excluded) is the same format as product-factory's `board.py`, so
`python board.py list` works on it. Every agent turn ends with an entry in the issue's Activity log, with its author
(`planner`, `tester`, `builder`, `reviewer`, `lead`, `gate` or `human`).

## Status reports and the trail

Every `STATUS_INTERVAL_MS` (default 3 min), and at every station change, the factory writes
`.factory/runs/<id>/status.md` and appends it to `status.log`:

```
# status · team zerotouch · 14:45
task: 1 of 2 · Add divide(a, b) to the calculator
station: review
tests: 5 of 5 passing
commits: 3 so far
cost: $0.00 so far (98k in / 3k out tokens)
stuck on: nothing
```

The numbers come from the run itself: the parsed test output, the commits the factory made, and opencode's
`step_finish` cost and token events.

Each run also leaves:

- `run.log`
- `ai-<label>.json` for every agent call (the prompt plus the answer)
- `plan.json`
- `report.md` / `report.json`
- `diff.patch`
- the board
- commits on the branches, prefixed with the issue ID: `PF-1: acceptance tests (tester)`, `PF-1: <title>`,
  `PF-1: merge ...`

## Where the result goes

Issues merge into `factory/run-<id>`. When every issue is done and `FACTORY_DELIVER=merge`, the base branch is
fast-forwarded. This only happens if your checkout is on that branch and has no tracked changes; otherwise the result
stays on the run branch.

## API

| Method | Path | |
|---|---|---|
| GET | `/health` | opencode readiness |
| POST | `/runs` `{repoPath, featureRequest, requireApproval?}` | start a run (202) |
| GET | `/runs`, `/runs/:id` | runs (finished runs are reloaded from disk at startup); live status block, totals |
| GET | `/runs/:id/board`, `/runs/:id/issues/:issue` | board; issue body and activity |
| GET | `/runs/:id/status`, `/runs/:id/log`, `/runs/:id/report` | status log, run log, final report |
| POST | `/runs/:id/approve-plan`, `/runs/:id/cancel` | plan gate; stop |
| POST | `/runs/:id/issues/:issue/ship`, `/runs/:id/issues/:issue/answer` `{text}` | merge gate; unblock |

The server binds to 127.0.0.1 and refuses cross-origin writes. `ALLOWED_REPO_ROOTS` limits which repos it accepts.

## Safety

- Agents work in isolated git worktrees. Your checkout is only touched by the final fast-forward.
- opencode permissions are set per role through `OPENCODE_CONFIG_CONTENT`:
  - anything not allowed is denied;
  - shell access is limited to the discovered check commands;
  - git, curl, rm and web access are denied;
  - `.env`, keys and `.npmrc` are unreadable;
  - `external_directory` is denied.
- Commands run with a sanitized environment (secrets removed) and time limits, and the whole process tree is killed on
  timeout.

## Layout

```
src/factory/   lead.ts (pipeline), board.ts (board.py port), prompts.ts (role prompts), status.ts (status reports)
src/ai/        opencode.ts (provider, per-request permissions)
src/core/      config, guard (test integrity), implementation (permissions, context), orchestrator (v0.1 single-agent)
src/testing/   command discovery and the check runner;  src/tools/ git and process helpers
web/           Sunset UI control screen (Vite + React)
```

## Known limits

- Merge conflicts between parallel issues block the later issue. The planner defaults to one issue to avoid them.
- No PRs: everything is local git. Merging is done by the gate, or by a human in the UI.
- Free models are slow: a planner call takes about 1–3 minutes. `AI_TIMEOUT_MS` defaults to 15 minutes per call.
