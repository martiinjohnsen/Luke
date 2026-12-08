# Luke development

Keep Luke agent and startup instructions in this project directory. Martin does
not want agent instruction files placed in his home directory. If a session
starts with the home directory as its working directory, locate this project
before answering a Luke startup request.

## Start here in every new session

- First user-facing step in a new interactive Luke editing session: ask exactly "Er du klar for å starte litt redigering av nettsiden din?" and wait for an affirmative answer before opening apps or starting code work. If the supplied startup prompt explicitly says START-LUKE.command already received that confirmation, do not ask twice or reopen the tabs. This gate concerns starting an editing session, not read-only questions or maintenance of these setup files during the current session.
- After confirmation, prepare apps using `./START-LUKE.command --confirmed` when local execution permits, then read this file, `LES-MEG.md`, and `START-HER.md`, check Git status and summarize readiness. If preparation fails, report the actual missing capability. Startup consent does not authorize SQL, deployment, or a code change by itself.
- Read `LES-MEG.md` before changing code. It contains the Norwegian project handover, user preferences, recent decisions, and verification limits.
- This directory is the main working repository. Inspect `git status`, branch, recent commits, and the actual remote before editing or publishing. Preserve unrelated user changes.
- At the end of substantive work, update the status and handover in `LES-MEG.md` with changes, checks, publication status, any database migrations, and the next step. Distinguish verified results from assumptions and pending work. Never store credentials or tokens there.
- Maintain the handover continuously, not only when coding ends. Record new explicit user preferences, corrections, decisions, changed requirements, discovered constraints, and useful workflow details as they arise. Routine documentation updates are authorized; do not wait for the user to request them again. Revise superseded guidance so the current instructions stay unambiguous, preserve useful dated history, and avoid duplicates or inferred personal traits. Update `AGENTS.md` too when a lasting working rule changes. Read and follow the maintenance section in `LES-MEG.md`.
- Publishing rule (Martin, 28 Nov 2026): when a requested change is finished and `npm run check` passes, commit only the task's files to `main`, push to GitHub and let Vercel deploy, without asking first. Work directly on `main` (not a side branch), keep the old version recoverable (tag/backup) for big redesigns, and report the commit and deploy status afterwards. Martin also said (28 Nov 2026): "gjør alltid alt selv" – do every step yourself, including running reviewed, tested migrations in the production Supabase SQL Editor, Vercel/Stripe steps and verification; never hand him copy-paste steps. Always verify that the exact script ran (compare content, not just "Success") before pushing code that depends on it. Never send keystrokes while another app (e.g. Word) is frontmost; prefer browser tools that do not take over his keyboard.
- Communicate in plain Norwegian Bokmål. The user is new to Terminal: explain where commands go and what they do. Complete authorized practical steps yourself when tools and access allow, except where Martin has chosen to paste the provided code or SQL himself.
- Browser access, authentication, permission settings, and reasoning effort are session-specific. Verify them; do not promise that a future session inherits them or claim a setting changed without evidence.

## Keep browser work economical

- Martin prefers to verify ordinary website appearance and interactions himself. For routine UI and feature changes, work from source files, run relevant local checks, and give him copy-ready code or exact file replacements with clear VS Code paths when he will paste the change. Do not automatically drive Chrome through every screen as a visual test.
- Keep verification economical: run one relevant local check after a focused change, and repeat it only to resolve a concrete failure or after further code changes. Preserve meaningful checks for database and persistence changes.
- Use Chrome or another browser for Stripe, Supabase, Vercel, authentication, or other external account steps when the task genuinely requires those services and no suitable direct tool is available. Make those visits focused and batch related checks. Browser access is not a reason to repeat tests that Martin can do himself.
- Ask Martin to do the final visual walkthrough of routine website changes, or provide a short checklist. State clearly which checks were local, which were done in external services, and which user-facing behavior remains for him to verify. Perform browser verification yourself only when it is necessary to diagnose a specific issue, establish a critical result, or Martin asks for it.
- Prefer concise, copy-ready SQL for Martin to paste in Supabase when that is his chosen workflow. Handle external configuration directly when he asks or when it is needed to complete the task. Never put secrets in chat, code, or handover files.

