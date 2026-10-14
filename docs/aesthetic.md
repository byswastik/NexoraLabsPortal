# Nexora Aesthetic and Design System

This document defines the official design tokens, visual architecture, and CSS variables for Nexora. All components and layouts generated for the platform must strictly conform to these rules to maintain a premium, futuristic "gaming operating system" visual identity.

---

## 1. Color Palette (HSL System)

We use curated HSL values to maintain visual harmony and enable smooth opacity adjustments for glassmorphism.

```
┌────────────────────────────────────────────────────────┐
│  PRIMARY ACCENT: Neon Cyan                            │
│  hsl(185, 100%, 50%) / #00f3ff                         │
├────────────────────────────────────────────────────────┤
│  BACKGROUND: Deep Obsidian Space                       │
│  hsl(220, 15%, 5%) / #07090e                           │
├────────────────────────────────────────────────────────┤
│  SURFACE (TRANS-GLASS): Obsidian Glass                 │
│  hsla(220, 15%, 8%, 0.65)                              │
├────────────────────────────────────────────────────────┤
│  BORDER / SHADOWS: Cyber Grid                          │
│  hsla(185, 100%, 50%, 0.15)                            │
├────────────────────────────────────────────────────────┤
│  TEXT HIGH: Cyber White                                │
│  hsl(0, 0%, 95%)                                       │
├────────────────────────────────────────────────────────┤
│  TEXT MEDIUM: Muted Cyan                               │
│  hsl(185, 30%, 65%)                                    │
└────────────────────────────────────────────────────────┘
```

---

## 2. CSS Design Tokens

Copy and maintain these standard tokens in the core CSS stylesheet (`portal/styles/main.css`):

```css
:root {
  /* Color Tokens */
  --bg-obsidian: hsl(220, 15%, 5%);
  --bg-glass: hsla(220, 15%, 8%, 0.65);
  --bg-glass-hover: hsla(220, 15%, 12%, 0.8);
  
  --accent-cyan: hsl(185, 100%, 50%);
  --accent-cyan-dim: hsla(185, 100%, 50%, 0.15);
  --accent-cyan-hover: hsl(185, 100%, 60%);
  
  --text-high: hsl(0, 0%, 95%);
  --text-medium: hsl(185, 30%, 65%);
  --text-dim: hsl(220, 10%, 45%);

  /* Border and Radius */
  --border-glass: 1px solid hsla(185, 100%, 50%, 0.15);
  --border-glass-bright: 1px solid hsla(185, 100%, 50%, 0.4);
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 16px;

  /* Shadows and Glows */
  --glow-cyan-sm: 0 0 10px hsla(185, 100%, 50%, 0.25);
  --glow-cyan-lg: 0 0 25px hsla(185, 100%, 50%, 0.4);
  --shadow-dark: 0 8px 32px 0 rgba(0, 0, 0, 0.5);

  /* Transitions */
  --transition-fast: 0.15s cubic-bezier(0.4, 0, 0.2, 1);
  --transition-smooth: 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}
```

---

## 3. Glassmorphism Specifications

To establish a premium feel without impacting browser performance:
* **Backdrop-filter**: Use `backdrop-filter: blur(12px)` selectively on sidebars, headers, and modal surfaces.
* **Border Highlights**: Avoid pure black or white borders. Use `--border-glass` (cyan-tinted borders at 15% opacity).
* **Grid Backgrounds**: Use a subtle SVG background pattern overlay representing a futuristic mesh grid.

```css
.glass-panel {
  background: var(--bg-glass);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: var(--border-glass);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-dark);
  transition: border var(--transition-fast), background var(--transition-fast), box-shadow var(--transition-fast);
}

.glass-panel:hover {
  background: var(--bg-glass-hover);
  border: var(--border-glass-bright);
  box-shadow: var(--shadow-dark), var(--glow-cyan-sm);
}
```

---

## 4. Typography & Readability

* **Primary Font**: `"Outfit"`, `"Inter"`, sans-serif (fetched from Google Fonts).
* **Font Sizing Hierarchy**:
  - H1 (Header Logo): `2rem` (32px), light or medium tracking, uppercase cyber style.
  - H2 (Section Title): `1.5rem` (24px), semi-bold.
  - Body Text: `0.95rem` (15px), letter-spacing `0.025em`, line-height `1.5`.
* Keep margins consistent. Use `gap` and `padding` to prevent dense typography and cluttered layouts.

---

## 5. UI Elements Avoided

* **No Over-Glow**: Glow should be subtle, micro-interactive, and only appear on focus, click, or hover.
* **No Casino Flashing**: Keep UI stable. Avoid continuous blinking elements or spinning neon badges.
* **No Intrusive Modals**: Navigation transitions must be soft slides or fades to respect mobile hardware limitations.
