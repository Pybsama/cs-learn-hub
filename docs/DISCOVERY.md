# Publish your own copy

The app runs locally with `npm ci` and `npm run dev`. For a public fork, set the canonical HTTPS origin in [site.ts](../scripts/discovery/site.ts) to your own host without a trailing slash. Check your attribution against the [licensing guide](../CONTENT-LICENSE.md). A site that includes the learning materials must comply with their noncommercial terms.

Run `npm run build`, then `npm run preview`. Try the home page, a practice question, its interactive lesson, the course switcher and the About page. The [practice catalogue](../scripts/discovery/puzzles.ts) drives the practice directory, static pages and sitemap. The build also includes a local Python interpreter for the workshop.

Run `npm run --silent discovery:manifest` to validate the static output. Upload only the contents of `dist/` to a static host at the site root. Serve WebAssembly as `application/wasm`. Keep the third-party notices in the output and retain the MIT notice when distributing the software. Never publish local credentials or test results.

After configuring your own origin, `npm run discovery:verify` compares the published pages against the build. The read-only browser check is `npm run discovery:smoke`. The public source contains no production deployment credentials, search ownership proofs or automated submission tools.

The [visit counter](../public/visits.js) only runs on the original CS Learn Hub origin. Forks do not send pageviews to the original site. The app keeps learner progress in browser storage. Do not collect or publish a learner's answers or backups.
