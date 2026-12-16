# Free Static Deployment Guide (₹0 Budget)

PartBridge AI builds into a pure static `dist/` bundle with zero backend dependencies.

## Build Production Bundle
```bash
cd partbridge-ai
npm install
npm run build
```

## Free Hosting Options
1. **Vercel (Recommended Free Tier):**
   - Import the repository or run `npx vercel` inside `partbridge-ai/`.
   - Framework Preset: `Vite`
   - Build Command: `npm run build`
   - Output Directory: `dist`
2. **Netlify Drop / Git:**
   - Drag and drop the generated `partbridge-ai/dist` folder onto Netlify Drop, or connect Git with build command `npm run build` and publish directory `dist`.
3. **GitHub Pages:**
   - Set `base` in `vite.config.ts` if deploying to a repo subpath (`/<repo-name>/`), build `dist/`, and publish to `gh-pages`.
4. **Cloudflare Pages:**
   - Build command `npm run build`, output directory `dist`.
