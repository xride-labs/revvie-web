<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Revvie web: read before changing UI

- `PRODUCT.md`: who the web app is for (club managers, brand owners, admins; riders use the
  mobile app), launch status (closed beta, Android APK, no store listings) and the honesty
  rules (nothing cosmetic or fabricated).
- `DESIGN.md`: the Graphite Telemetry / Revvie Cockpit design system (Chakra Petch + Atkinson
  Hyperlegible Next, one racing-red accent, tokens in `app/globals.css`).
- `../docs/web-redesign/07-foundation-api.md`: tokens and classes to use, shared components in
  `components/ui` and `components/patterns`, nav config in `config/nav/*`, module ownership and
  how to add an RTK endpoint without colliding with other work.
- Heavy commands (tsc, eslint over the repo, vitest, next build, pnpm install) run through
  `bash C:/tmp/with-lock.sh heavy <cmd>` on the shared dev machine.
