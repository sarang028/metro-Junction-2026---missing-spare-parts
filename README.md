# PartBridge AI

**Tagline:** *Find the Part. Restart the Line.*  
**Competition:** Junction 2027 (Submission Deadline: December 19, 2026)  
**Environment:** Prototype / Demo Environment (`₹0` operating budget, zero external backend or API keys)

## Problem Statement
When a single industrial component (bearing, proximity sensor, V-belt, contactor, or hydraulic valve) fails, an entire factory line can halt at ₹15,000–₹42,000+ per hour in lost output. Often, the required spare part is already sitting in a nearby dealer's warehouse, repair shop, or neighboring factory's maintenance store within the same industrial cluster—but fragmented paper registers and spreadsheets prevent rapid discovery.

## Key Implemented Capabilities
- **Instant Role Switching (No Auth):** Switch seamlessly between **Factory / Buyer**, **Spare Part Supplier**, and **Network Administrator** with shared `localStorage` state synchronization.
- **Smart Spare Part Discovery (`Fuse.js` + Rule Ranking):** Handles fuzzy queries, typos (`baring`, `proxymity`), natural language (`25 mm ball bearing`, `Hydraulic valve 24V`), distance/ETA/price/condition/freshness filters, and explainable recommendations.
- **Visual / OCR Part Identification (`Tesseract.js` + Guided Workflow):** Runs browser-based OCR on uploaded photos or built-in demo labels, clearly separates OCR-extracted text from manual specs, and guides specification entry when labels are damaged.
- **Rule-Based Compatibility Intelligence Engine:** Classifies candidates as `Exact specification match`, `Potential alternative — verification required` (requiring maintenance engineer sign-off), `Insufficient information`, or `Incompatible` (blocked from unsafe recommendation).
- **End-to-End Emergency Procurement Workflow:** `Request Created` → `Suppliers Notified` → `Offers Received` → `Part Confirmed` → `Order Accepted` → `Dispatched` → `Delivered` → `Production Restarted`.
- **Inventory Digitization:** Supports manual entry, CSV (`papaparse`), Excel (`xlsx`), and paper register OCR with duplicate/missing-field validation and editable staging preview.
- **Nagpur Cluster Network Map:** Interactive Leaflet + OpenStreetMap map with automatic local SVG schematic fallback covering Hingna MIDC, Butibori MIDC, MIHAN, Wadi, and Kalmeshwar.
- **Downtime Financial Impact Calculator & 13-Step Guided Live Demo:** Interactive before-vs-after downtime cost model and presenter-controlled 13-step hackathon walkthrough.

## Local Installation & Running

```bash
cd partbridge-ai
npm install
npm run dev
```

### Build & Test Commands
```bash
npm run typecheck
npm run test
npm run build
npm run preview
```

## Prototype Notice
All factories, suppliers, inventory counts, delivery ETAs, verification badges, and financial savings estimates in this prototype are **simulated demonstration data** for Junction 2027 evaluation.
