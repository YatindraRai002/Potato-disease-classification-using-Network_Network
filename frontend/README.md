# TuberGuard AI web app

## Run locally

```bash
npm ci
npm start
```

The app opens at `http://localhost:3000` and sends image uploads to
`http://localhost:8000/predict` by default. To use a different API, copy
`.env.example` to `.env` and set `REACT_APP_API_URL`.

The classifier supports all 15 crop/disease classes in `PlantVillage/`:
potato, tomato, and pepper leaves, including healthy categories.

The Tailwind CLI generates the utility stylesheet automatically before the
development server, tests, and production build. Useful checks:

```bash
npm test -- --watchAll=false
npm run typecheck
npm run build
```

## UI structure

- `src/components/ui/` contains reusable React UI components, including the
  animated `fractal-bloom-tree.tsx` hero.
- `src/lib/utils.ts` provides the shared `cn` class-name helper.
- `src/tailwind.css` is the Tailwind entry point; generated output is ignored.
- `src/index.css` contains global styles.
- `components.json` records the shadcn-style component and utility paths.

This frontend is still Create React App, which the shadcn CLI does not initialize
directly. TypeScript, Tailwind, the conventional `src/components/ui` structure,
and shadcn configuration are set up manually here. To use the CLI's full
initialization flow, migrate the frontend to a supported Vite or Next.js setup,
then run:

```bash
npx shadcn@latest init
```
