# OpenManifesto

The tracker starts with federal election manifestos. Budgets, laws and government announcements can provide evidence for an existing campaign pledge.

- [GE15 · Pakatan Harapan](ge15-pakatan-harapan.md) records the full review of all 39 policy sections of the coalition's English manifesto. The checklist links to each pledge and explains how repeats and overlapping commitments were counted.
- [GE15 · Barisan Nasional](ge15-barisan-nasional.md) maps all 99 numbered PADU offers to their tracker records and CAP categories.

## Preview the tracker

With Node.js 22, run `npm ci` and then `npm run dev`. Open the local URL printed by Next.js. Run `npm run build` to type-check and export the static site to `out/`. Next.js validates and reads the individual records under [`content/pledges/`](content/pledges) when building the page.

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

The build generates a page at the enabled locale’s path, and the header selector lists enabled languages. The root remains the English homepage. Set `language: ms` or the appropriate language tag in the pledge’s front matter when its text is written in a language other than English. Translate pledge titles and notes by ID in the locale config. Each field uses the selected language when available, then English when available, then the text from the pledge record.

Add equivalent manifesto editions to the record’s `sources` list. The app prefers a source in the selected language, then English, then the first available source. Identify the language in the link label and explain differences between editions in the record’s notes.

## Contribute

You can submit evidence through a GitHub issue or add it to a pledge timeline in a pull request. See the [contributor guide](CONTRIBUTING.md).

The site footer links to the repository and evidence issue form. Local previews default to the project repository in `package.json`. GitHub Actions uses the repository running the build, and `TRACKER_REPOSITORY` can override either with an `owner/repo` value. Enable Issues on that repository for the form to be available.

## How to update a pledge

1. Add the election year or pledge maker to [`content/catalogue.yml`](content/catalogue.yml) if needed. A shared coalition pledge belongs to the coalition. A pledge from a member party’s own manifesto belongs to that party.
2. Create one Markdown file per independently assessable promise under `content/pledges/<election>/<pledge-maker>/`. Use the permanent ID as the filename and keep it when editing the title. Record one primary topic and cite the original document, page or item, and language. Keep the source reference if several records come from the same manifesto passage. See an [existing record](content/pledges/ge15/ph/ge15-introduce-a-political-financing-law.md).
3. Add dated evidence as Markdown bullets in oldest-to-newest order with a summary and public links. The site displays the latest entries first. Distinguish announcements, funding, legal changes and delivery. Identify an agency when it reports its own results. Use the prose above the timeline for source wording or scope notes.
4. To publish a pledge, add a delivery test, a review process, and an assessment with a supported `status`. Give the rating a rationale and an assessment date, or use `atDeadline: true` with the pledge’s recorded deadline. Keep subsequent developments in the same evidence timeline.

Use `manifestoReason` for a short paraphrase of the party’s stated rationale, supported by the manifesto citation. Record the delivery date and any context readers need to understand the rating in the timeline.

Use `deliveryTest` for the standard a pledge must meet and `reviewProcess` for the sources and checks used to assess it. Record the findings in the evidence timeline. See the [contributor guidance and example](CONTRIBUTING.md#write-the-delivery-test-and-review-process).

Pledges default to `type: one-off`. Use `type: recurring` for commitments that need repeated checks, and record findings and a source for each period in `recurringReview`. For the festive food pledge, record supplier coordination and food availability separately.

Use `coalitionContext` for a sourced explanation of government backing, a compromise or a shared delivery decision. Include a `summary` and a public `source` URL. Keep the original manifesto maker and rate delivery against the original promise.

### Categorise a pledge

Set `capSubtopic` to one quoted code from the [Comparative Agendas Project Master Codebook](https://www.comparativeagendas.net/pages/master-codebook). Choose the code that best describes the promised action and keep the original manifesto headings in the source references. For example, a paddy price subsidy uses `capSubtopic: '402'` (Subsidies to Farmers).

The versioned codebook in `content/catalogue.yml` supplies both labels and the parent topic. The tracker groups pledges by major topic, and the Topic filter accepts either a major topic or a subtopic. CAP codes support browsing and search.

| Rating | When to use it |
| --- | --- |
| Fulfilled | The available evidence supports delivery of the full pledge by the date being assessed. |
| In progress | The evidence shows work underway or partial delivery, and the deadline is ahead or unspecified. |
| Not started | A documented review found no verified work on the specific pledge, and the deadline is ahead or unspecified. |
| Partially fulfilled | A meaningful part was delivered and the remainder missed its deadline or was dropped. |
| Unfulfilled | The deadline passed or the pledge was explicitly abandoned without meaningful delivery. |

Every indexed pledge has an `assessment.status`. For **Not started**, document what the review checked and cite the sources that establish the current position.

## License

The app code and its technical documentation are licensed under the [MIT License](LICENSE).

Original tracker content, including pledge summaries, ratings, and evidence notes, is licensed under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). When reusing it, credit **OpenManifesto contributors**, link to the original record and the license, and indicate any changes. The MIT copyright notice uses the project’s original name.

Third-party material, including manifestos, articles, and documents cited or quoted by the tracker, remains subject to its own terms.
