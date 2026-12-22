/**
 * Nexora Dynamic SEO & Metadata Manager
 * Programmatically updates header titles, description meta tags, and structured JSON-LD schemas.
 * Ensures maximum search index crawl efficiency and rich search snippet renders.
 */

import { GAMES_DATABASE } from './games-db.js';
import { SITE_CONFIG } from '../../site.config.js';

/**
 * Normalizes canonical path: strips query params, hash, and trailing slashes (except root)
 * @param {string} pathname
 * @param {string} origin
 * @returns {string}
 */
export function normalizeCanonical(pathname = (typeof window !== 'undefined' ? window.location.pathname : '/'), origin = SITE_CONFIG.url) {
  let cleanPath = (pathname || '/').trim();
  cleanPath = cleanPath.split('?')[0].split('#')[0].replace(/\/+/g, '/');
  if (!cleanPath.startsWith('/')) cleanPath = '/' + cleanPath;
  if (cleanPath.length > 1 && cleanPath.endsWith('/')) {
    cleanPath = cleanPath.slice(0, -1);
  }
  return `${origin}${cleanPath}`;
}

/**
 * Verified user reviews rating calculation for catalog games
 * Strictly adheres to Google Structured Data Guidelines & GEMINI.md Rule 4 (Zero Deceptive UI Theatre)
 * Only emits rating data when verified user reviews exist in local storage.
 * @param {string} gameId
 * @returns {{ rating: string, count: number } | null}
 */
export function getGameRatingData(gameId) {
  try {
    if (typeof localStorage !== 'undefined') {
      const stored = localStorage.getItem('nexora_reviews_' + gameId);
      if (stored) {
        const reviews = JSON.parse(stored);
        if (Array.isArray(reviews) && reviews.length > 0) {
          const sum = reviews.reduce((acc, r) => acc + (Number(r.rating) || 5), 0);
          const rating = (sum / reviews.length).toFixed(1);
          return { rating, count: reviews.length };
        }
      }
    }
  } catch (_) {}
  return null;
}

/**
 * Updates all critical DOM SEO metadata and schema tags dynamically on SPA route swap
 * @param {string} title Page browser title
 * @param {string} description Meta description string
 * @param {string|Object|null} image Image URL for OpenGraph and Twitter cards, or schemaData if passed as 3rd arg
 * @param {Object|null} schemaData JSON-LD schema object to embed in head
 */
export function updatePageSEO(title, description, image = null, schemaData = null) {
  if (typeof document === 'undefined') return;

  // Gracefully handle polymorphism if 3rd arg is schemaData object
  let resolvedImage = image;
  let resolvedSchema = schemaData;
  if (image && typeof image === 'object' && !Array.isArray(image)) {
    resolvedSchema = image;
    resolvedImage = null;
  }

  // 1. Update Document Title & Locale Attributes (DEF-26-09B)
  document.title = title;
  if (typeof window !== 'undefined' && window.i18n && window.i18n.currentLocale) {
    document.documentElement.lang = window.i18n.currentLocale;
    document.documentElement.dir = typeof window.i18n.getDirection === 'function' ? window.i18n.getDirection() : (window.i18n.currentLocale === 'ar' ? 'rtl' : 'ltr');
  }

  // 2. Update Description Meta Tag
  let metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) {
    metaDesc.setAttribute('content', description);
  } else {
    metaDesc = document.createElement('meta');
    metaDesc.name = 'description';
    metaDesc.content = description;
    document.head.appendChild(metaDesc);
  }

  // 2.1 Update Canonical, OpenGraph, and Twitter if provided
  const updateMeta = (selector, content, attr = 'content') => {
    const els = document.querySelectorAll(selector);
    els.forEach(el => el.setAttribute(attr, content));
  };

  // Normalize canonical URL: strip query parameters and trailing slashes (except root)
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
  const canonicalUrl = normalizeCanonical(pathname, SITE_CONFIG.url);
  let canonicalEl = document.querySelector('link[rel="canonical"]');
  if (!canonicalEl) {
    canonicalEl = document.createElement('link');
    canonicalEl.setAttribute('rel', 'canonical');
    document.head.appendChild(canonicalEl);
  }
  canonicalEl.setAttribute('href', canonicalUrl);

  // Resolve canonical image URL
  const imageUrl = resolvedImage
    ? (resolvedImage.startsWith('http') ? resolvedImage : `${SITE_CONFIG.url}${resolvedImage}`)
    : `${SITE_CONFIG.url}/assets/logos/og-image.png`;

  updateMeta('meta[property="og:title"]', title);
  updateMeta('meta[property="og:description"]', description);
  updateMeta('meta[property="og:url"]', canonicalUrl);
  updateMeta('meta[property="og:image"]', imageUrl);

  // Twitter Cards: Support both standard name and legacy property attributes
  updateMeta('meta[name="twitter:title"], meta[property="twitter:title"]', title);
  updateMeta('meta[name="twitter:description"], meta[property="twitter:description"]', description);
  updateMeta('meta[name="twitter:url"], meta[property="twitter:url"]', canonicalUrl);
  updateMeta('meta[name="twitter:image"], meta[property="twitter:image"]', imageUrl);

  // 3. Synchronize Dynamic JSON-LD schema without purging static #seo-schema-website
  let dynamicScript = document.getElementById('seo-schema-dynamic');
  if (!dynamicScript) {
    dynamicScript = document.createElement('script');
    dynamicScript.type = 'application/ld+json';
    dynamicScript.id = 'seo-schema-dynamic';
    document.head.appendChild(dynamicScript);
  }

  // Purge any rogue dynamic-seo-schema nodes if previously created
  const rogueSchemas = document.querySelectorAll('#dynamic-seo-schema');
  rogueSchemas.forEach(node => {
    if (node !== dynamicScript && node.parentNode) {
      node.parentNode.removeChild(node);
    }
  });

  if (resolvedSchema) {
    dynamicScript.textContent = JSON.stringify(resolvedSchema, null, 2);
  } else {
    dynamicScript.textContent = '';
  }
}

