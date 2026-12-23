<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/LTCLogo_White.png">
  <img src="images/LTCLogo.png" alt="Learn to Code" width="360">
</picture>

**Learning to code by building things I actually want to use.**

Created by [T0MS9](https://t0msraveyard.neocities.org/) · 2026 / 2027

</div>

---

## The idea

*"I want to build a car. You provide the individual components, and I assemble them."*

I make games, art and music, and I want to truly understand the code behind the things I create. So instead of only following tutorials, I'm building real projects, one piece at a time.

## What this is

A programming challenge that doubles as a portfolio: a collection of small websites today, with web apps, desktop apps, games and experiments to come. They all share one identity: monochrome, light and dark themes, and a little floating dust.

## Projects

| Project | What it does | Status |
|---|---|---|
| **XP Manager** | Turns tasks into XP, levels, streaks and self-made rewards | Playable |
| **Sprite Sheet Editor** | Recolors sprite sheets, previews animations, exports PNG and GIF | Usable |
| **Random Idea Generator** | For when the creative tank is empty | Planned |
| **Squish Generator** | To be revealed | Planned |
| **Tasks** | To be revealed | Planned |
| **Story Maker** | To be revealed | Planned |

## What I want out of it

- Understand the architecture, logic and limits of what I ship.
- Learn to debug instead of guessing.
- Write code that is clean enough to show in public.
- Look back in a year and see how far I've come.

## How I use AI

AI is a big part of this project, and I'd rather be upfront about it.

- **What the AI does:** I use an AI assistant (Claude) as a mentor and pair programmer. It has written a large share of the code so far, including first versions of whole pages, and it explains how that code works.
- **What I do:** I decide what gets built and how it should look and feel, assemble the files, test them, report bugs and make changes.
- **The goal:** to depend on it less over time. Working code is not the same as understood code, and understanding is the point.

## Run it

No build step and no install. Download or clone the repository and open `index.html` in your browser.

The Sprite Sheet Editor needs an internet connection for GIF and ZIP export.

## Built with

HTML, CSS and vanilla JavaScript, plus [gif.js](https://github.com/jnordberg/gif.js) and [JSZip](https://stuk.github.io/jszip/) in the Sprite Sheet Editor.

```
├── index.html            # Landing page
├── projects/LTCWebsites/ # The hub and each project page
├── styles/               # Design tokens and stylesheets
├── js/                   # Shared and per-project scripts
├── images/               # Logos and graphics
├── gifs/ · videos/       # Media
└── rawfiles/             # Editable source files
```

## Good to know

- XP Manager saves data in your browser. Use **Download backup** now and then.
- GIF export is limited to 256 colors and has no partial transparency.
- Some recolor filters may not work in Safari.

---

<div align="center">

*One component at a time.*

[Personal website](https://t0msraveyard.neocities.org/) · [Repository](https://github.com/T0MS9/LEARNTOCODE)

</div>
