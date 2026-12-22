/**
 * NexoraPlay Honest $0.00 Monetization & Partner Configuration
 *
 * Strictly zero programmatic ad networks (zero AdSense, zero A-ADS, zero pop-unders).
 * Revenue paths supported cleanly on a static Cloudflare Pages edge deployment:
 *   1. Offline Ed25519 Supporter Keys (`NXGOLD-...` issued via Supporter checkout or manual minting)
 *   2. Optional Direct Brand Sponsorships (`partnerSlot` banner / `sponsoredTile` 1x1 card).
 *      New sponsors and affiliates go in shared/sponsor-campaigns.js, which picks and counts them.
 *   3. Multi-portal Web Game Syndication (`poki`, `crazygames`, `gamepix`, `itch`, `syndicate`)
 */

export const MONETIZATION_CONFIG = {
  enabled: true,
  mode: 'zero-ad-direct',
  zones: {
    playerBanner: true,
    homeSponsoredTile: false
  },
  supporter: {
    enabled: true,
    checkoutUrl: '',
    label: 'Like NexoraPlay? Bookmark it',
    subtext: 'Every game here is free, with no pop-ups. A bookmark brings you straight back.',
    ctaText: 'Unlock Gold Key'
  },
  sponsoredTile: {
    enabled: false,
    title: '',
    tagline: '',
    url: '',
    badge: 'Sponsor'
  },
  partnerSlot: {
    enabled: false,
    title: '',
    subtext: '',
    ctaText: 'Learn More',
    url: ''
  },
  creatorToolkit: [
    {
      id: 'kenney',
      name: 'Kenney',
      tag: 'Free CC0',
      desc: 'Thousands of public-domain 3D models, UI packs, and arcade sprites.',
      href: 'https://kenney.nl/assets'
    },
    {
      id: 'meshy',
      name: 'Meshy',
      tag: 'AI 3D Models',
      desc: 'Generate game-ready .glb meshes and PBR textures from text prompts.',
      href: 'https://www.meshy.ai/'
    },
    {
      id: 'elevenlabs',
      name: 'ElevenLabs',
      tag: 'AI Audio',
      desc: 'Synthesize crisp game sound effects and arcade voice cues in seconds.',
      href: 'https://elevenlabs.io/sound-effects'
    },
    {
      id: 'cursor',
      name: 'Cursor',
      tag: 'AI Builders',
      desc: 'Build single-file HTML5 & Three.js cartridges using our starter prompt.',
      href: 'https://cursor.com/'
    }
  ],
  // Banner-only ad network (Adsterra or similar). Empty means no network banner anywhere.
  // Paste each unit's key and the script address from the network's banner code. Network
  // banners load only in a sandboxed frame (public/ad-frame.html) and only after the player
  // allows advertising in the consent prompt. A booked sponsor always comes first.
  bannerNetwork: {
    name: '',
    units: {
      leaderboard: { width: 728, height: 90, key: '', src: '' },
      rectangle: { width: 300, height: 250, key: '', src: '' },
      mobile: { width: 320, height: 50, key: '', src: '' }
    }
  },
  intermission: {
    minCooldownSeconds: 120
  },
  syndication: {
    targets: ['poki', 'crazygames', 'gamepix', 'itch', 'syndicate']
  }
};

export default MONETIZATION_CONFIG;