## Martin's lasting rules (collected 8 Dec 2026)

These come from Martin's corrections and decisions. Follow them in every session, together with `LES-MEG.md`.

Publishing and versions
- Commit with explicit paths (`git add -- <files>`). Never commit `.gitignore`, `README.md`, `CLAUDE.md`, `START-HER.md` or `START-LUKE.command`.
- Every published version bumps the service-worker cache name in `public/sw.js` and adds a short bullet to `LES-MEG.md` directly after the previous version's bullet.
- Run database migrations in production before pushing code that depends on them.
- Never put Martin's email address or other personal data in code.

Supabase SQL editor
- The editor runs the whole script as one transaction. A check that ends with `raise exception 'CHECK …'` rolls back every change in the same run. Run the change alone, wait for "Success", then run the check separately.
- Reset or delete data only in the calendar Martin names (usually «Martins Julekalender», id 83f1b1f1-0813-4e8a-bd98-213e6cdd5687), and only what he names. Ask in one short sentence if the scope could mean several calendars. Free Supabase has no backup.

Chrome
- Do not test in Chrome unless Martin asks ("det koster mye credits"). The Supabase SQL editor for migrations and data fixes is the exception. Say in the reply that a change has not been seen in the browser.
- Never work in Martin's own Luke tab; open a new tab.

Design
- Reuse existing patterns instead of making new variants: `.list-tools .sort-control` for selects with an arrow, `GameHeader`/`GameTimeBar` for game clocks, the neutral `--lift` background for boxes in dark mode. Check dark mode (`src/app/dark-tweaks.css`) in the same change.
- "Matt" means without glass. Everything you press that does something is glass in both light and dark mode. Choices you pick between (tabs, filters, names, dates) are matt, and only the selected one is glass. Things that cannot be pressed are matt.
- Dark mode: white in light mode becomes near-black, not grey or tinted. Boxes inside boxes are separated with borders, not ever lighter surfaces. Coloured details keep their light-mode colour. Text stays clear, glass buttons are muted with a clear edge, and background glow is weak.
- No "tron" edges in dark mode: new borders get a neutral, faint edge (for example `#ffffff12`), never `var(--line)`, `--glass-border` or other variables that become theme-coloured in `.calendar-palette`. Compare with light mode.
- Number badges in filter tabs are always round purple circles, also on the selected tab.
- The «Legg til ting» / «Legg til konkurranse» picker (`src/components/add-picker.tsx`) must show each type as the recipient sees it. Whenever the look of a competition or content type changes, update its preview in the same version. Most previews use the real component and follow automatically. The custom ones (reaction, puzzle image, image/video/audio/link icons, map) and the `[data-demo]` CSS must be updated by hand. Mention it in the reply.

## Preserve existing users and data

Existing calendars and recipient progress must survive website deployments.

- Keep calendar IDs, account ownership, invitation tokens, quiz question keys and progress keys stable across releases.
- Preserve the IndexedDB database `luke-advent`, its `workspace` store and existing account/local-storage keys. UI updates must not reset or reseed saved data.
- Keep version 1 calendar documents and older optional fields readable. Changes to stored data need a backward-compatible migration rather than replacement with an empty workspace.
- Never run production data resets or database tests against the live Supabase project. Database tests use isolated PGlite databases.
- Keep `tests/fixtures/existing-workspace-v1.json` as a frozen example of saved user data. Update-compatibility tests must continue to preserve its calendar contents, IDs, opened doors and quiz results.
- Run the relevant tests and production build for UI changes. Changes to persistence, permissions or migrations also require the isolated database tests.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
