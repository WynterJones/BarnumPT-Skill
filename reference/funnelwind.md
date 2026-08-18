# FunnelWind quick reference

Enough to build a good page without loading the full spec. When you need depth —
every attribute on every element, form handling, popups, countdowns, checkout —
fetch the canonical prompt:

`https://raw.githubusercontent.com/WynterJones/FunnelWind-Prompt/refs/heads/main/funnelwind-ai-prompt.md`

## Structure

```
cf-page
└── cf-section          full-width band, owns the background
    └── cf-row          controls content width (width="1170px")
        └── cf-col      12-column grid (span="6" is half)
            └── elements, or cf-flex for anything side by side
```

Rules that are not negotiable:

- `cf-col` lives **only** inside `cf-row`. Never inside `cf-flex`, never inside another `cf-col`.
- Elements never sit directly in `cf-page`, `cf-section` or `cf-row`.
- Inside a `cf-flex`, nest another `cf-flex` — not a `cf-col`.

## Elements

**Containers:** `cf-page` `cf-section` `cf-row` `cf-col` `cf-flex` `cf-popup`
**Text:** `cf-headline` `cf-subheadline` `cf-paragraph`
**Interactive:** `cf-button` `cf-input` `cf-textarea` `cf-select` `cf-checkbox`
**Media:** `cf-image` `cf-icon` `cf-video` `cf-video-popup` `cf-divider`
**Lists:** `cf-bullet-list` (plain `<li>` children)
**Special:** `cf-progress-bar` `cf-countdown` `cf-checkout-placeholder` `cf-confirmation-placeholder`

## Common attributes

| Spacing | |
|---|---|
| `pt` `pb` | padding top / bottom, units required |
| `px` | padding left + right |
| `py` | padding top + bottom — `cf-flex`, `cf-button` only |
| `p` | padding all sides — `cf-flex` only |
| `mt` | margin top — **the only margin**, defaults to 15px on most elements |
| `mx` | horizontal margin — `cf-col` only |
| `gap` | gap between children — `cf-row`, `cf-flex` only |

| Visual | |
|---|---|
| `bg` | background colour |
| `bg-image` + `overlay` | background image — always pair them, for readable text |
| `gradient` | full CSS gradient syntax |
| `color` | text or icon colour |
| `shadow` | `sm` `md` `lg` `xl` `2xl` |
| `rounded` | `sm` `md` `lg` `xl` `2xl` `3xl` `full`, or a value like `16px` |
| `border` + `border-color` + `border-style` | |

`cf-flex` adds `direction` (`row` `col` `row-reverse` `col-reverse`), `justify`
(`start` `center` `end` `between` `around` `evenly`), `items` (`start` `center` `end`
`stretch` `baseline`), `wrap="true"`, `width`, `height`.

`cf-flex` defaults: `direction="row"`, `justify="start"`, `items="start"`, `gap` 24px.

## Layout patterns

Every one of these has been imported into a real ClickFunnels page and checked
against the preview. Text elements cannot take a background or border, so each of
them is a `cf-flex` wrapper.

**Card row** — the workhorse. Cards shrink to fit and stack on mobile by themselves:

```html
<cf-flex direction="row" justify="center" items="stretch" gap="1em">
  <cf-flex direction="col" bg="#eef2ff" rounded="16px" p="20px" gap="0.5em">
    <cf-headline font-size="20px">Card A</cf-headline>
    <cf-paragraph font-size="14px">Body copy.</cf-paragraph>
  </cf-flex>
  <!-- more cards -->
</cf-flex>
```

**Icon beside text** — give the inner column `width="100%"` so it fills the space:

```html
<cf-flex gap="1em" items="center">
  <cf-icon icon="fas fa-user" size="40px" pt="0" pb="0" mt="0"></cf-icon>
  <cf-flex direction="col" width="100%" gap="0">
    <cf-paragraph font-size="16px" align="left" mt="0">John Smith</cf-paragraph>
    <cf-paragraph font-size="14px" align="left" mt="4px">New York, NY</cf-paragraph>
  </cf-flex>
</cf-flex>
```

**Split bar** — something on each end:

```html
<cf-flex direction="row" justify="between" items="center" width="100%" bg="#111827" p="16px" rounded="12px">
  <cf-paragraph font-size="16px" color="#ffffff" mt="0">Left side</cf-paragraph>
  <cf-button size="sm">Take action</cf-button>
</cf-flex>
```

**Callout / pull quote / panel** — a flex column with a background:

```html
<cf-flex direction="col" width="100%" bg="#ecfdf5" border="2px" border-color="#a7f3d0" rounded="12px" p="24px" gap="0.5em">
  <cf-subheadline font-size="20px" align="left" mt="0">Key takeaways</cf-subheadline>
  <cf-bullet-list align="left" mt="8px">
    <li>First point</li>
  </cf-bullet-list>
</cf-flex>
```

**Badge row** — set `wrap="true"` so it wraps rather than overflowing:

```html
<cf-flex direction="row" justify="center" wrap="true" gap="0.5em">
  <cf-flex bg="#e0e7ff" rounded="999px" px="16px" py="8px">
    <cf-paragraph font-size="14px" mt="0">Badge</cf-paragraph>
  </cf-flex>
</cf-flex>
```

## Syntax that catches people out

- **`cf-button` takes its label as inner content**, not an attribute:
  `<cf-button bg="#6366f1" color="#ffffff">Start building</cf-button>`.
  Writing `text="Start building"` silently renders a button that says "Button".
- **Icons are the FontAwesome 5 names** — `fas fa-bolt`, `far fa-star`, `fab fa-youtube`.
  FA6-only names such as `fa-wand-magic-sparkles` render as nothing at all.
- **Units are required** on every spacing value: `pt="80px"`, not `pt="80"`.

## Constraints worth remembering

- **No `margin-bottom`.** Space things with `mt` on the element below.
- **`cf-headline` has no default font size.** Always set one.
- **A `cf-flex` is always horizontally centred** in its parent; only `margin-top` is available.
- **Text elements take no background, border, corners or shadow** — wrap them.
- **A row of two or more flex children stacks under 770px automatically.** Never build a separate mobile version.
- **Styleguide references are dropped on import.** `paint`, and `corner`/`shadow`/`border` pointing at `style1`/`style2`/`style3`, arrive with no styling. Use explicit values.
- **`cf-image` needs a real URL.** There is no placeholder service in ClickFunnels; use an image the user gave you or one already in their account.

## Blog posts and lessons

The body is embedded in a blog or course template, so:

- No title and no footer — the wrapper supplies them
- `align="left"` on every text element; the editor otherwise centres them
- Keep rows at `width="800px"` for a readable measure
- Section backgrounds stop at the content column instead of bleeding edge to edge,
  so colour blocks with `cf-flex` rather than styled sections
- Multiple sections do work, and so does every pattern above

The bridge detects a blog or lesson editor and reshapes the tree automatically.
