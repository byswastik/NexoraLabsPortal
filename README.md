# Nexora | Futuristic HTML5 Browser Gaming OS

Nexora is a next-generation browser gaming platform engineered for ultra-fast startup times, modern responsive UX, mobile-first compatibility, and bulletproof memory-safe client-side architecture. It is designed to scale to 100+ lightweight HTML5 games, operating as a premium gaming ecosystem with a sleek, cybernetic, dark-mode, neon-cyan operating system aesthetic.

---

## 🚀 Key Features

*   **Instant Startup Loading**: Built using lightweight, zero-dependency ES Modules, compiled via Vite, and designed for 100% static edge distribution.
*   **Memory-Safe Iframe Sandboxing**: Games are executed inside isolated sandbox containers. On route navigation, the player page purges the active iframe context, immediately releasing WebGL textures, Canvas elements, and WebAudio nodes.
*   **Futuristic Cyber Glassmorphism**: Neon-cyan custom components (`hsl(185, 100%, 50%)`) blending with deep obsidian panels, grid lines, and interactive glows.
*   **Mobile-First Custom Layout**: Fluid navigation, optimized viewport scaling, and direct support for touch controls.
*   **Robust SEO Foundation**: Pre-integrated dynamic page metadata and JSON-LD structured search schemas.
*   **Non-Intrusive Monetization Zones**: Prepared ad placement containers ( leaderboards, skyscrapers) that sit completely outside active gameplay interactive coordinate zones.

---

## 📂 Repository Architecture

```text
c:\NexoraLabsPortal/
├── portal/                     # Portal Shell application
│   ├── components/             # Reusable UI components (Sidebar, Header)
│   ├── pages/                  # SPA views (Home, Category, Game Player, Search)
│   ├── layouts/                # Persistent layouts
│   ├── router/                 # Vanilla JS router with lifecycle unmounts
│   ├── styles/                 # Design system tokens and stylesheet
│   └── metadata/               # Games registry database
│
├── games/                      # Interactive titles
│   ├── templates/              # Reusable game templates
│   └── active/                 # Currently playable titles (Galaxy Dash)
│
├── docs/                       # Permanent documentation files
│   ├── context.md              # Long-term mission, vision, and roadmap
│   ├── aesthetic.md            # Design system HSL values and CSS tokens
│   ├── safety-and-repository-rules.md # Leak prevention and credential safety
│   ├── monetization-guide.md   # Non-disruptive A-ADS placement rules
│   ├── seo-guide.md            # Structured schema mappings
│   ├── architecture.md         # Sandboxed lifecycle charts
│   ├── deployment-guide.md     # Cloudflare CDN and Pages setups
│   └── game-factory-guide.md   # Phaser and HTML5 canvas guidelines
│
├── prompts/                    # Permanent developer prompt guides
│   ├── portal-shell.md         # Instructions to scale the shell
│   ├── agents.md               # Custom agent specifications
│   ├── skills.md               # Reusable micro-skills
│   ├── game-template.md        # Code templates to bootstrap new games
│   ├── seo.md                  # Metadata indexing guides
│   └── monetization.md         # Banner verification procedures
```

---

## 🛠️ Getting Started

### Prerequisites
*   Node.js (v18+) and npm installed.

### Development Server
Spin up the fast Vite dev server locally:
```bash
npm run dev
```
The portal will launch instantly at `http://localhost:3000/`.

### Production Compilation
Build a self-contained, statically deployable bundle:
```bash
npm run build
```
Compile output will be output to the `dist/` directory, perfect for dragging-and-dropping to Cloudflare Pages.
