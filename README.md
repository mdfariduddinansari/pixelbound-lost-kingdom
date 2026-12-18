# PIXELBOUND: The Lost Kingdom

A complete retro pixel-art 2D platformer built with HTML Canvas and vanilla JavaScript.

## Play locally

### Option A — no install
Open `index.html` in a modern browser. (For best results, use a local server.)

### Option B — Vite
```bash
npm install
npm run dev
```
Open the local URL printed by Vite.

## Build
```bash
npm install
npm run build
```
The production site is generated in `dist/`.

## Deploy to Vercel

1. Create a new GitHub repository (for example `pixelbound-lost-kingdom`).
2. Upload/push the contents of this folder to the repository root.
3. In Vercel, choose **Add New → Project**, import the GitHub repository.
4. Vercel detects Vite automatically. Keep:
   - Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`
5. Select **Deploy**.

The included `vercel.json` adds basic security headers. No environment variables or backend are required.

## Controls

- Move: `←` / `→` or `A` / `D`
- Jump: `Space`, `↑`, or `W`
- Pause/resume: `Esc` or the pause button
- Mobile: on-screen left, right, and jump controls

## Gameplay

Collect all three star shards and reach the glowing gate. Pick up coins for points, stomp slimes from above, and avoid falling. Your best score is saved in the browser's local storage.

## Project structure

```text
pixelbound-lost-kingdom/
├── index.html
├── style.css
├── game.js
├── favicon.svg
├── package.json
├── vercel.json
└── README.md
```

## Notes

- The game is client-side only; no API keys, server, or database required.
- Google Fonts are used for the optional retro typography. The game remains playable if fonts are unavailable.
- Best score is stored locally per browser/device.
