# Blackjack Lab

A lightweight, offline blackjack simulator for practicing basic strategy, Hi-Lo counting, and bankroll management with virtual money.

## Getting started

### Run the published Docker image

With Docker running (or Colima on macOS), pull and run the latest image from GitHub Container Registry (GHCR). If the package is private, see [registry authentication](#deploy-on-a-server) first.

```sh
docker pull ghcr.io/therealsharath/blackjack-study:latest
docker run -d --name blackjack-study --restart unless-stopped \
  -p 8080:8080 ghcr.io/therealsharath/blackjack-study:latest
```

Open http://localhost:8080/ on your computer, or `http://<server-ip>:8080/` when running on a remote server.

Check the container's status with `docker ps` and view its logs with `docker logs blackjack-study`. See [Self-hosting](#self-hosting) for HTTPS, updates, and rollback instructions.

### Run from source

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

### Docker

On macOS, you can use Colima with the Docker CLI. Install and start it with `brew install colima docker docker-buildx` and `colima start`. Follow Homebrew's Buildx setup instructions if needed.

Build and run the image locally with Docker:

```sh
docker build --pull -t blackjack-study .
docker run --rm -p 8080:8080 blackjack-study
```

Open http://localhost:8080/.

### Deploy on a server

GitHub Actions builds and smoke-tests the image for pull requests targeting `main` and pushes to `main`. Successful main-branch builds publish Linux images for both AMD64 and ARM64 to GitHub Container Registry (GHCR), tagged `latest`, `main`, and `sha-<full-commit-sha>`.

If the GHCR package is private, authenticate on the server first using `docker login ghcr.io` with your GitHub username and a personal access token (classic) with `read:packages` access. Public GHCR images can be pulled anonymously.

After the first successful main-branch workflow, follow the [pull and run instructions](#run-the-published-docker-image) on your Docker-equipped server. The container runs Nginx as an unprivileged user and includes a health check. No database or persistent volume is needed because progress is saved in the user's browser.

To serve the app behind an HTTPS reverse proxy on the same server, use `-p 127.0.0.1:8080:8080` in the run command and configure the proxy to forward requests to `http://127.0.0.1:8080`.

To update the running container after a new main-branch build, pull the new image, then recreate the container:

```sh
docker pull ghcr.io/therealsharath/blackjack-study:latest
docker stop blackjack-study
docker rm blackjack-study
docker run -d --name blackjack-study --restart unless-stopped \
  -p 8080:8080 ghcr.io/therealsharath/blackjack-study:latest
```

Use the same port mapping as your original deployment. To deploy a particular commit or roll back, substitute its `sha-<full-commit-sha>` tag for `latest`.

## Planned roadmap

- [ ] Cross-device progress synchronization using a backend and database.
- [ ] User accounts and authentication.
- [ ] Optional private access through reverse proxy authentication.
- [ ] Automated deployments from Git.
- [ ] Offline access after the first hosted visit using a service worker.

## License

See [LICENSE](LICENSE).

This simulator is a practice tool using virtual money. Strategy and edge estimates do not guarantee real-money results.
