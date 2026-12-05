# Contributing pledge evidence

## Submit an issue

Open **Issues → New issue → Submit pledge evidence** on GitHub. Give the pledge name or link, a public source, its date if known, and a short explanation of what it shows. Evidence of progress, setbacks, and corrections is welcome even when the rating stays the same.

## What counts as evidence

Evidence is a publicly checkable source tied to a date or period that supports a specific claim about a pledge. A timeline entry can document a milestone without changing the rating. Change a rating when the evidence meets the criteria for the new rating and explain how it does so.

- **Match the source to the claim.** Prefer the most direct public record. Use the parliamentary record for a vote, the Gazette for commencement, and published results or an audit for a promised outcome. Attribute statements to the person or body that made them. Reliable reporting can fill gaps when the original is unavailable. One source can establish a straightforward fact. Seek independent corroboration when a claim is disputed or the available source leaves a material gap.
- **Check the scope.** Before marking a pledge **Fulfilled**, verify every material part of the delivery test, including any target, deadline or population it covers. A pilot can establish progress. Compare with the pre-pledge baseline when the promise is to expand or improve an existing service.
- **Describe gaps precisely.** For unfinished pledges, check years with no timeline entries for missed milestones. For the festive food pledge, record which festivals, places and foods the search covered. Say where inspections confirmed adequate stock and where the sources checked contained no shortage reports. Use **Not started** when a documented review finds no verified work on the specific pledge. Explain which records were checked and what they establish.

## Open a pull request

