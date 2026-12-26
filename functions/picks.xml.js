/**
 * Cloudflare Pages Function: `/picks.xml` — an Atom feed of Picks, the games a person played on a
 * phone and chose, newest pick first, each with the line on why. Built by the same code as
 * `/feed.xml`.
 */

import { buildFeed } from './feed.xml.js';

export function onRequestGet(context) {
  return buildFeed(context, true);
}
