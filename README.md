# AI Engineering Toolbox

Six free calculators and an integrated deployment planner for AI developers. Hosted on GitHub Pages at https://ai.quinnfavo.com/.

## Tools

- AI Deployment Planner — /tools/deployment-planner/
- LLM Inference Cost Calculator — /tools/inference-cost/
- Token and Context Budget Estimator — /tools/token-context/
- RAG Storage Calculator — /tools/rag-storage/
- GPU Memory Estimator — /tools/gpu-memory/
- LLM Quantization Calculator — /tools/quantization/
- Cloud vs Local Inference Cost Calculator — /tools/cloud-local-cost/

## Architecture

Every tool is a separate static, indexable HTML page with pre-rendered example results, shared local CSS and two dependency-free JavaScript files. Inputs start disabled and unlock only after the calculator binds successfully, so script-load failure cannot produce editable inputs with stale results. The calculators accept bounded numeric inputs, validate cross-field constraints, and render outputs through textContent. No accounts, external APIs, analytics, local storage, or database. The optional text estimator never transmits or persists pasted text. Example values are illustrative, not current provider pricing. All pages show formulas, units and limitations.

The math and input definitions live in `assets/calculators.js`; the browser adapter lives in `assets/app.js`. The HTML pages contain matching field IDs, constraints and default examples. When updating formulas or defaults, update the relevant HTML and regression fixtures together. Keep all application assets same-origin; never reintroduce unreviewed third-party links or resources. Meta CSP cannot enforce response-header-only protections such as HSTS or frame-ancestors.

## Local development

Use a static HTTP server from the repository root, for example `python3 -m http.server 8000`, then open `http://localhost:8000/`. Root-relative paths assume the custom-domain deployment root.

Run `node _tests/validate.mjs` (Node 20 or later; no install required). Tests cover formula fixtures, invalid and boundary inputs, a DOM-stub adapter, metadata, routes, resource loading and the CSP. These are not browser E2E tests or a substitute for runtime/security review.

## Release gate

The toolbox supersedes the legacy directory; older listings remain in Git history. Do not merge obsolete directory PRs into the toolbox. Because the domain has an active/recent Safe Browsing incident, retain the existing production site until the security review is resolved or an explicit release decision is made. Verify Pages deployment, HTTP-to-HTTPS redirect, DNS/domain ownership, each calculator on desktop and mobile, actual response headers, and all Search Console samples. A successful deployment or source audit does not establish Safe Browsing clearance.

## Workbench workflows

All seven tools have three illustrative presets, a live resource breakdown, an in-memory A/B baseline and a copyable plain-text report with inputs, results and assumptions. Presets replace current inputs including pasted text; reset changes current inputs but preserves the pinned baseline. Reports exclude raw pasted text and clear when inputs or baseline change. A native text-selection control makes copying easier without requesting clipboard permissions. No new external requests or persistence. GPU presets illustrate architecture assumptions, not verified model specifications.

## Integrated deployment planner

`/tools/deployment-planner/` composes the existing inference-cost, token-context, GPU-memory, RAG-storage and cloud-local-cost calculation functions. Average billed tokens drive costs; peak input/output and configured context drive memory and context budgets. A separate user-entered measured concurrency ceiling is required: zero means unverified. The planner never treats projected savings as proof of feasible deployment. The five gates are context, memory, replicated retrieval storage, monthly capacity and measured concurrency. Presets are hypothetical, with unverified concurrency. No live hardware detection, benchmarks or external calls.

Changes to model architecture, precision, peak workload, context, memory or measured throughput invalidate the user-declared concurrency measurement. Price-only changes do not. When a previously entered measurement is invalidated, the planner explains why it needs revalidation. The planner displays its feasibility verdict before cost and preserves the pinned baseline for comparison.

## Signal visual system

The interface uses a dark cyberpunk-inspired palette, locally rendered CSS signal rings, responsive calculator panels and restrained entrance/hover motion. There are no external fonts, images, animation libraries or additional scripts. The shared local SVG serves as both favicon and header brand mark. The homepage remains static and the calculator markup retains its existing binding and security contracts. Reduced-motion, forced-colors and print styles are provided. Validate layout, focus, contrast and print output in a real browser before release.

All calculator pages provide keyboard-focusable input/result landmarks and mobile shortcuts in both directions. The skip link targets a focusable main landmark. Decorative signal layers are isolated from surrounding content, and navigation is omitted from printed estimates.

Each route renders the same accessible wordmark and navigation; the deployment planner is visually prioritized and identified as the current page on its own route. The static-site audit permits only the exact local decorative brand image; other image markup remains disallowed.

The homepage example uses the GPU memory estimator's default workload. Regression checks verify its displayed assumptions, rounded results, memory segment widths and tool/preset counts against the current calculation definitions. Each tool card has one keyboard-accessible link and a visible title.
