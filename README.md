# Venture Lab

Venture Lab is a browser-based entrepreneurship learning app. Complete six short lessons, run a simulated T-shirt business and discuss your decisions with the scripted Business Mentor demo.

## Open the app in your browser

The project’s development toolchain is Node.js **22.23.5** and npm **12.2.3**. In the project folder, install them with `nvm install` followed by `npm install -g npm@12.2.3`. If your shell cannot find `nvm`, load it with `. "$HOME/.nvm/nvm.sh"` first.

```sh
nvm use
npm ci
npm run dev
```

Open the local URL printed in the terminal. Select **Continue Learning** to start a lesson or **Simulate** to place your first stock order. Press **Ctrl+C** in the terminal when you finish.

## Export a single HTML file

Run `npm run export:html` from the project folder. Open `exports/venture-lab.html` directly in Safari or share the file. It includes the app, styles, font and images. Lesson, chat and simulation progress lasts until you reload or close the page.

To export the installable app for a web host, run `npm run build` and upload the entire `dist` folder. Serve it over HTTPS so the service worker can provide offline access and the app can retain progress between visits.

## Try the offline download

Select Node 22 with `nvm use` if you have opened a new terminal. Check with `node --version` before building.

```sh
npm run build
npm run preview
```

Open the preview URL, select **Offline access** and choose **Download for offline use**. Wait for the confirmation, then take the browser offline and reload. Try opening a lesson, sending a scripted mentor message and starting a stock order. An order takes 30 seconds and a sales session takes 60 seconds.

Each browser origin has its own saves. The development and preview URLs usually have different ports, so use the same preview URL throughout an offline test. Learner data is stored in IndexedDB and downloadable assets are held in Cache Storage. Clearing site data can erase both. The production app shows a **Save and reload** action when a compatible update is ready.

Install from the browser’s home-screen or install menu on a supported device. For a physical phone, use an HTTPS test origin. Verify the icon, standalone launch, safe areas, on-screen keyboard and offline relaunch on iOS Safari and Android Chrome. See [PWA installation requirements](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable#https_localhost_or_loopback_are_required).

## Run the checks

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

The browser tests use a temporary local server for `dist` and close it when they finish. The tests cover desktop and mobile-width navigation, lesson completion, storage failure and retry, simulation settlement, the local mentor workflow, offline download and a compatible update. To use a locally installed Google Chrome instead, run `VENTURE_BROWSER_CHANNEL=chrome npm run test:browser`.

## How it works

React and TypeScript render the screens. Vite bundles a static app and generates the list of assets the service worker needs. Each business decision is validated against the latest saved balances inside an IndexedDB transaction. The transaction also keeps timer settlements and their results together. The mentor matches suggested topics and follow-ups with local scripts. Its conversations stay on the device.

- [Product scope and learner journeys](docs/product.md)
- [Implementation milestones and verification](docs/plan.md)
- [Simulation rules and worked examples](docs/simulation.md)

<details>
<summary>Workshop image</summary>

The [Dashboard photo](public/images/workshop.jpg) was generated with the built-in image generation tool and saved as a compressed JPEG for local and offline use.

> Use case: photorealistic-natural. Asset type: web app dashboard hero photo for Venture Lab, a T-shirt business learning app. Landscape editorial product photograph of a small independent clothing studio: a tidy stack of finished heavyweight blank olive-green, cream and charcoal T-shirts on a dark green wooden packing bench, a simple kraft parcel and a spool of twine, softly lit by directional afternoon daylight from the right. View from slightly above and close enough to see the knit texture. Main objects in the centre-right of the composition, dark forest-green shadows to the left edge, subtle film grain, sophisticated understated small-business aesthetic. Wide composition. No logos, labels, text, watermarks or people.

</details>
