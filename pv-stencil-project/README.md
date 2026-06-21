# Positive Vibrations — Stencil Maker (Pro)

This folder is a ready-to-deploy Vercel project. It's the same stencil app
as before, plus an "AI Line Art · Pro" button that calls a real trained
line-art model via Replicate, through a small backend function that keeps
your API key private.

## Before you deploy

**Rotate the Replicate token you pasted in chat.** It was exposed in this
conversation, so treat it as compromised — go to your Replicate dashboard
and generate a fresh one. Use only the new one going forward.

## What's in this folder

```
pv-stencil-project/
├── public/
│   └── index.html          ← the app itself (open this locally to test
│                              everything except the Pro Line Art button)
├── api/
│   └── generate-stencil.js ← the backend proxy. Holds no secrets in code —
│                              reads them from environment variables at runtime
└── package.json
```

## Deploy steps (Vercel)

1. **Create a Vercel account** at vercel.com if you don't have one (free tier
   is fine for this).
2. **Install the CLI** (optional but easiest):
   ```
   npm install -g vercel
   ```
3. From inside this folder, run:
   ```
   vercel
   ```
   Follow the prompts (link or create a project, accept the defaults).
4. **Set your environment variables** — either via the CLI:
   ```
   vercel env add REPLICATE_API_TOKEN
   vercel env add REPLICATE_MODEL_VERSION
   ```
   or in the Vercel dashboard: Project → Settings → Environment Variables.

   - `REPLICATE_API_TOKEN` — your **new, rotated** Replicate token.
   - `REPLICATE_MODEL_VERSION` — the version hash of whichever line-art
     model you pick on Replicate. A reasonable starting point is searching
     Replicate for "informative-drawings" or "line art" / "sketch" photo
     models — open the model's page, click the "API" tab, and copy the
     version hash shown there. **Confirm this yourself before deploying** —
     I don't have live internet access in the environment I built this in,
     so I can't verify the exact current model slug or version hash for you.

5. **Redeploy** after adding env vars:
   ```
   vercel --prod
   ```
6. Open the deployed URL — the AI Line Art (Pro) button should now work.

## Alternative: drag-and-drop deploy

If you'd rather not use the CLI, you can also:
1. Push this folder to a GitHub repo.
2. Go to vercel.com → "Add New Project" → import that repo.
3. Add the same two environment variables in the project settings before
   the first deploy (or redeploy after adding them).

## Notes

- The core stencil tool (Canny edge detection, sliders, touch-up, download)
  works fully offline with no backend — only the new "AI Line Art · Pro"
  button needs this deployed proxy.
- Costs are usage-based on Replicate's side (a few cents per image,
  typically). There's no charge from Vercel at this scale on the free tier.
- If you swap to a different Replicate model later, you only need to update
  the `REPLICATE_MODEL_VERSION` env var — no code changes required, as long
  as the model also takes a single `image` input and returns a single
  output image. Models with a different input/output shape will need a
  small tweak to `api/generate-stencil.js`.
