# Run this repo as a small Plot factory

> Upgrade the Plot Config (review channel, merger, notify), specify the ruleset on `main`, start a fleet of at most two agents, and close four plans that shipped before Plot was adopted.

## Status

- **State:** Approved
- **Type:** infra
- **Review:** pr
- **Impl:** own branches
- **Approved:** 2026-12-11, Max Albrecht, plan-PR #205 merged

## Changelog

- (no user-facing change: Plot configuration and plan housekeeping only; no changeset)

## Motivation

The maintainer asks for features and approves designs, then tests release candidates. That flow stays. What changes is who does the middle: a Plot fleet of at most two agents builds and reviews the slices, and a coordinator watches the board, writes the plans and cuts the release candidates. The main goal is Plot experience, so every workaround is recorded as a Plot gap.

Today `## Plot Config` in `CLAUDE.md` holds only branch prefixes and plan folders. No review channel, no merger, no ruleset requiring `plot/review`, no fleet unit. Four plans in `docs/plans/active/` shipped in 2.0.0 (March 2026), before Plot was adopted, and still read `Draft`: they would show as open work.

## Design

### Approach

1. **Retro-close the four plans, without touching `State:`.** `/plot-approve` refuses old-format plans and records a git identity as approver; `/plot-reject` reverses a Delivered plan and pushes straight to `main`; Plot has no "shipped before adoption" end state. So each plan gets a Notes line naming the release and commit, and its `docs/plans/active/` link is removed. A plan with no link is only a convenience finding in the reconcile scan.
2. **Upgrade `## Plot Config`** (review channel, auto-review, merger, notify command). Keys are taken from the installed Plot version's documentation, 
3. **Ruleset spec** (a GitHub setting, applied by a person, not by this PR): replaces classic branch protection rule on `main`. Required checks: Lint, Build & Test; Security & Dependency Check; Docker Build Test; Skill Validation; Test on Node 22; Test on Node 24; plus `plot/review`. The classic rule is deleted only after the ruleset is active and a test PR has merged under it.
4. **Fleet**: start at most two agents with `plot-fleetctl.sh` after this plan is merged.

**Why a Draft plan is never dispatched** (evidence for removing the links): `plot-dispatch.sh` (line 2586) asks the domain rule `plangate` (`packages/domain/src/workflows/dispatch.ts`, Plot 2.45.0), which reads the plan's phase from `origin/main`, not from an index link. Only `case 'approved'` passes (line 614). `case 'draft'` returns the refusal `phase-draft` (line 639): "still Draft ... nothing may be dispatched". The fleet's eligibility reading (`plot-fleet-scan.sh`) calls a plan that is not approved `unapproved`: "nothing here may be dispatched".

### Kept behaviour

- Branch prefixes and the plan, active and delivered folders of `## Plot Config` in `CLAUDE.md` stay as they are.
- The release flow (changesets, "Version Packages" PR, GitHub release `meteoswiss-mcp-vX.Y.Z` publishing to npm and Docker) is untouched; `.github/workflows/` does not change.
- The six existing required checks keep gating `main`.
- Manual deploys to test and production stay outside this repo and outside the fleet.

### Open Points

- [ ] `[task-plot-config-keys]` Exact key names for review channel, merger and notify command, from the Plot docs.
- [ ] `[task-ruleset-ids]` Integration ids of the required checks and of `plot/review`, for the ruleset spec.
- [ ] `[question-draft-plans-no-link]` Whether the reconcile scan accepts four unlinked Draft plans as "index drift" only (expected: yes).

## Slices

### Plot Config (Branch: infra/meteo-factory-config)

- `infra/meteo-factory-config` — the `## Plot Config` upgrade; then `Review required since` once the ruleset is live

The plan PR itself (`infra/meteo-factory`) carries the plan and the retro notes on four pre-adoption plans; merging it is the approval.

## Notes

- Plot gaps found on the way: no end state for plans shipped before adoption; the approve writer cannot record a retro approval honestly; `/plot-reject` does not fit Draft plans.
- Public repo: this plan names no host, secret or private infrastructure.
