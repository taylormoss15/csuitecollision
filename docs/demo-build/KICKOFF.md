# Kickoff prompt for Claude Code

Paste this into a new Claude Code session on this repo:

> Build the C Suite Collision product demo described in
> `docs/demo-build/BRIEF.md`. Read `CLAUDE.md` and every doc in
> `docs/demo-build/` first, including `DATA-MODEL.md`; shape all sample data
> to that model (organization → locations) so the backend can be swapped in later. Use `lib/scoring/` as the source of truth for all
> scoring; don't duplicate its math. Build under `app/demo/`. Start with the
> owner scoreboard for the Ridgeline sample shop and the leak model
> (`lib/scoring/leaks.ts`), then the onboarding flow (`docs/demo-build/ONBOARDING.md`), the area drill-down, Metric Studio, MSO
> roll-up, role views and accountability plan, in that order. Add tests for
> the engine. Work through the acceptance checklist at the end of the brief
> and report which items pass.
