# Nexora Deployment Guide

This document details the configuration, build pipelines, and optimization settings required to distribute Nexora over Cloudflare edge networks.

---

## 1. Cloudflare Pages Architecture

Nexora is designed as a 100% static application, making it fully compatible with **Cloudflare Pages** for global, low-latency distribution with zero server costs.

### Build Configuration Settings (Cloudflare Dashboard)
* **Framework Preset**: `None` (Static HTML/JS)
* **Build Command**: `npm run build`
* **Build Output Directory**: `dist`
* **Root Directory**: `/` (Repository root)
* **Node.js Version**: `18+` or `20+`

---

## 2. Advanced Performance Optimization

To deliver instant loading speeds matching or exceeding Poki:

### Static Asset Caching
We configure custom headers using a `_headers` file located in the root of our production bundle (`dist/_headers`):

```text
# Cache all static images, icons, and sounds for 1 year
/assets/*
  Cache-Control: public, max-age=31536000, immutable

# Cache compiled javascript and css files
/assets/js/*
  Cache-Control: public, max-age=31536000, immutable
/assets/css/*
  Cache-Control: public, max-age=31536000, immutable

# Never cache page indexes and dynamic sitemaps to prevent outdated routing
/index.html
  Cache-Control: no-cache, no-store, must-revalidate
/sitemap.xml
  Cache-Control: no-cache, no-store, must-revalidate
```

---

## 3. SPA Fallback Routing

To support clean browser paths (e.g. `/game/galaxy-dash`) under a Single Page Application router, Cloudflare Pages must serve `index.html` for any unmatched paths.

* **Configuration**: Create a `_redirects` file in the build output directory (`dist/_redirects`):
  ```text
  /*    /index.html   200
  ```
  This instructs the Cloudflare Edge server to route all dynamic paths straight to the root shell, enabling the Javascript SPA router to capture and render pages correctly.
