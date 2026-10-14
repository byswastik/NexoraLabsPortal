# Nexora SEO Strategy and Guide

Organic search growth is Nexora's main user acquisition channel. This document outlines the mandatory SEO practices, structural HTML layouts, dynamic sitemaps, and JSON-LD schemas required for all pages.

---

## 1. Metadata and Title Architecture

Every page must dynamically update the browser tab title and the document's `<meta>` tags during route transition:

* **Home Page**:
  - Title: `Nexora | Play Free Futuristic HTML5 Browser Games`
  - Meta Description: `Nexora is a sleek, ultra-fast browser gaming platform. Play highly responsive, lightweight, mobile-friendly HTML5 games instantly with zero downloads.`
* **Game Page**:
  - Title: `Play [Game Name] Free Online | Nexora`
  - Meta Description: `Play [Game Name] on Nexora instantly in your browser. Mobile-optimized, free-to-play, and featuring ultra-smooth responsive controls.`
* **Category Page**:
  - Title: `Free [Category Name] Games Online | Nexora`
  - Meta Description: `Explore the best collection of [Category Name] games on Nexora. Sleek futuristic layouts, instant loading, and optimized for mobile browser performance.`

---

## 2. Structured Data (JSON-LD Schemas)

To enable rich snippets in Google Search Console, the Portal Shell must inject correct structured data dynamically into the document `<head>`:

### WebSite Schema (Home Page)
```json
{
  "@context": "https://schema.org",
  "@type": "WebSite",
  "name": "Nexora",
  "url": "https://nexora.io",
  "potentialAction": {
    "@type": "SearchAction",
    "target": "https://nexora.io/search?q={search_term_string}",
    "query-input": "required name=search_term_string"
  }
}
```

### Game Schema (Game Page)
```json
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "[Game Name]",
  "applicationCategory": "GameApplication",
  "operatingSystem": "Any",
  "browserRequirements": "Requires HTML5 canvas and WebAudio capability",
  "offers": {
    "@type": "Offer",
    "price": "0.00",
    "priceCurrency": "USD"
  }
}
```

---

## 3. Crawlability & Internal Linking

To allow crawlers to scan all components in our Single Page Application:
* **Real Link Tags**: Avoid using standard `div` elements with JS `click` handlers for navigation. Use standard `<a href="/game/slug" data-link>` tags so search engines can follow the site structure.
* **Sitemap Generation**:
  - Deliver a dynamic `sitemap.xml` at the root.
  - Maintain a static version listing basic category routes and standard active games, updating it during release pipelines.
