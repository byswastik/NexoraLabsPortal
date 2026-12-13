/**
 * Nexora Platform - Centralized Site Configuration (v2.0)
 * Single source of truth for site URLs, metadata, brand identity, and legal contacts.
 */

// Both Vite and the Node SEO generator publish this value.
const publicContact = (import.meta.env?.VITE_PUBLIC_CONTACT_EMAIL ||
  (typeof process !== 'undefined' && process.env?.VITE_PUBLIC_CONTACT_EMAIL) || '').trim();

export const SITE_CONFIG = {
  name: 'NexoraPlay',
  shortName: 'NexoraPlay',
  url: 'https://nexoraplay.pages.dev',
  description: 'Play studio-crafted HTML5 & 3D web games instantly with zero downloads, zero pop-ups, and full offline play.',
  themeColor: '#f4f6fb',
  backgroundColor: '#f4f6fb',
  author: 'NexoraPlay',
  version: '2.0.0',
  catalogCount: 16,
  emails: {
    contact: publicContact,
    privacy: publicContact,
    legal: publicContact,
    dmca: publicContact
  },
  social: {
    twitter: '@NexoraPlay'
  }
};
