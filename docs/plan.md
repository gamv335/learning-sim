# Implementation plan

**Status** — MVP implemented and ready for local browser review. Browser and physical-device verification are pending.

The [product brief](product.md) defines the learner journeys and acceptance criteria. The [simulation rules](simulation.md) define the shared scenario, timing and accounting. The project started in an empty folder. The development toolchain uses Node 22.23.5 and npm 12.2.3. Use `npm ci` to install the versions in the lockfile. [Vite setup and requirements](https://vite.dev/guide/#scaffolding-your-first-vite-project)

## Architecture

| Part | Approach |
| --- | --- |
| App and features | Use a React, TypeScript and Vite app with a shared mobile navigation shell. Keep the Learn, Business Mentor and Simulate screens and feature logic in their own modules. Links identify lessons or results by stable IDs. |
| Shared content and rules | Keep a typed scenario configuration and the ordered learning content in source. Worked examples, mentor prompts and results use the same calculation functions or inputs. Example exercises use their own data. |
| Learner data | Use versioned IndexedDB stores for learning, chat and the business. Use stable content IDs, explicit schema upgrades and small feature-specific read and write operations. Show Saved only once a write commits. Keep failed drafts available to retry. |
| Business engine | Keep calculations independent of React and make the current time an input. Validate and apply commitments and settlements against the latest stored state in a single transaction. Keep a durable result ID for each activity. |
| Scripted mentor | Map suggested topics and supported follow-ups to a local response function. Keep the conversation interface independent of the scripts. Store a readable snapshot of supplied context so old conversations remain useful after a business reset. |
| PWA | Ship a manifest with a start URL, standalone display and appropriately sized icons. Use a service worker and versioned Cache Storage for the app shell and the single offline download. Cache required assets together and confirm availability only after checking the active worker and download. |

Learner records and downloaded assets have different lifecycles. Preserve the IndexedDB database on compatible updates. Keep the current offline bundle usable while preparing its replacement. Offer a visible update action and finish pending saves before a user-initiated reload. An update or download failure should leave the current session usable with a clear retry state. [Service worker lifecycle](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers#replacing_an_existing_service_worker)

## Milestones and dependencies

Use the local browser for the first review and for testing the core learner journeys as they land. Add the full offline download and home-screen installation guidance after those journeys are working. Mark a milestone complete when its checks pass. Record the commands run, the results and any device checks still outstanding.

| Milestone | Depends on | Status |
| --- | --- | --- |
| 1. Foundation and browser preview | Implementation approval | Implemented |
| 2. Learn and Dashboard | 1 | Implemented |
| 3. Simulation and decision history | 1, with lesson links from 2 | Implemented |
| 4. Business Mentor and connected journeys | 1–3 | Implemented |
| 5. Offline download, production verification and handover | 1–4 | Implemented. Browser verification pending. |

### 1. Foundation and browser preview

Initialise Git, scaffold the app, install dependencies and ignore generated files and credential files. Set up npm scripts, TypeScript checking, linting and the test runner. Add the four navigation destinations, loading and failure states, versioned local storage and the PWA manifest and worker for the app shell.

Check browser navigation on localhost and verify that a sample learner record survives a reload. Check cached app-shell loading against the production preview and confirm that a failed local write is reported accurately. Provide the browser launch commands for review.

### 2. Learn and Dashboard

Write the six lessons and build path, course and lesson views. Implement Previous and Next, draft autosave, completion checks and the resume position. Wire the Dashboard to the saved records and add a link to the business summary.

Test blocked and successful lesson completion, completion recorded once, course and path progress advancing after each required lesson, completion dates derived from records, and draft and resume restoration after reopening. Check that illustrative exercises leave the business untouched.

### 3. Simulation and decision history

Build the engine, activity persistence and result views. Add stock and sales forms with a commitment preview, followed by price comparisons, history, optional reflections, milestone badges and confirmed business reset. Show recent settlements on return and link relevant decisions back to Learn.

Test the worked examples, zero demand, stock-limited demand and loss-making sales. Cover insufficient resources, one active activity of each type, overlapping finishes, recovery and reset. Verify that activity effects survive reopening and apply once across repeated settlement attempts, including competing writes and a failed transaction followed by retry.

### 4. Business Mentor and connected journeys

Add the three scripted topics and their follow-ups, the unsupported-message fallback, conversation history and deletion. Connect the lesson and result entry points. Verify that supplied context is visible and preserved when a conversation is reopened. Check the disclosures before sending a message and verify that replies use no network requests and cannot change learning or simulation records.

### 5. Offline download, production verification and handover

Add the full offline download action, availability indicators and home-screen installation guidance. Run lint, type-check, focused tests and the production build. Use a temporary production preview for browser verification. Verify first download, failed download and retry, offline reload and direct navigation, all three connected experiences offline, and an update with a draft and business history present. Check portrait and landscape layouts, keyboard navigation, visible focus and forms at 360px and 390px.

Record which checks were run on physical iOS Safari and Android Chrome. Installation from the browser, home-screen icon and standalone launch, safe areas and soft keyboard behaviour, and offline relaunch from the home screen need real-device confirmation. Physical-phone installation checks need a secure origin, such as an HTTPS test site. [PWA installation requirements](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable#https_localhost_or_loopback_are_required)

Document setup, test commands and known limitations in `README.md`. At handover, tell the reviewer to run `npm ci` and `npm run dev`, then open the local URL printed in the terminal. Document `npm run build` and `npm run preview` for production browser checks. Stop temporary verification servers after the checks.

The initial test and verification commands are listed in [AGENTS.md](../AGENTS.md).

## Verification results

- `npm ci`, `npm run lint`, `npm run typecheck` and `npm run build` passed under Node 22.23.5 and npm 12.2.3. All 13 tests passed in `npm test`, covering lesson progress, saved records, mentor scripts, simulation accounting and exactly-once settlement. The locked dependencies installed successfully. npm reported that it skipped the optional `fsevents` install script, and the packaged macOS watcher loaded successfully.
- The generated production worker passed a simulated cache check covering shell installation, a failed download and retry, offline asset lookup and cache preparation for an update.
- Playwright discovered five production browser tests. Headless Chrome was blocked by the sandbox and approval to rerun it outside the sandbox was declined. Run the browser suite using [the README instructions](../README.md#run-the-checks) to verify the 360px and 390px layouts, browser storage, offline reopening and a browser update.
- Safari WebDriver could not start a test session because **Allow remote automation** was disabled. Safari verification is pending. The [offline preview instructions](../README.md#try-the-offline-download) also apply to a manual Safari test.
- Home-screen installation, standalone launch, soft keyboard behaviour, safe areas and offline relaunch on physical iOS and Android devices are pending.
