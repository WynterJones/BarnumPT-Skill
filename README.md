<p align="center">
  <img src="assets/barnumpt-claude-code-skill.png" alt="BarnumPT — Claude Code Skill" width="720">
</p>

<p align="center">
  <b>Describe the page. Watch it appear in ClickFunnels.</b><br>
  A skill that lets Claude build real pages in your ClickFunnels account, in your own browser.
</p>

<p align="center">
  <a href="https://barnumpt.com">BarnumPT.com</a> ·
  <a href="https://chromewebstore.google.com/detail/barnumpt/ehdgefjodihkpljimhcikjflmikgggap?authuser=2&hl=en-GB">Chrome extension</a>
</p>

---

## What this is

You tell Claude what you want — *"a two step opt-in funnel for a dentist"* — and it builds
the pages, puts them into your ClickFunnels account, and shows you the result. You look at
it, say what to change, and it changes. No template picking, no dragging boxes around, no
starting from a blank canvas at 11pm.

Everything happens in the Chrome you are already signed into. Your login never leaves your
machine and nobody else touches your account.

## Install

Two steps, about a minute.

**1. Put the skill where Claude can find it**

```bash
git clone https://github.com/WynterJones/BarnumPT-Skill.git ~/.claude/skills/barnumpt
```

**2. Tell Claude to use it**

Open Claude Code and say:

> Use the barnumpt skill to build me a lead capture page

That's it. Claude reads the skill, opens your ClickFunnels workspace in Chrome, and gets to
work. The first time, it will ask which workspace to use.

## What it can build

**Funnels from scratch** — creates the funnel, adds each step, builds every page, and gives
you the links to look at.

**Pages inside funnels you already have** — opt-in pages, sales pages, thank you pages,
webinar registration, upsells, order forms.

**Blog posts** — creates the post and lays out the body properly: pull quotes, callout
boxes, stat rows, author cards, closing panels. Not a wall of grey text.

**Edits to anything it built** — *"make the headline shorter and the button green"* takes a
few seconds and reloads in front of you.

Pages come out responsive. Rows of cards stack by themselves on phones, and nothing runs off
the side of the screen.

## What you need

- **Google Chrome**, signed into your ClickFunnels account
- **A ClickFunnels 2.0 account** — any plan with funnels
- **Claude Code** with browser access turned on

Nothing to configure. No API keys, no copying and pasting anything into a settings screen.

## Get more out of it

The **[BarnumPT Chrome extension](https://chromewebstore.google.com/detail/barnumpt/ehdgefjodihkpljimhcikjflmikgggap?authuser=2&hl=en-GB)**
is worth installing alongside this. It is how you gather the raw material Claude then builds
from — screenshot any page you like the look of, save swipes from funnels in the wild, grab
colours and fonts off a competitor's site, and keep it all in one place.

Funnel hack first with the extension, then hand Claude what you found and let it build your
version. That combination is the whole point.

Everything else BarnumPT does lives at **[BarnumPT.com](https://barnumpt.com)**.

## Good to know

- **Pushing a page replaces what was on it.** Claude will say so before it overwrites a page
  that already has content.
- **Style guide settings** — theme colours and preset corners, shadows and borders — do not
  carry across yet. Claude uses explicit colours instead, which look the same on the page.
- **Course lessons** can be designed by opening the lesson editor first; the skill cannot
  create lessons for you yet.

---

<p align="center">
  Built by <a href="https://barnumpt.com">BarnumPT</a> · MIT licensed
</p>
