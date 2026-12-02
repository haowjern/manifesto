# Contributing pledge evidence

## Submit an issue

Open **Issues → New issue → Submit pledge evidence** on GitHub. Give the pledge name or link, a public source, its date if known, and a short explanation of what it shows. Evidence of progress, setbacks, and corrections is welcome even when the rating stays the same.

Official records such as parliamentary replies, gazettes, ministry data and audit reports are good starting points. Reporting can also document what happened. If a source only reports someone's claim, identify who made it.

## Open a pull request

Find the pledge’s Markdown file in [`content/pledges/`](content/pledges) and add a dated bullet with a short summary and a public source. Include a page or section reference for long documents. Keep the permanent ID and filename when editing a title or rating. If you propose an assessment, add a rationale comparing the evidence with the [delivery test](README.md#how-to-update-a-pledge). Link the issue if there is one.

A maintainer reviews the source and records the reason for any rating change.

## Licensing contributions

By submitting a contribution for inclusion in the project, you agree to license your original code and technical documentation under [MIT](LICENSE) and your original tracker content under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Submit material you have the right to share. Link to third-party sources and summarize what they show in your own words.

## Updating the interface

- Edit shared colors, fonts, spacing, corner radii, touch sizes, and focus rings in [`app/tokens.css`](app/tokens.css). Use tokens by purpose. For example, use `var(--text-muted)` for secondary text and `var(--border-control)` for form controls.
- Reuse [the components in `app/ui`](app/ui) for common controls. Use `Button` for actions, `Input` and `NativeSelect` for labeled fields, and `Badge` for pledge statuses. Pass the translated label to the badge and the underlying status separately so its meaning survives translation and is visible without color.
- The [shadcn/ui config](components.json) selects Base UI. Use its registry when adding a component, then use Tailwind’s semantic classes such as `bg-background` and `text-foreground` to inherit the tracker theme. The site uses Tailwind utilities with its existing CSS base styles.
- Keep page-specific layout in [`app/globals.css`](app/globals.css) and user-facing copy in [the locale dictionary](app/i18n/messages.ts). Check keyboard focus and narrow-screen layout when changing a component. Local test commands are in the [README](README.md#preview-the-tracker).
