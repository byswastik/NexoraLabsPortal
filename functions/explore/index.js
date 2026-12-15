/**
 * Cloudflare Pages Function: `/explore` — the public gallery, served with its own title, words,
 * structured data and a plain-HTML list of the most played approved games (see made-with).
 */

import { serveGalleryPage } from '../made-with/[[tool]].js';

export function onRequestGet(context) {
  return serveGalleryPage(context, '');
}
