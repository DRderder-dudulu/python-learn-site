# Python 智能搜索 Implementation Plan

> **For agentic workers:** Execute inline in this chat, using the approved scope. Preserve all main-branch learning content.

**Goal:** Make intelligent Python search the homepage, retain learning content, add matching loading states and a future registration slot.

**Architecture:** Shared deterministic retrieval in `js/search-core.js`, search UI/state in `js/search.js`, optional server endpoint in `server/`, existing views in `js/app.js`.

**Tech Stack:** Vanilla JS, Node built-ins, Pyodide, Playwright.

## Review Focus

- Main's 67 exercises and 94 errors must survive integration without duplicate supplemental records: content snapshot test.
- Unrelated questions must not gain references through generic overlap: retrieval negative test.
- Model source IDs and text must not create fabricated links or HTML: backend and rendering tests.
- Cancel, route changes and unavailable storage must not lose usable results or lock the form: UI/browser checks.
- Offline/upgrade caching must never cache AI requests or mix old and new Worker resources: existing and new offline checks.

### Task 1: Integrate current content and shared retrieval

Files: `index.html`, `js/search-core.js`, `tests/search.test.cjs`; remove superseded supplemental data scripts.
Interface: `SearchCore.create({course,topics,exercises,errors}).search(question)` returns `{sources,related,exercises,confidence}` with canonical IDs/URLs. `resolve(ids)` only returns known source documents.

- [x] Write/run failing retrieval tests covering return/print, mutable defaults, decorators, traceback, unrelated queries and no answer spoilers.
- [x] Integrate main content exactly, implement weighted concept-aware retrieval and canonical reference resolution.
- [x] Run retrieval/content tests; commit integrated content and search core.

### Task 2: Server AI adapter

Files: `server/answer.cjs`, `server/index.cjs`, `tests/answer.test.cjs`, `docs/ai-deployment.md`, `.env.example`.
Interface: POST `/api/answer` accepts `{question}`; returns `{answer,supplement,sourceIds}`. Server retrieves canonical context and validates cited IDs. Upstream credentials are environment-only.

- [x] Write/run failing tests: source validation, supplement-only answer, missing configuration, upstream failure, payload size, timeout.
- [x] Implement bounded request/response sizes, timeout, CORS allowlist, rate limit and environment configuration with no client secret.
- [x] Verify the real HTTP handler against a local test provider; document deployment and honest connection status.

### Task 3: Homepage and learning-center additions

Files: `js/search.js`, `js/site-config.js`, `js/app.js`, `css/search.css`, `index.html`, `tests/search-ui.test.cjs`.
Interfaces: `SearchUI.mount(root)` / `SearchUI.dispose()`; session result persisted without credentials. `SITE_CONFIG.answerEndpoint` selects public backend.

- [x] Write/run failing UI tests for homepage, categories, return navigation, storage failure, cancellation, model failure and registration placeholder.
- [x] Implement responsive search, deterministic recommendations, separate sources, labelled supplement, state restore and return links. Keep advanced existing personal provider settings available separately.
- [x] Add accessible teal loading treatment for initial and search requests, reduced motion, and learning-center disabled registration placeholder.
- [x] Run UI tests; commit feature.

### Task 4: Complete validation and GitHub update

Files: `browser-tests/search.spec.cjs`, adapted existing tests, offline manifest, verification report, PR description.

- [x] Real-browser search→knowledge→exercise→return loop, restart restore, loading/cancel/fallback/offline, mobile and zoom checks.
- [x] Run unit/runtime/example/project/offline/browser checks, compare original content with main, validate external links.
- [x] Obtain a fresh whole-branch code review; fix material findings and rerun relevant checks.
- [ ] Regenerate manifest, commit and push the existing review branch, update PR with tested features and remaining live-AI deployment requirements.
