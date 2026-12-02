# Development instructions

- Read [the product brief](docs/product.md), [the implementation plan](docs/plan.md) and [the simulation rules](docs/simulation.md). Begin application work after the user approves implementation.
- Preserve existing work. Use British English for interface copy and documentation. Build small, reviewable milestones and keep `docs/plan.md` current with status and verification results.
- Use React, TypeScript and Vite with the Node version in `.nvmrc` and the npm version in `package.json`. Commit the npm lockfile and ignore build output, dependencies and private credentials.
- Keep the shared scenario values in one configuration. Keep business calculations and mentor scripts independent of the UI. Use stable lesson IDs, version local data and verify compatible updates preserve learner work.
- Validate business commitments inside the same IndexedDB transaction that saves them. Save settlement effects and the resolution record together. Report a save as successful after the transaction commits.
- Verify the mobile layout at 360px and 390px. Test offline use and updates against the production build. Record physical-device checks and any outstanding verification in the milestone notes.

## Development and verification commands

| Command | Purpose |
| --- | --- |
| `npm ci` | Install the locked dependencies. |
| `npm run dev` | Start the development server. |
| `npm run lint` | Check lint rules. |
| `npm run typecheck` | Check TypeScript types. |
| `npm test` | Run the focused automated tests once. |
| `npm run build` | Create the production build. |
| `npm run preview` | Serve the production build for browser and offline checks. |
| `npm run test:browser` | Run the Playwright checks after building the app and installing Chromium. |

Run lint, type-check, tests and the build before reporting a completed implementation milestone. Keep the local browser launch and verification instructions in [README.md](README.md). Stop any temporary server used for verification.
