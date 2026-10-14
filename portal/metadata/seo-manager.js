/**
 * Nexora Dynamic SEO & Metadata Manager
 * Programmatically updates header titles, description meta tags, and structured JSON-LD schemas.
 * Ensures maximum search index crawl efficiency and rich search snippet renders.
 */

import { GAMES_DATABASE } from './games-db.js';

/**
 * Updates all critical DOM SEO metadata and schema tags dynamically on SPA route swap
 * @param {string} title Page browser title
 * @param {string} description Meta description string
 * @param {Object} schemaData JSON-LD schema object to embed in head
 */
export function updatePageSEO(title, description, schemaData = null) {
  // 1. Update Document Title
  document.title = title;

  // 2. Update Description Meta Tag
  let metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', description);

  // 2.1 Update Canonical, OpenGraph, and Twitter if provided
  const updateMeta = (selector, content, attr = 'content') => {
    const el = document.querySelector(selector);
    if (el) el.setAttribute(attr, content);
  };

  // Ensure canonical URL is set and strips any query parameters
  const canonicalUrl = window.location.origin + window.location.pathname;
  updateMeta('link[rel="canonical"]', canonicalUrl, 'href');

  updateMeta('meta[property="og:title"]', title);
  updateMeta('meta[property="og:description"]', description);
  updateMeta('meta[property="og:url"]', canonicalUrl);
  updateMeta('meta[property="twitter:title"]', title);
  updateMeta('meta[property="twitter:description"]', description);
  updateMeta('meta[property="twitter:url"]', canonicalUrl);

  // 3. Purge existing dynamic schemas
  const oldSchemas = document.querySelectorAll('script[type="application/ld+json"]');
  oldSchemas.forEach(node => {
    if (node.id !== 'seo-schema-static') {
      node.parentNode.removeChild(node);
    }
  });

  // 4. Inject newly compiled structured schema object
  if (schemaData) {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'dynamic-seo-schema';
    script.textContent = JSON.stringify(schemaData, null, 2);
    document.head.appendChild(script);
  }
}

/**
 * Generates structured JSON-LD SoftwareApplication schema for active game pages
 */
export function generateGameSchema(game) {
  if (!game) return null;
  const descriptionText = `Play ${game.title} for free instantly on NexoraGames. ${game.description || 'A premium, fast HTML5 game with absolutely zero video ads.'}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        "name": game.title,
        "applicationCategory": "GameApplication",
        "operatingSystem": "Web Browser",
        "description": descriptionText,
        "offers": { "@type": "Offer", "price": "0.00", "priceCurrency": "USD" },
        "aggregateRating": {
          "@type": "AggregateRating",
          "ratingValue": "4.8",
          "ratingCount": "1250"
        }
      },
      {
        "@type": "VideoGame",
        "name": game.title,
        "applicationCategory": "Game",
        "operatingSystem": "Web Browser",
        "playMode": "SinglePlayer",
        "description": descriptionText,
        "genre": game.category,
        "image": game.thumbnail.startsWith('http') ? game.thumbnail : `https://nexora.io${game.thumbnail}`,
        "offers": {
          "@type": "Offer",
          "price": "0.00",
          "priceCurrency": "USD",
          "availability": "https://schema.org/InStock"
        },
        "publisher": {
          "@type": "Organization",
          "name": "NexoraGames"
        },
        "author": {
          "@type": "Organization",
          "name": game.creator
        }
      },
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://nexora.io" },
          { "@type": "ListItem", "position": 2, "name": game.category.charAt(0).toUpperCase() + game.category.slice(1), "item": `https://nexora.io/category/${game.category}` },
          { "@type": "ListItem", "position": 3, "name": game.title, "item": `https://nexora.io/game/${game.id}` }
        ]
      },
      {
        "@type": "FAQPage",
        "mainEntity": [
          {
            "@type": "Question",
            "name": `Is ${game.title} free to play?`,
            "acceptedAnswer": { "@type": "Answer", "text": "Yes, it is completely free with zero video ads." }
          }
        ]
      }
    ]
  };
}
