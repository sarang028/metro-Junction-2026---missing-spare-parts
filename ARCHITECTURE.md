# PartBridge AI — Architecture Documentation

## 1. Zero-Cost Static Client Architecture
PartBridge AI is engineered as a 100% client-side React + TypeScript + Vite single-page application requiring zero servers, zero databases, and zero API keys:
- **State & Cross-Role Sync:** Managed via `PartBridgeContext` (`src/context/PartBridgeContext.tsx`) and persisted in browser `localStorage` (`partbridge_ai_demo_state_v1`). Switching roles immediately reflects updates across Factory, Supplier, and Network Admin dashboards.
- **Dataset (`src/data/nagpurDataset.ts`):** Pre-seeded with 16 fictional factories, 26 fictional suppliers, 108 industrial spare parts across 12 categories, 20 emergency requests, and 15 completed orders across 5 Nagpur industrial areas.

## 2. Core Engines
- **Search & Explainable Ranking (`src/engines/searchAndRankingEngine.ts`):**
  1. Normalizes industrial synonyms and common misspellings (`baring` → `bearing`, `25 mm` → `25mm 25 x 52`, `plummer block` → `pillow block`).
  2. Executes fuzzy matching via `Fuse.js` combined with multi-token literal boosts.
  3. Computes Haversine road-adjusted distance and estimated courier ETA (`src/utils/geoAndFormat.ts`).
  4. Scores candidates by stock confirmation freshness, compatibility classification, ETA (weighted higher for `Critical` urgency), distance, simulated reliability, and price, producing a human-readable `matchExplanation`.
- **Rule-Based Compatibility Engine (`src/engines/compatibilityEngine.ts`):**
  - Deterministically checks category, series prefix (e.g., `6205` vs `6206`), OEM brand, bore diameter (`boreMm`), dimensions, voltage compatibility (including range checks like `24V DC` within `10–30V DC`), current rating (`>=` required), seal type, material, and pressure rating.
  - Never invents AI confidence percentages and blocks `Incompatible` parts from unsafe recommendations.
- **OCR & Spreadsheet Digitization (`src/engines/ocrAndImportEngine.ts`):**
  - Uses `tesseract.js` with canvas rasterization and a 12-second timeout fallback so offline demos remain responsive.
  - Uses `papaparse` for CSV and `read-excel-file` for Excel `.xlsx` parsing into a validated, editable staging table (`StagedInventoryRow[]`), with 0 npm audit vulnerabilities.
- **Procedural 3D & Digital Twin Layer (`src/components/three/`):**
  - Built with `three`, `@react-three/fiber`, `@react-three/drei`, and `gsap` (`ScrollTrigger`), lazy-loaded with route/vendor code splitting and paused offscreen/when tabs are hidden.
  - Includes WebGL context error boundaries, adaptive DPR, Low-Performance mode, and SVG/CSS fallbacks (`SceneErrorAndFallback.tsx`).

## 3. Map & Fallback Resilience
- `src/pages/NetworkMapPage.tsx` supports both **Leaflet + OpenStreetMap** tiles and a **local SVG Nagpur Corridor Schematic Map**. If external map tiles fail (`tileerror`), it automatically falls back to the local schematic map without breaking the UI.
