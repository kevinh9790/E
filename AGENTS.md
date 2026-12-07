## Working rules

- Keep one task in one conversation. Start a fresh conversation when the context becomes long, and point it to the current spec instead of carrying stale history. Treat input-heavy conversations as a major cost; the working estimate is about 100:1 input to output.
- Keep this file concise and human-maintained. Add only durable, repository-wide rules; put task details in specs. The owner's planning estimate is that AI-generated rule files can raise cost by 20–23% without reliably improving success.
- Plan before acting. Define scope, dependencies, and acceptance criteria first. Short replies alone save little; good planning is estimated to reduce cost by 30–40%.
- Verify changes against agreed checks and fix the cause of failures. After two unsuccessful correction attempts, stop and ask a human to judge the next step.
- Use one coding agent at a time. Other agents may research or review, but only one agent writes code. The owner's estimate is that parallel coding can cost 7–15× more and reduce performance by 39–70%.

The percentages and ratios above are owner-provided planning estimates, not measurements from this repository or claims made by mattpocock/skills.

## Agent skills

### Issue tracker

Issues and specs are tracked as local Markdown under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Use `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, and `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Use a single-context root `GLOSSARY.md` and `docs/adr/`. See `docs/agents/domain.md`.
