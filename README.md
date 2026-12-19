# Blackjack Lab

A lightweight, offline blackjack simulator for practicing basic strategy, Hi-Lo counting, and bankroll management with virtual money.

## Getting started

Open [index.html](index.html) in a modern browser. Keep the HTML file, `styles.css`, and the `js/` directory together.

No installation, package manager, framework, build process, or internet connection is required. External reference links require internet access.

You can also serve the project locally if you have Python installed:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000/.

## Features

- Configurable table rules, deck count, minimum bet, penetration, burn cards, and dealing pace.
- Basic strategy feedback and an archive of missed decisions.
- Optional Hi-Lo counting, true count, practice bet sizing, and approximate player edge.
- Virtual bankroll, session statistics, round history, and timing.
- Automatic local progress saving and JSON backup import/export.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| D or Enter | Deal the next round |
| H | Hit |
| S | Stand |
| D | Double |
| P | Split |
| R | Surrender during play, toggle review between rounds |
| Y / N | Accept / decline insurance or even money |

Shortcuts are subject to the current round phase, legal actions, and keyboard focus.

## Project structure

| File | Responsibility |
| --- | --- |
| `index.html` | Page markup and script loading order |
| `styles.css` | Layout, theme, responsive styling, and animation styles |
| `js/state.js` | Shared configuration and session state |
| `js/utils.js` | DOM, formatting, and general utilities |
| `js/cards.js` | Card values, hand totals, and Hi-Lo card weights |
| `js/rules.js` | Table rule validation and descriptions |
| `js/edge.js` | Approximate house and player edge calculations |
| `js/shoe.js` | Shoe creation, shuffling, drawing, and practice bets |
| `js/storage.js` | Session creation, validation, migration, and persistence |
| `js/timing.js` | Round timing and count review timing |
| `js/strategy.js` | Legal actions and basic strategy advice |
| `js/game.js` | Dealing, insurance, player actions, and settlement |
| `js/ui.js` | Shared table display helpers |
| `js/animations.js` | Deal and shuffle animations |
| `js/table.js` | Main table and control rendering |
| `js/review.js` | Round review and strategy feedback |
| `js/history.js` | Round history and missed-decision archive |
| `js/settings.js` | Settings and performance display |
| `js/main.js` | Event handlers, keyboard shortcuts, backup controls, and startup |

The JavaScript files are classic browser scripts loaded in dependency order at the end of the HTML. They share application state and require no bundler. This also supports opening the HTML directly from the filesystem. Keep initialization in `main.js`, which loads last.

## Saved progress

Progress is stored in the browser using localStorage. Use the Export and Import controls to back up progress or transfer it between browsers. Browser storage may be scoped differently when renaming a local HTML file, opening it from a different location, or switching to a hosted URL. Export a backup before switching if you want to transfer your saved progress.

Use **Reset all statistics** in Session settings to clear all saved simulator progress, including the missed-hand archive, and restore default settings.

## Self-hosting

Serve `index.html`, `styles.css`, and the `js/` directory from a static web server such as Nginx, Apache, or Caddy. The simulator opens at the root URL by default. For public deployments, configure HTTPS.

## Planned roadmap

- [ ] Cross-device progress synchronization using a backend and database.
- [ ] User accounts and authentication.
- [ ] Optional private access through reverse proxy authentication.
- [ ] Automated deployments from Git.
- [ ] Offline access after the first hosted visit using a service worker.

## License

See [LICENSE](LICENSE).

This simulator is a practice tool using virtual money. Strategy and edge estimates do not guarantee real-money results.