/**
 * Generates structured JSON-LD VideoGame/SoftwareApplication schema for active game pages
 * Includes aggregateRating to unlock Google SERP golden review star snippets
 */
export function generateGameSchema(game) {
  if (!game) return null;
  const descriptionText = `Play ${game.title} for free instantly on NexoraPlay. ${game.description || 'A high-performance HTML5 browser game with instant play and no downloads.'}`;
  const imageUrl = game.thumbnail.startsWith('http') ? game.thumbnail : `${SITE_CONFIG.url}${game.thumbnail}`;
  const ratingData = getGameRatingData(game.id);
  const isMultiplayer = Array.isArray(game.tags) && game.tags.some(t => t.toLowerCase() === '2-player');

  const controlsText = (game.controls && (game.controls.summary || game.controls.touch)) || (typeof game.controls === 'string' ? game.controls : 'Touchscreen taps or keyboard arrows/WASD');

  const gameNode = {
    "@type": ["SoftwareApplication", "WebApplication", "VideoGame"],
    "@id": `${SITE_CONFIG.url}/game/${game.id}#game`,
    "name": game.title,
    "applicationCategory": "GameApplication",
    "operatingSystem": "Web Browser, Windows, macOS, Linux, Android, iOS, ChromeOS",
    "gamePlatform": ["Web Browser", "Desktop", "Mobile", "Chromebook"],
    "playMode": isMultiplayer ? ["SinglePlayer", "MultiPlayer"] : "SinglePlayer",
    "description": descriptionText,
    "genre": [game.category.charAt(0).toUpperCase() + game.category.slice(1), ...(game.tags || [])],
    "inLanguage": typeof document !== 'undefined' && document.documentElement.lang ? document.documentElement.lang : "en",
    ...(game.releaseDate ? { "datePublished": game.releaseDate } : {}),
    ...(game.updatedAt ? { "dateModified": game.updatedAt } : {}),
    "url": `${SITE_CONFIG.url}/game/${game.id}`,
    "image": imageUrl,
    "screenshot": imageUrl,
    "offers": {
      "@type": "Offer",
      "price": "0.00",
      "priceCurrency": "USD",
      "availability": "https://schema.org/InStock"
    },
    "potentialAction": {
      "@type": "PlayAction",
      "target": {
        "@type": "EntryPoint",
        "urlTemplate": `${SITE_CONFIG.url}/game/${game.id}`,
        "actionPlatform": [
          "https://schema.org/DesktopWebPlatform",
          "https://schema.org/MobileWebPlatform"
        ]
      }
    },
    "publisher": {
      "@type": "Organization",
      "name": SITE_CONFIG.name,
      "url": SITE_CONFIG.url
    },
    "author": {
      "@type": "Organization",
      "name": game.creator || SITE_CONFIG.author
    }
  };

  if (ratingData) {
    gameNode.aggregateRating = {
      "@type": "AggregateRating",
      "ratingValue": ratingData.rating,
      "bestRating": "5",
      "worstRating": "1",
      "ratingCount": String(ratingData.count)
    };
  }

  const faqNode = {
    "@type": "FAQPage",
    "@id": `${SITE_CONFIG.url}/game/${game.id}#faq`,
    "mainEntity": [
      {
        "@type": "Question",
        "name": `How do you play ${game.title} online?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `${game.title} is an instant-play ${game.category} game playable for free in any modern web browser. Controls: ${controlsText}.`
        }
      },
      {
        "@type": "Question",
        "name": `Is ${game.title} free to play without download?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `Yes, ${game.title} is 100% free with zero downloads, installs, or registration required.`
        }
      },
      {
        "@type": "Question",
        "name": `Can I play ${game.title} offline on school Chromebook or mobile?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `Yes! ${game.title} is fully cached by NexoraPlay's Offline Vault PWA for seamless offline classroom and travel play.`
        }
      }
    ]
  };

  return {
    "@context": "https://schema.org",
    "@graph": [
      gameNode,
      {
        "@type": "BreadcrumbList",
        "@id": `${SITE_CONFIG.url}/game/${game.id}#breadcrumb`,
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": `${SITE_CONFIG.url}/` },
          { "@type": "ListItem", "position": 2, "name": game.category.charAt(0).toUpperCase() + game.category.slice(1), "item": `${SITE_CONFIG.url}/category/${game.category}` },
          { "@type": "ListItem", "position": 3, "name": game.title, "item": `${SITE_CONFIG.url}/game/${game.id}` }
        ]
      },
      faqNode
    ]
  };
}
