# SchlauSchrank

Your wardrobe, read by an AI stylist. Photograph what you own — or say it out
loud, or just type it — and get outfits built from your actual clothes, judged
against today's forecast and what people are currently wearing.

An installable web app. One HTML file, no build step, no account, no server.
Everything lives in IndexedDB on your phone.

## What it does

**Fill the wardrobe four ways.** Photograph a garment (or several at once, or a
whole outfit in one shot) and Claude reads colour, material, cut, warmth and
formality off the picture. Or hold the microphone and describe it. Or type a
line per garment. Or fill the form in yourself with no AI at all.

**Get dressed.** Pick an occasion, add a note about the day, and the stylist
composes outfits *only* from garments you own — layered for the real
temperature, matched to the occasion's formality, and different from each
other. Each one comes with why it works, how it sits against current trends,
and the one thing missing from your wardrobe that would lift it.

**Weather is not decoration.** Current temperature, what it feels like, today's
range, rain probability and wind all go into the styling prompt. A 5°C morning
gets a different answer than a 15°C one.

**Trends, honestly.** With trends on, the stylist first runs a web search for
what is actually being worn this season and gets a 150-word brief — steered
toward your region. It is a light hand on the tiller: a trend never overrides
dressing correctly for the weather. Cached for a day, so it costs one extra
call per day at most.

**A wardrobe that circulates.** Every garment tracks how often and how recently
it was worn; the stylist favours pieces you have been neglecting. Mark an
outfit as worn and every piece in it counts.

## Getting started

1. Open the app and **Add to Home Screen** on iOS (Share → Add to Home Screen).
2. Settings → paste an **Anthropic API key** from
   [console.anthropic.com](https://console.anthropic.com/settings/keys).
3. Settings → set your **location** (or tap *Use my location* on the Today tab).
4. Optionally write two sentences about your taste under *Your style* — it does
   more for the results than any other setting.
5. Add some clothes, then tap **Style me**.

The manual entry path and the whole wardrobe work with no key at all. The key
is only needed for reading photos, parsing descriptions, and composing outfits.

## Privacy

Garments, photos, outfits, settings and the API key are stored in IndexedDB on
the device and are never uploaded anywhere. Three things leave the phone:

- **Open-Meteo** gets a latitude and longitude to return a forecast. No account,
  no key, no identifier.
- **api.anthropic.com** gets your key, the garment photo or description you are
  adding, and — when you ask for an outfit — a compact text list of your
  wardrobe plus the forecast. Only when you explicitly trigger it.
- **The web search tool**, if trends are on, runs server-side at Anthropic. Your
  wardrobe is not part of that query.

Settings → *Export a backup* writes one JSON file with everything including
photos. The API key is deliberately left out of it.

## Models

| Model | Notes |
|---|---|
| **Claude Opus 5** (default) | Reads photos most accurately and composes the best outfits. |
| **Claude Sonnet 5** | Noticeably cheaper, still strong. |
| **Claude Haiku 4.5** | Cheapest and roughest — fine for bulk-cataloguing a wardrobe. |

Requests are sent straight from the page with your own key, which needs the
`anthropic-dangerous-direct-browser-access` header — the supported way to call
the API without a server. Garment records and outfits both come back through
structured outputs, so the app never has to guess at a malformed reply.

## Files

```
index.html              the entire app — markup, styles, logic
manifest.webmanifest    PWA manifest
sw.js                   offline shell (app only; your data is never cached)
icons/                  generated, do not hand-edit
tools/gen-icons.mjs     draws the logo as geometry and writes every icon size
```

Regenerate the icons after touching the logo geometry:

```bash
node tools/gen-icons.mjs
```

## The mark

The logo is the letter **S** built from two 270° arcs on a shared vertical axis,
stretched 1.3× horizontally so the stroke picks up the stress a drawn S should
have. It is described numerically in `tools/gen-icons.mjs` and rendered from
those same numbers as both PNG and SVG — no font, no bitmap source, so every
size is exact.

## Local development

```bash
npx serve -l 5179 .
```

Then open `http://localhost:5179`. There is no build step; edit `index.html`
and reload. Bump `CACHE` in `sw.js` when you ship a change, or the service
worker will keep serving the old shell.

## Licence

MIT.
