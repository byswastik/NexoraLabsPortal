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
    label: 'NexoraPlay Gold Supporter • Keep the Arcade 100% Pop-Up Free',
    subtext: 'Creator supporter checkout is paused while NexoraPlay stays 100% free. Existing Ed25519 NXGOLD keyholders can unlock the Gold Cabinet frame offline.',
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
  intermission: {
    minCooldownSeconds: 120
  },
  syndication: {
    targets: ['poki', 'crazygames', 'gamepix', 'itch', 'syndicate']
  }
};

export default MONETIZATION_CONFIG;
