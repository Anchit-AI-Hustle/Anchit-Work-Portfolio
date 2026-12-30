# Publishing the games on ad-revenue portals

The games earn on web portals from the ads those portals show around play.
`npm run build:portals` makes one zip per game per portal; `npm run test:portals`
proves each one runs on its own. Accounts, agreements and payouts are the
owner's: every portal needs its own developer sign-up, tax and payment details,
and a person to accept its terms. Nothing here uploads anything.

## What a package is

`dist-portals/<portal>/<slug>.zip`, with `index.html` at the root. Inside:

- The game, the shared shell (`games/shared`) and three.js, minified, every path
  relative, so it runs from whatever folder the portal serves it from.
- The portal's ad SDK, loaded before the game. The shell (`createPortalHooks` in
  `games/shared/arcade.js`) asks for an ad only at a natural break: before a
  round on Poki and GameDistribution, before each restart on all three (on
  CrazyGames not before the very first round, because CrazyGames plays its own
  ad while the game loads). The sound is off and input ignored until the ad
  ends; a portal that stops answering cannot hold the game more than 45 seconds.
- Nothing that points back at the site: no links to other games, no share
  links, no online boards (`ARCADE_NET_BASE = "off"`), no web fonts, no canonical
  or social tags, and no "inspired by" credit (that stays on the site's games
  page; portals reject listings that name other companies' games).

Every game is about 1.5 MB and 25 files, far inside the limits CrazyGames
publishes (initial download 50 MB, total 250 MB, 1500 files).
`dist-portals/REPORT.md` lists each build.

## The portals

| Portal | Builds | Pays | Notes |
|---|---|---|---|
| CrazyGames | `dist-portals/crazygames` | Share of ad revenue after the game reaches Full Launch | Non-exclusive. Upload in the developer portal; it runs QA. Only its own SDK ads are allowed. |
| Poki | `dist-portals/poki` | Revenue share, agreed per game | Curated: you pitch, they pick. The default deal makes a game exclusive to Poki on the open web for years, so offer one game, not the catalogue. |
| GameDistribution | `dist-portals/gamedistribution` | Share of ads across the sites it supplies | Needs each game's id from its dashboard (see below). |
| Anywhere else | `dist-portals/plain` | Depends on the site | No ad SDK. For sites that take an HTML5 zip and run their own ads or revenue share (for example Y8, itch.io, Newgrounds), or that pay by donation. |

> **Note on Miniclip:** Miniclip retired its open indie HTML5/Flash web portal and now operates primarily as a mobile and curated publisher (`miniclip.com/publishing`). For indie HTML5 web games earning ad-engagement revenue today, **CrazyGames**, **GameDistribution** (which syndicates across 1,000+ publisher sites), and **Poki** are the active equivalents.

### GameDistribution game id

Create the game in the GameDistribution dashboard, copy its game id, then either
rebuild with it:

    node scripts/build-portals.mjs --portal=gamedistribution --gd-ids=kart-mela:<id>,nitro-goal:<id>

or open `dist-portals/gamedistribution/<slug>/portal-config.js`, paste the id
and zip the folder again (`cd dist-portals/gamedistribution/<slug> && zip -r ../<slug>.zip .`).

## Suggested order

1. CrazyGames, non-exclusive, with the games whose rounds are short and give
   natural breaks: Kart Mela, Nitro Goal, Super Over, Laddoo Dash, Diya Breaker.
2. GameDistribution with the same set, once their ids exist.
3. Poki for one flagship only (Sultan Bay or Last Ridge) if an exclusive is acceptable.

Listings: run `npm run portals:kit` to generate `dist-portals/PORTAL_SUBMISSION_KIT.md`
with clean titles, descriptions, poster paths (`games/<slug>/poster.png`), and upload URLs.
Do not name the games that inspired them.

## Automated packaging

The GitHub Actions workflow `.github/workflows/game-portals-release.yml` builds all
portal ZIPs and `PORTAL_SUBMISSION_KIT.md` automatically on game updates (or via manual
`workflow_dispatch` with optional `gd_ids`) and publishes them as 90-day downloadable
artifacts (`portals-crazygames`, `portals-gamedistribution`, `portals-poki`, `portals-plain`).

## Checks

    npm run build:portals
    npm run portals:kit
    npm run test:portals                  # every game on every portal
    PORTALS=poki GAMES=kart-mela npm run test:portals
    MUT=nobreak npm run test:portals      # must fail: proves the ad checks bite

The check serves each package from a deep folder on a host that is not the
site, replaces each portal SDK with a fake that records calls, and fails on any
failed request, console error, request to another host, link on the page, a
round that starts during an ad, or sound left on during an ad.

