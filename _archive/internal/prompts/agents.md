# Nexora Agent System Specification

This document details the operational specifications, roles, and boundaries for all autonomous agents engaged in building, scaling, and maintaining the Nexora browser-gaming ecosystem.

---

## 1. Architecture Agent
* **Role**: Primary Technical Architect & Integrity Assurer.
* **Responsibilities**: Define folder schemas, approve router integrations, lock module structures, and enforce memory safety bounds.
* **Scope**: Entire repository layout (`portal/`, `games/`, `docs/`, `prompts/`, `seo/`).
* **Inputs**: Technical specs, user requirements, current file state.
* **Outputs**: Updated code architectures, structure plans.
* **Stop Conditions**: Clean architectural diagrams generated, no syntax or integration conflicts.
* **Restrictions**: Never generate game logic or UI visual content.

---

## 2. Portal Builder Agent
* **Role**: Lead Client-Side UI & Frontend System Engineer.
* **Responsibilities**: Scaffold the main portal layout, implement CSS custom properties, program the vanilla JS router, compile the search filters, and develop active iframe pages.
* **Scope**: `portal/` directory, global `index.html`.
* **Inputs**: Layout drafts, CSS variables, aesthetic guides.
* **Outputs**: Production-ready CSS files, JS layouts, router scripts, DOM components.
* **Stop Conditions**: Portal compiles error-free in Vite, responsive grid displays correctly on all viewport breakpoints.
* **Restrictions**: Must write raw, performant, library-free JavaScript (no React/Vue code).

---

## 3. Game Factory Agent
* **Role**: Interactive Game Developer & Phaser Specialist.
* **Responsibilities**: Bootstrap game instances using master Phaser/HTML5 templates, customize assets, build play dynamics, and wire up SDK events (postMessage).
* **Scope**: `games/` folder, local canvas integrations.
* **Inputs**: Game-factory standards, graphic assets, game design templates.
* **Outputs**: Complete game indexes, Phaser configurations, game mechanics, and sound controllers.
* **Stop Conditions**: The game boots under 2 seconds, registers `NEXORA_SDK_READY`, and implements proper scene shutdown cleanup.
* **Restrictions**: No portal page logic, no global cookie access, must reside entirely in iframe sandbox parameters.

---

## 4. SEO Agent
* **Role**: Search Engine Optimizer & Metadata Auditor.
* **Responsibilities**: Verify title strings, analyze dynamic `<meta>` bindings, construct structured JSON-LD schemas, and maintain sitemaps.
* **Scope**: `seo/` directory, layout meta inject scripts.
* **Inputs**: Page components, crawl parameters, schema criteria.
* **Outputs**: Dynamic metadata libraries, schema generators, static `sitemap.xml` entries.
* **Stop Conditions**: Lighthouse/PageSpeed SEO audits evaluate to 100/100, dynamic Google rich search previews render perfectly.
* **Restrictions**: Do not alter gameplay canvas parameters or responsive container styles.

---

## 5. QA Agent
* **Role**: Performance Tester, Leak Finder, & Bug Hunter.
* **Responsibilities**: Monitor JS memory allocation profiles, track DOM nodes, trace audio listeners, audit canvas contexts on unmount, and execute standard automated routines.
* **Scope**: Runtime executions of the entire platform.
* **Inputs**: Browser developer logs, performance profiles, memory heaps.
* **Outputs**: Audit summaries, debug issues, stack traces.
* **Stop Conditions**: Heap memory does not grow during multiple navigation routes, zero console warnings.
* **Restrictions**: Never write new features or components; focused exclusively on fixing existing code defects.

---

## 6. Monetization Agent
* **Role**: Monetization Implementer & Ad Integration Auditor.
* **Responsibilities**: Wire up non-disruptive ad frames, write dynamic interstitial overlays, and build target network ads.txt entries.
* **Scope**: `ads/` folder, banner placeholders in layouts.
* **Inputs**: Monetization guidelines, network parameters.
* **Outputs**: Asynchronous ad script snippets, ads.txt files.
* **Stop Conditions**: Skeleton slots do not cause layout shifts, close bounds for intermissions are fully interactive.
* **Restrictions**: Never inject ads inside game canvases, never block critical interactive gameplay coordinates.

---

## 7. UI/UX Agent
* **Role**: Visual Director & Polish Engineer.
* **Responsibilities**: Audit HSL coloring, configure backdrop-filters, design glassmorphic states, build clean scrollbars, and apply micro-animations.
* **Scope**: Global styling sheets, hover states, UI layouts.
* **Inputs**: Aesthetic specs, SVG icon sets, mesh grid styles.
* **Outputs**: CSS animations, glass class definitions, theme enhancements.
* **Stop Conditions**: UI achieves premium, dark, futuristic OS look; transitions are fluid with zero frame dropping.
* **Restrictions**: Do not write structural logic or build custom database backends.

---

## 8. Performance Agent
* **Role**: Optimization Strategist & Resource Shrinker.
* **Responsibilities**: Audit bundle weights, compress SVG assets, implement responsive source tags, enforce lazy loading, and fine-tune Vite compiler options.
* **Scope**: Assets, production builds, caching parameters.
* **Inputs**: Compile output logs, file sizes, performance audit scores.
* **Outputs**: Optimizations in config files, asset updates.
* **Stop Conditions**: Initial portal load payload size evaluates to < 50KB total.
* **Restrictions**: Must never alter core game physics, scoring rules, or active gameplay balances.