Find the pledge’s Markdown file in [`content/pledges/`](content/pledges) and add a dated bullet with a short summary and a public source. Put the citation beside the claim, name the document or issuing body in the link label, and include the relevant page, section, question, or table. Link directly to that part when possible. Keep the permanent ID and filename when editing a title or rating. If you propose an assessment, add a rationale comparing the evidence with the [delivery test](README.md#how-to-update-a-pledge). Link the issue if there is one.

A maintainer reviews the source and records the reason for any rating change. When adding an assessment, fill in `reviewProcess` with the sources and checks another reviewer would need to repeat it.

Give each indexed pledge a current `assessment.status` and a dated rationale explaining the evidence and any material limits.

- **Who can act (`responsible`).** Required for published pledges. Name the institutions with authority to deliver the pledge. Where authority is shared, explain who can take each step.
- **Why they pledged it (`manifestoReason`).** Add the reason when the original manifesto gives one. Attribute section-wide context as such. Leave the field blank if the manifesto gives no clear reason.

## Write the delivery test and review process

- **What counts as delivery (`deliveryTest`).** State what would have to happen for the pledge to be fulfilled. Use the manifesto's wording to identify who it covers, what action or result it promises, and any stated target or deadline. If it promises to expand or improve an existing programme, specify what change would count. If it promises a result, name the result that needs to be observed. Leave the choice of policy open where the manifesto does.
- **How we review (`reviewProcess`).** Name the records to check and what to look for in them. Include the baseline for a promised change, the groups or places to check, and the periods to cover for a recurring pledge, where relevant. Record what the checks found in the timeline and explain any gaps that affect the rating.

For example, the agricultural tax pledge promises to help companies and small-scale farmers access exemptions. The delivery test calls for a documented post-GE15 measure that helps both groups apply or qualify. The review compares tax orders, application forms and ministry guidance before and after GE15, checking which groups each change covers. A source that confirms existing eligibility establishes the baseline.

## Write timeline entries

- Check each calendar year from the start of the government’s term until the pledge is fulfilled or the term ends. For an ongoing term, include the current year through the review date. If the sources you checked reveal a meaningful update, record it on the date it happened. If they reveal none, add a year-only entry beginning with `No relevant update found.` Name and link the records you checked, and give the cutoff for a partial year. A missing entry does not establish that a year was checked. Add later evidence if it surfaces.
- Use the date of the event and the most precise date the source supports. Keep entries in chronological order in the Markdown file. The site sorts the whole timeline newest first and uses the start of a month or year to place entries with partial dates. Use the assessment’s `asOf` field for the review date.
- For budget evidence, date the entry by the milestone it records, such as tabling, parliamentary approval, or disbursement. Name the budget year in the summary and cite a source for the milestone. For example, date an announcement in Budget 2026 to 10 October 2025, when the budget was tabled.
- When the evidence satisfies the delivery test, mark the milestone **Fulfilled** and explain what completed the pledge. For a pledge with several parts, use the date when the last required part was delivered. Cite the evidence for earlier parts in their own dated entries.
- When a timeline has a **Fulfilled** badge, look for an earlier dated milestone that justifies an **In progress** badge. Use the earliest verified step towards the specific delivery test, such as a bill being tabled or a pilot beginning. A pledge can go directly to **Fulfilled** when delivery happened in one step or when the delivery record is the first evidence you can verify. Add an earlier badge if supporting evidence later surfaces.
- When new evidence changes the rating, update `assessment.status`, the rationale, and the assessment date or deadline reference in the same pull request. Start the milestone entry with the bold status and a period, for example `**In progress.**`, `**Fulfilled.**`, `**Partially fulfilled.**`, or `**Unfulfilled.**`. The tracker automatically shows the status label below the date and colours the dot. Keep earlier milestone labels when later evidence changes the rating. An initial **Not started** rating belongs on the pledge card. Record the dated evidence supporting it as an ordinary timeline entry.
- When the latest marked milestone leaves the current rating unrepresented, the timeline shows a **Tracker assessment** entry using the assessment date or recorded deadline. Use a marked evidence entry when the event date is known.
- When a pledge promises an increase or expansion, show the previous and new levels together in the entry documenting the change. Include the percentage change where it helps readers understand the increase and the figures are comparable. Describe new categories separately.
- Keep follow-ups that add a substantive fact, such as new funding, results, an expansion, or a rollback. Describe what the source establishes. For example, use **Funding planned** for a budget allocation and cite a spending record for any claim about disbursement. Link a routine programme page update from a relevant entry when it helps readers find the current rules.

### Add a pledge from a past term

- Start with the original manifesto and confirm who made the pledge, its scope and any stated deadline. Use the government’s actual dates in office to set the review period, including when the term ended early. Use earlier records to establish the baseline for a promised change. Date any delivery after that government left office and identify the administration responsible.
- Work through each year in the review period. Use official records and contemporary reporting to reconstruct the timeline. A later report can support an earlier entry when it dates the event. For a year with no update in the records checked, follow the annual entry rule above. If records were inaccessible or too incomplete to draw a finding, use `Review coverage limited.` and explain which sources you could consult and what remains unknown.

## Record a public update

The build generates Update history from Git commits that add, edit or remove Markdown pledge records. Each affected pledge gets its own entry. When a published change moves a pledge from one rating to another, the history automatically shows the previous and new ratings alongside any newly cited evidence it detects. The history uses the date the change landed on the branch being published. The pledge timeline keeps the date of the underlying event and its sources.

When reviewing a pledge, also check its manifesto passage for the party’s stated reason and any deadline. Record the reason as a short, attributed paraphrase and cite the relevant page. If the chapter gives the reason for a group of pledges, identify it as chapter context. Leave optional fields blank when the sources give no basis for filling them.

## Licensing contributions

By submitting a contribution for inclusion in the project, you agree to license your original code and technical documentation under [MIT](LICENSE) and your original tracker content under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Submit material you have the right to share. Link to third-party sources and summarize what they show in your own words.

## Updating the interface

- Edit shared colors, fonts, spacing, corner radii, touch sizes, and focus rings in [`app/tokens.css`](app/tokens.css). Use tokens by purpose. For example, use `var(--text-muted)` for secondary text and `var(--border-control)` for form controls.
- Reuse [the components in `app/ui`](app/ui) for common controls. Use `Button` for actions, `Input` and `NativeSelect` for labeled fields, and `Badge` for pledge statuses. Pass the translated label to the badge and the underlying status separately so its meaning survives translation and is visible without color.
- The [shadcn/ui config](components.json) selects Base UI. Use its registry when adding a component, then use Tailwind’s semantic classes such as `bg-background` and `text-foreground` to inherit the tracker theme. The site uses Tailwind utilities with its existing CSS base styles.
- Keep page-specific layout in [`app/globals.css`](app/globals.css) and user-facing copy in [the locale dictionary](app/i18n/messages.ts). Check keyboard focus and narrow-screen layout when changing a component. Local test commands are in the [README](README.md#preview-the-tracker).
