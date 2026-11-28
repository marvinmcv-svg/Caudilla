# Caudilla · Una parrilla contemporánea

Website + **Caudil·IA** (AI reservations & pickup assistant with voice) for [Caudilla](https://www.instagram.com/caudilla.bo/), the new concept by El Arriero (est. 1989) in the Green Tower, Equipetrol, Santa Cruz de la Sierra.

## Stack
- Static site, **no build step**: `index.html`, `css/styles.css`, `js/data.js`, `js/app.js`, `js/config.js`.
- Vercel serverless function `api/caudilia.js` (Node ≥ 20) for the assistant. Runs on **NVIDIA NIM** (`nvidia/nemotron-3-ultra-550b-a55b`, OpenAI-compatible, `api/_nvidia.js`) when `NVIDIA_API_KEY` is set, otherwise on Anthropic (`@anthropic-ai/sdk`).
- All content lives in **`js/data.js`** (UMD, shared by the site and the assistant's tools). Each fact has a source comment.

## Features
- Promo ticker, fixed header with pill menu (collapses on scroll), mobile burger panel.
- Hero carousel (5 banners, arched photo frames, spinning EST. 1989 sticker, autoplay/swipe/keyboard, pauses on hover/focus/hidden tab, respects reduced motion), WhatsApp QR card.
- “¿Cómo te esperamos?” box → Reserva / Pickup straight into the funnel.
- Signatures rail, the Parrilla (12 cuts + sides), full menu with tabs, Bar & vino, live hours (America/La_Paz), story, Instagram, footer.
- Cart drawer (persisted, shared with the assistant) and the **4-step WhatsApp funnel** (reserva / pickup / evento / consulta) with a live WhatsApp phone preview. Bolivian phone validation, real time slots from the opening hours.

## Caudil·IA assistant
`POST /api/caudilia` streams NDJSON events: `text`, `cart`, `options`, `readback`, `order`, `handoff`, `link`, `state`, `error`.

- The system prompt (`api/_prompt.js`) carries the full Caudilla knowledge base generated from `js/data.js`: contact, hours, story, signatures, how reservations/pickup/events work, what isn't published, and the complete carta with prices, descriptions and flags.
- The model only proposes tool calls; `api/_tools.js` computes every price, total, opening-hour check and the WhatsApp message.
- The server enforces confirmation: an order is placed only after an explicit “sí” to an unchanged read-back; a second “sí” never creates a duplicate.
- Voice mode uses the browser's Web Speech API (push-to-talk, hands-free, barge-in, wake lock).
- With no API key the chat says it's “getting ready” and points to the menu and the funnel; the site works fully without it.

| Variable | Purpose |
|---|---|
| `NVIDIA_API_KEY` | **Primary key for the assistant** (`nvapi-…`). Vercel → Project → Settings → Environment Variables, then redeploy. Locally: `.env.local` (gitignored). Never commit it. |
| `NVIDIA_MODEL` | Optional, default `nvidia/nemotron-3-ultra-550b-a55b` (e.g. `moonshotai/kimi-k3.1-pro`) |
| `NVIDIA_THINKING` | Optional, `on` turns on Nemotron thinking (slower). Default off. |
| `NVIDIA_REASONING_EFFORT` | Optional, non-Nemotron models only, default `low` |
| `ANTHROPIC_API_KEY` | Fallback provider, used only when `NVIDIA_API_KEY` is not set. |
| `CAUDILIA_MODEL` | Optional, default `claude-sonnet-5-5` (text) |
| `CAUDILIA_VOICE_MODEL` | Optional, default `claude-haiku-5-5` (voice) |

**Teaching it new words:** search the function logs for `{"evt":"caudilia_miss"…}`, add the word to `SYNONYMS` in `api/_tools.js`, and add a test.

## Run locally
```bash
npm install
npm test          # golden tests for the tools
npx vercel dev    # site + /api
npm run test:e2e  # Playwright end-to-end: desktop 1440/1280, iPad, iPhone 14, iPhone SE, Pixel 7
npm run test:e2e:live   # same suite against the live Vercel site
```
The e2e suite (`tests/e2e/`) starts its own local server, covers load health (JS errors, broken images, failed requests), no horizontal overflow, tap targets and iOS zoom-safe fields, navigation and the mobile menu, the hero carousel (dots, keys, swipe), menu tabs, the cart (totals, quantities, persistence), the 4-step WhatsApp funnel with validation, the assistant (graceful fallback and a mocked streaming order), the mobile bottom bar, accessibility basics and reduced motion. Report: `npx playwright show-report`.

## Updating content
Edit `js/data.js` (menu, prices, hours, banners). The site and the assistant read the same `catalog()` ids, so they can't disagree on a price.

## Not built in this version
The Supabase backend (orders DB, tracking page, `/admin` backoffice) from the master prompt was not built: the Supabase connector was unreachable from the build environment. Reservations and pickup orders are delivered via WhatsApp. `js/config.js` already has the `supabaseUrl` / key slots for when it's added.

## Needs owner input
- **WhatsApp number**: the site uses +591 622 44716 for WhatsApp (the number shown next to the WhatsApp button on caudilla.com). Please confirm that `wa.link/zw635k` points to that number.
- **Wine list & cocktails** with prices (not published anywhere): add them to `data.js` to get a full wine section.
- **Reservation policy**: max party size, deposit, time limits, dress code.
- **Pickup**: payment methods, prep time; **delivery** (apps / zones / fees), if offered.
- **Allergens** for each dish.
- **Reels/videos**: Instagram blocked downloading media. Send the original reel files (or drop them in `assets/video/`) for video banners.
- More photos of signature dishes (milanesa alla vodka, hamburguesa, mollejas, KFC), which currently use elegant typographic cards.
- Custom domain (caudilla.com currently hosts the WordPress site).
