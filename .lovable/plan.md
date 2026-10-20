# Paytm AI Voice Interview Operations Control Center

## Goal
Replace the home-page placeholder with a polished, interactive seven-module operations dashboard based on the uploaded specification. Keep the app frontend-only: seeded demo state is the default; calls to the Python service happen only after an administrator explicitly enables live mode.

## Build
- Establish a focused enterprise visual system in `src/styles.css` and build the dashboard at `/`, including a live Asia/Kolkata clock, backend settings, persistent browser demo state, responsive navigation, and clear live/demo status.
- Seed the two specified candidates and representative ongoing, scheduled, unanswered, and evaluated calls. Add working call-board tabs and safe demo transitions (hang up, retry, reschedule, cancel, move, and inspect evaluation); live mode routes deliberate actions to the configured backend.
- Add the working-hours controller and IST-aware scheduling rules; provide candidate management with create, search, import preview, export, and schedule/call actions.
- Add editable role/JD/question-bank tools, agent and evaluation prompt settings with compiled preview, voice/persona controls, transcript/evaluation inspection, and searchable/filterable operations logs.
- Keep demo data and settings in browser storage. Do not introduce cloud services, invented backend endpoints beyond those in the brief, or pretend backend actions succeeded when unavailable. Make unsupported document parsing and absent real recordings clearly distinguishable from functional demo interactions.
- Add focused tests for IST operating-window enforcement and scheduling decisions, following existing project test conventions.

## Technical approach
- Use the existing TanStack Start route and installed React, Tailwind v4, shadcn, Lucide, and Recharts dependencies.
- Keep dashboard state and domain types in small client-safe modules; no server handlers are needed. Use the existing design tokens, adding semantic tokens for the dashboard palette.
- Provide unique page metadata on the `/` leaf route and retain the root shell.

## Verification
- Run focused tests for scheduling and operating-window rules.
- Verify the preview builds successfully and use the browser to inspect the dashboard and exercise representative demo interactions.
