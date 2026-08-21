# SmallTalk

**Live demo: https://ferodriguezcdai.github.io/smalltalk/**

A mobile web prototype for practising Australian English small talk. A session
shows one conversation topic, gives you 45 seconds to speak, then returns
supportive feedback on grammar, vocabulary and natural Australian phrasing.

This is a **design prototype**. The microphone is not read and no audio leaves
the page: recording, transcription and feedback are all simulated so the flow
and visual design can be judged without any API keys.

## Running it

```bash
npm install
npm run dev
```

Then open http://localhost:5173. Use a narrow window or device emulation for the
intended mobile layout; above 480px wide the app is shown inside a phone frame.

### Speeding up the timers

The prep and recording countdowns are deliberately long. Append `?speed=3` to
run them at three times normal speed, which is useful when demoing or recording
the flow.

## Recording a walkthrough

```bash
npx playwright install chromium   # once
npm run record
```

This builds the app, drives the whole flow in a phone-sized browser, and writes:

- `media/smalltalk-flow.mp4` — the full walkthrough
- `media/screens/*.png` — one screenshot per state, plus `mobile-*.png` captured
  below the 480px breakpoint to check the full-bleed layout

## Deploying

The app is published to GitHub Pages from the `gh-pages` branch:

```bash
npm run deploy
```

That builds with the `/smalltalk/` base path and force-pushes `dist/` to
`gh-pages`. Only that branch is served; `main` holds the source.

## The flow

1. **Home** — a single "Start practice" action.
2. **Prompt** — one question with a 20 second prep timer. "New topic" rotates to
   another question.
3. **Recording** — a 45 second countdown. The timer turns clay-orange in the
   final 10 seconds. You can stop early, but there is no pause.
4. **Processing** — a short pause while the response is "analysed".
5. **Feedback** — strengths first, then up to three corrections showing what you
   said against a more natural version, then three useful phrases and one
   improved example answer. From here, "Try again" replays the same prompt
   without the prep step, and "New topic" moves on.

## Structure

| Path | Purpose |
| --- | --- |
| `src/App.jsx` | Screen state machine and all five screens |
| `src/data.js` | Topics and their fixture feedback |
| `src/styles.css` | Design tokens and layout |
| `scripts/record-flow.mjs` | Playwright walkthrough and video capture |

## Not built yet

Accounts, progress tracking, saved vocabulary, audio playback, a pause control,
category selection, and any real speech-to-text or LLM calls. The intended next
step is a small backend that transcribes the audio and asks a model for feedback
in the same shape as the fixtures in `src/data.js`.
