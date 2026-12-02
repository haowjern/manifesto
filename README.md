# OpenManifesto

The tracker starts with federal election manifestos. Budgets, laws and government announcements can provide evidence for an existing campaign pledge.

- [GE15 · Pakatan Harapan](ge15-pakatan-harapan.md) indexes 12 selected campaign pledges. One has been assessed.
- [GE14 · Pakatan Harapan’s first 100 days](ge14-first-100-days.md) indexes ten campaign pledges. Four have been assessed.

## Preview the tracker

With Node.js 22, run `npm ci` and then `npm run dev`. Open the local URL printed by Next.js. Run `npm run build` to type-check and export the static site to `out/`. Next.js reads the campaign pledge Markdown files when building the page.

To publish on GitHub Pages, select **GitHub Actions** under **Settings → Pages → Build and deployment → Source**. The included workflow builds changes and deploys from the default branch.

Run `npm run typecheck` to check the app and test types. For browser tests, run `npx playwright install chromium` once, then `npm test`. CI checks types, runs the browser tests and builds the static export before publishing.

## Search and sharing metadata

The Open Graph and X previews share a 1200 × 630 image generated at build time. It uses the English title and description from the locale dictionary. Edit [the card layout](app/social-card.png/route.tsx) to change its visual design.

Edit the title and description in [the locale dictionary](app/i18n/messages.ts). Next.js uses them in search and social metadata. GitHub Pages supplies the production origin and base path in CI. When hosting elsewhere, set `SITE_ORIGIN` to the public HTTPS origin and set `PAGES_BASE_PATH` if the site lives in a subdirectory. The build uses these values for canonical links, localized alternates and the sitemap. On project sites the host controls the domain-root `robots.txt`, so submit the project’s `/sitemap.xml` URL directly to Search Console after deployment.

To check SEO locally, build with `SITE_ORIGIN=https://example.com npm run build`, then run `SITE_ORIGIN=https://example.com npm run seo:check` and `npm run seo:audit`. For a project-site build, set the same `PAGES_BASE_PATH` for all three commands. Lighthouse uses installed Chrome, or the executable specified by `CHROME_PATH`. CI saves the audit report with the workflow run.

## Performance checks

After a production build, run `npm run perf:check` with the same `PAGES_BASE_PATH` used for the build. CI warns when the homepage’s external JavaScript exceeds 215 KiB gzip and reports the compressed HTML size, which includes inline pledge data.

The Lighthouse report includes three mobile runs. CI warns when the median performance score falls below 90. These are lab measurements of the static export. Use field Core Web Vitals once the deployed site has enough traffic.

## Languages

English is currently enabled. The locale registry in [`app/i18n/messages.ts`](app/i18n/messages.ts) also defines Malay (`ms`), Simplified Chinese (`zh-Hans`), and Tamil (`ta`). To enable a language, add a complete `Messages` dictionary and register it under its locale code. Keep the `{count}` and `{total}` placeholders in the result count message.

The build generates a page at the enabled locale’s path, and the header selector lists enabled languages. The root remains the English homepage. To translate pledge titles or evidence, or link to a manifesto edition in that language, add overrides keyed by the pledge’s existing ID in the locale config. Missing translations fall back to English. Prefer an equivalent English edition for the default source, and identify the language of evidence available only in another language.

## Contribute

You can submit evidence through a GitHub issue or add it to a pledge timeline in a pull request. See the [contributor guide](CONTRIBUTING.md).

The site footer links to the repository and evidence issue form. Local previews default to the project repository in `package.json`. GitHub Actions uses the repository running the build, and `TRACKER_REPOSITORY` can override either with an `owner/repo` value. Enable Issues on that repository for the form to be available.

## How to update a pledge

To add an election, register its year and Markdown file in [the election sources](app/pledges.ts). Use the GE15 table format for a new file. The browse page creates the section automatically and orders elections newest first.

1. Assign each new pledge a unique ID with the election prefix and lowercase words separated by hyphens, such as `ge15-restore-parliamentary-service-act`. Keep the ID when editing its title or rating. Link to the original promise and record who made it, who had responsibility, the deadline, and what would establish delivery. Keep each numbered manifesto pledge together and assess its parts within the entry.
2. Add dated evidence with a source and a short explanation of what it shows. Record an announcement, funding, a legal change, or delivery at the stage the source actually supports. Where an agency reports its own results, identify it.
3. Give the pledge a rating as of its deadline, or as of the latest review if the deadline is ahead or unspecified. Keep later developments in the same entry. If responsibility changes, record who took over, when, and what had already happened.

| Rating | When to use it |
| --- | --- |
| Met | The available evidence supports delivery of the full pledge by the date being assessed. |
| Partly met | The evidence supports delivery of a substantive part by that date. |
| In progress | The evidence shows work underway and the deadline is ahead or unspecified. |
| Not met | The evidence shows the promised action or result was absent at the deadline or explicitly abandoned. |
| Insufficient evidence | The evidence reviewed cannot establish an outcome. |
| Awaiting review | The pledge is indexed and the evidence review is pending. |

## License

The app code and its technical documentation are licensed under the [MIT License](LICENSE).

Original tracker content, including pledge summaries, ratings, and evidence notes, is licensed under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). When reusing it, credit **OpenManifesto contributors**, link to the original record and the license, and indicate any changes. The MIT copyright notice uses the project’s original name.

Third-party material, including manifestos, articles, and documents cited or quoted by the tracker, remains subject to its own terms.
