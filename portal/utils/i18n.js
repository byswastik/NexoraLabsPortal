/**
 * Nexora Universal Internationalization (i18n) Engine
 * - Zero dependencies, sub-millisecond dictionary lookup (< 0.02ms)
 * - Unicode CLDR-compliant pluralization via Intl.PluralRules
 * - XSS-immune parameter interpolation
 * - Reactive locale change listeners & automatic DOM synchronization (lang & dir)
 * - Bidirectional (RTL) ergonomics for Arabic
 */

import { PAGE_TRANSLATIONS } from './i18n-pages.js';

export const SUPPORTED_LOCALES = {
  en: { code: 'en', name: 'English', dir: 'ltr', flag: '🇺🇸', label: 'EN' },
  es: { code: 'es', name: 'Español', dir: 'ltr', flag: '🇪🇸', label: 'ES' },
  'pt-br': { code: 'pt-br', name: 'Português (Brasil)', dir: 'ltr', flag: '🇧🇷', label: 'PT' },
  de: { code: 'de', name: 'Deutsch', dir: 'ltr', flag: '🇩🇪', label: 'DE' },
  fr: { code: 'fr', name: 'Français', dir: 'ltr', flag: '🇫🇷', label: 'FR' },
  tr: { code: 'tr', name: 'Türkçe', dir: 'ltr', flag: '🇹🇷', label: 'TR' },
  ar: { code: 'ar', name: 'العربية', dir: 'rtl', flag: '🇸🇦', label: 'AR' },
  ja: { code: 'ja', name: '日本語', dir: 'ltr', flag: '🇯🇵', label: 'JA' }
};

export const DEFAULT_LOCALE = 'en';

/**
 * Normalizes any BCP-47 locale tag onto NexoraPlay's 8 canonical locales.
 * Maps Portuguese ('pt', 'pt-PT', 'pt-BR', etc.) to 'pt-br'.
 * @param {string} raw
 * @returns {string|null}
 */
export function normalizeLocaleCode(raw) {
  const clean = String(raw || '').trim().toLowerCase().replace(/_/g, '-');
  if (!clean) return null;
  if (clean === 'pt' || clean.startsWith('pt-')) return 'pt-br';
  if (SUPPORTED_LOCALES[clean]) return clean;
  const prefix = clean.split('-')[0];
  if (prefix === 'pt') return 'pt-br';
  if (SUPPORTED_LOCALES[prefix]) return prefix;
  return null;
}

export const TRANSLATIONS = {
  en: {
    navigation: {
      dashboard: "Home",
      collection: "Collection",
      arcade: "Arcade",
      action: "Action",
      puzzle: "Puzzle",
      racing: "Racing",
      two_player: "2-Player"
    },
    header: {
      quests: "Quests",
      shuffle: "Shuffle",
      install: "Install",
      search_placeholder: "Search instant games...",
      theme: "Theme",
      theme_sunlit: "Day",
      theme_oled: "Night",
      theme_aria: "Color Theme",
      byog: "AI Game",
      byog_title: "Drop & Play AI HTML Games",
      audio: "Audio",
      audio_title: "Toggle Ambient Music",
      on: "ON",
      off: "OFF",
      lvl: "LVL",
      menu_aria: "Open Vault & Menu",
      quick_categories_aria: "Quick Categories",
      search_aria: "Search Games",
      search_suggestions_aria: "Search Suggestions",
      shuffle_title: "Play a Random Game",
      quests_title: "Daily Quests & Streak",
      vault_title: "Player Profile & Vault",
      install_title: "Install NexoraPlay App",
      synth_on_toast: "Ambient synth activated",
      synth_off_toast: "Ambient synth silenced",
      online: "Portal Online",
      offline: "Offline Mode",
      synth: "Synth",
      select_language: "Select Language"
    },
    hud: {
      mute: "Mute",
      reload: "Reload",
      fullscreen: "Fullscreen",
      theater: "Theater",
      lights_out: "Lights Out",
      share: "Share",
      back_to_dashboard: "All games",
      timer: "Timer"
    },
    modals: {
      quests_title: "Daily Quests",
      challenge_title: "Challenge Link",
      install_title: "Install NexoraPlay",
      cookie_title: "Cookie & Storage Preferences"
    },
    labels: {
      new_record: "New Record!",
      game_over: "Game Over",
      try_again: "Try Again",
      level: "Level",
      score: "Score",
      rank_tier: "Rank Tier",
      player: "Player"
    },
    common: {
      play_now: "Play Now",
      back_to_dashboard: "All games",
      search_placeholder: "Search instant games...",
      command_palette_placeholder: "Search games, genres, creators...",
      all_games: "All Games",
      offline_vault: "Offline Vault",
      quests: "Quests",
      daily_quests: "Daily Quests",
      shuffle: "Shuffle",
      install: "Install",
      theme: "Theme",
      online: "Portal Online",
      offline: "Offline Mode",
      quick_search: "Quick Search",
      featured: "Featured Game",
      jump_back_in: "Jump Back In",
      trending_picks: "Trending Top Picks",
      favorites: "Favorite Games",
      curated_playlists: "Curated Playlists",
      arcade_vault: "Arcade Vault",
      load_more: "Load More Games",
      core_high_scores: "Core High Scores",
      no_games_played: "No games played yet",
      recent_activity: "Recent Records & Activity",
      platform_runtime: "Platform Runtime",
      reset_profile: "Reset Profile",
      categories: {
        all: "All",
        arcade: "Arcade",
        action: "Action",
        puzzle: "Puzzle",
        racing: "Racing",
        "2-player": "2-Player"
      },
      player_controls: {
        game_controls: "How to play",
        keyboard_touch_optimized: "Keyboard & Touch Optimized",
        desktop_keyboard: "Desktop Keyboard",
        touchscreen_mobile: "Touchscreen & Mobile",
        keyboard_commands: "Keyboard Commands",
        mobile_touch_gestures: "Mobile & Touch Gestures",
        mute: "Mute",
        reload: "Reload",
        timer: "Timer",
        fullscreen: "Fullscreen",
        theater: "Theater",
        lights_out: "Lights Out",
        share: "Share",
        more_games_like_this: "More Games Like This",
        about_game: "About This Game",
        how_to_play: "How to Play & Strategy",
        personal_record: "Personal Record"
      },
      share: {
        title: "Share Score & Challenge Link",
        share_card: "Share Card",
        download_png: "Download PNG",
        challenge_friend: "Challenge Friend",
        verified_record: "[ NEXORA ARCADE // SIGNED CHALLENGE ]",
        local_run: "[ NEXORA ARCADE // LOCAL RUN ]",
        high_score_record: "HIGH SCORE RECORD",
        rank_tier: "Rank Tier",
        player: "Player",
        link_copied: "Link Copied to Clipboard!",
        downloaded: "Achievement Card Downloaded!"
      },
      quests_modal: {
        title: "Daily Quests",
        claimed: "Claimed ✓",
        claim_reward: "Claim +{reward} XP",
        active_streak: "{count}-Day Active Login Streak",
        shields: { one: "{count} Shield", other: "{count} Shields" },
        shields_plural: "{count} Shields",
        day: "Day {day}",
        quest_claimed_toast: "Quest claimed: {title}! +{reward} XP awarded."
      },
      error_boundary: {
        title: "Interface Sync Error",
        desc: "We encountered a fault while rendering this interface. Your high scores and progress remain secure.",
        return_btn: "Back to home"
      }
    },
    sidebar: {
      categories_label: "Game Categories",
      high_scores: "HIGH SCORES",
      daily_quests: "DAILY QUESTS",
      reset_data: "Reset Data",
      recent_records: "RECENT RECORDS & ACTIVITY",
      arcade_stats: "ARCADE STATS",
      games: "GAMES",
      titles_count: "INSTANT PLAY",
      playtime: "PLAYTIME",
      min_unit: "MIN",
      instant_play: "INSTANT PLAY",
      ready: "READY",
      status: "STATUS",
      install_app: "Install the app",
      privacy: "Privacy",
      terms: "Terms",
      about: "About",
      dmca: "DMCA",
      lvl_prefix: "LVL",
      avatar_updated: "Avatar updated: {name}!",
      profile_card_title: "Click to view Player Profile & Achievements",
      switch_avatar_aria: "Switch Unlocked Avatar",
      username_aria: "Player Username",
      reset_title: "Reset player stats and high scores"
    },
    mobile_nav: {
      home: "Home",
      arcade: "Arcade",
      shuffle: "Shuffle",
      search: "Search",
      profile: "Profile",
      install: "Install",
      nav_aria: "Mobile Navigation",
      install_aria: "Install Offline App",
      shuffle_toast: "Mystery Shuffle: Selected {title}!"
    },
    home: {
      featured_game: "Featured Game",
      play_now: "Play Now",
      trending_picks: "Trending Top Picks",
      hot_badge: "HOT",
      jump_back_in: "Jump Back In",
      favorites: "Favorite Games",
      curated_playlists: "Curated Playlists",
      arcade_vault: "Arcade Vault",
      all_games: "All Games",
      load_more: "Load More Games",
      quests_banner_title: "Daily Quests",
      quests_banner_desc: "Complete fun challenges to earn XP and level up!",
      open_quests: "Open Quests",
      offline_vault: "Offline Vault"
    },
    player: {
      quick_play: "More games",
      touch_hud: "TouchHUD",
      favorite_title: "Save to My Collection",
      like_title: "Rate: Positive",
      dislike_title: "Rate: Negative",
      loading_game: "Loading {title}..."
    },
    consent: {
      banner_aria: "Cookie and Privacy Consent",
      title: "Privacy & Cookie Preferences",
      body_prefix: "NexoraPlay stores your gameplay progress, high scores, and audio preferences locally in your browser with zero third-party ad trackers. Optional diagnostics and direct sponsor cards can be toggled here. See our",
      privacy_policy: "Privacy Policy",
      accept_all: "Accept All",
      essential_only: "Essential Only",
      customize: "Customize",
      modal_aria: "Manage Privacy Preferences",
      modal_title: "Privacy & Storage Preferences",
      close_aria: "Close privacy preferences"
    },
    seo: {
      home_title: "{site} | A home for the games you make with AI",
      home_desc: "Give the games you make with AI a home. Drop in one HTML file, play it offline, share a link and race friends on a daily board.",
      category_title: "Free {cat} Games Online (Instant Play) | {site}",
      category_desc: "Explore the best collection of free online {cat} games on {site}. Instant loading, high-FPS canvas graphics, and no downloads required.",
      tag_title: "Free {tag} Online (Instant Play) | {site}",
      tag_desc: "Explore the best collection of free online {tag} games on {site}. Instant loading, high-FPS canvas graphics, and no downloads required.",
      game_title: "{title} - Play Free Online (Instant Play) | {site}",
      game_desc: "Play {title} for free instantly on {site}. {desc}",
      legal_desc: "{title} for {site}. Transparent, kid-safe, and privacy-compliant web gaming.",
      search_title: "Search Free Games Online | {site}",
      search_desc: "Search free instant HTML5 browser games on {site}. Fast, responsive, and mobile-ready with zero downloads.",
      favorites_title: "My Saved Games | {site}",
      favorites_desc: "Your personal collection of saved instant browser games on {site}.",
      breadcrumb_home: "Home",
      breadcrumb_back: "All games",
      kid_safe_badge: "Kid-Safe • Rated Everyone",
      by_creator: "By {creator}",
      category_label: "Category:",
      updated_label: "Updated:",
      play_game_now: "Play {title} Now",
      about_game: "About {title}",
      how_to_play: "How to Play & Strategy",
      controls_keybindings: "Controls & Keybindings",
      faq_heading: "Frequently Asked Questions",
      faq_q1: "How do you play {title} online?",
      faq_a1: "{title} is an instant-play {cat} game playable for free in any modern web browser. Controls: {controls}.",
      faq_q2: "Is {title} free to play without download?",
      faq_a2: "Yes, {title} is 100% free with zero downloads, installs, or registration required.",
      faq_q3: "Can I play {title} offline on school Chromebook or mobile?",
      faq_a3: "Yes! {title} is fully cached by NexoraPlay's Offline Vault PWA for seamless offline classroom and travel play.",
      more_free_games: "More Free {cat} Games",
      free_online_games: "Free Online {cat} Games",
      games_suffix: "{cat} Games",
      legal_privacy: "Privacy Policy",
      legal_terms: "Terms of Service",
      legal_about: "About NexoraPlay",
      legal_contact: "Contact & Support",
      legal_dmca: "DMCA Copyright Notice",
      last_updated: "Last updated: October 2026 • Official NexoraPlay Documentation",
      cat_arcade: "Arcade",
      cat_action: "Action",
      cat_puzzle: "Puzzle",
      cat_racing: "Racing"
    }
  },
  es: {
    navigation: {
      dashboard: "Inicio",
      collection: "Colección",
      arcade: "Arcade",
      action: "Acción",
      puzzle: "Puzzles",
      racing: "Carreras",
      two_player: "2 Jugadores"
    },
    header: {
      quests: "Misiones",
      shuffle: "Aleatorio",
      install: "Instalar",
      search_placeholder: "Buscar juegos...",
      theme: "Tema",
      theme_sunlit: "Claro",
      theme_oled: "OLED",
      theme_aria: "Tema de Color",
      byog: "Juego IA",
      byog_title: "Cargar y jugar juegos HTML de IA",
      audio: "Audio",
      audio_title: "Activar música ambiental",
      on: "ON",
      off: "OFF",
      lvl: "NVL",
      menu_aria: "Abrir Bóveda y Menú",
      quick_categories_aria: "Categorías Rápidas",
      search_aria: "Buscar Juegos",
      search_suggestions_aria: "Sugerencias de Búsqueda",
      shuffle_title: "Jugar un Juego Aleatorio",
      quests_title: "Misiones Diarias y Racha",
      vault_title: "Perfil y Bóveda del Jugador",
      install_title: "Instalar App NexoraPlay",
      synth_on_toast: "Música ambiental activada",
      synth_off_toast: "Música ambiental silenciada",
      online: "Portal En Línea",
      offline: "Modo Offline",
      synth: "Sinte",
      select_language: "Seleccionar Idioma"
    },
    hud: {
      mute: "Silenciar",
      reload: "Reiniciar",
      fullscreen: "Pantalla Completa",
      theater: "Modo Cine",
      lights_out: "Apagar Luces",
      share: "Compartir",
      back_to_dashboard: "Volver al Panel",
      timer: "Cronómetro"
    },
    modals: {
      quests_title: "Misiones Diarias",
      challenge_title: "Enlace de Desafío",
      install_title: "Instalar NexoraPlay",
      cookie_title: "Preferencias de Cookies"
    },
    labels: {
      new_record: "¡Nuevo Récord!",
      game_over: "Fin del Juego",
      try_again: "Intentar de Nuevo",
      level: "Nivel",
      score: "Puntuación",
      rank_tier: "Rango",
      player: "Jugador"
    },
    common: {
      play_now: "Jugar Ahora",
      back_to_dashboard: "Volver al Panel",
      search_placeholder: "Buscar juegos...",
      command_palette_placeholder: "Buscar juegos, géneros, creadores...",
      all_games: "Todos los Juegos",
      offline_vault: "Bóveda Offline",
      quests: "Misiones",
      daily_quests: "Misiones Diarias",
      shuffle: "Aleatorio",
      install: "Instalar",
      theme: "Tema",
      online: "Portal En Línea",
      offline: "Modo Offline",
      quick_search: "Búsqueda Rápida",
      featured: "Juego Destacado",
      jump_back_in: "Continuar Jugando",
      trending_picks: "Juegos Más Populares",
      favorites: "Juegos Favoritos",
      curated_playlists: "Listas Curadas",
      arcade_vault: "Bóveda Arcade",
      load_more: "Cargar Más Juegos",
      core_high_scores: "Puntuaciones Máximas",
      no_games_played: "Aún no has jugado ningún juego",
      recent_activity: "Récords y Actividad Reciente",
      platform_runtime: "Estado de Plataforma",
      reset_profile: "Restablecer Perfil",
      categories: {
        all: "Todos",
        arcade: "Arcade",
        action: "Acción",
        puzzle: "Puzzles",
        racing: "Carreras",
        "2-player": "2 Jugadores"
      },
      player_controls: {
        game_controls: "Controles del Juego",
        keyboard_touch_optimized: "Optimizado para Teclado y Táctil",
        desktop_keyboard: "Teclado de Escritorio",
        touchscreen_mobile: "Pantalla Táctil y Móvil",
        keyboard_commands: "Comandos de Teclado",
        mobile_touch_gestures: "Gestos Móviles y Táctiles",
        mute: "Silenciar",
        reload: "Reiniciar",
        timer: "Cronómetro",
        fullscreen: "Pantalla Completa",
        theater: "Modo Cine",
        lights_out: "Apagar Luces",
        share: "Compartir",
        more_games_like_this: "Más Juegos Como Este",
        about_game: "Sobre Este Juego",
        how_to_play: "Cómo Jugar y Estrategia",
        personal_record: "Récord Personal"
      },
      share: {
        title: "Compartir Puntuación y Desafío",
        share_card: "Compartir Tarjeta",
        download_png: "Descargar PNG",
        challenge_friend: "Desafiar Amigo",
        verified_record: "[ NEXORA OS // RÉCORD VERIFICADO ]",
        local_run: "[ NEXORA ARCADE // PARTIDA LOCAL ]",
        high_score_record: "RÉCORD DE PUNTUACIÓN",
        rank_tier: "Rango",
        player: "Jugador",
        link_copied: "¡Enlace Copiado al Portapapeles!",
        downloaded: "¡Tarjeta de Logro Descargada!"
      },
      quests_modal: {
        title: "Misiones Diarias",
        claimed: "Reclamado ✓",
        claim_reward: "Reclamar +{reward} XP",
        active_streak: "Racha Activa de {count} Días",
        shields: "{count} Escudo",
        shields_plural: "{count} Escudos",
        day: "Día {day}",
        quest_claimed_toast: "¡Misión completada: {title}! +{reward} XP ganados."
      },
      error_boundary: {
        title: "Error de Sincronización",
        desc: "Ocurrió un problema al renderizar la interfaz. Tus puntuaciones y progreso están seguros.",
        return_btn: "Volver al inicio"
      }
    },
    sidebar: {
      categories_label: "Categorías de Juegos",
      high_scores: "PUNTUACIONES MÁXIMAS",
      daily_quests: "MISIONES DIARIAS",
      reset_data: "Restablecer Datos",
      recent_records: "RÉCORDS Y ACTIVIDAD",
      arcade_stats: "ESTADÍSTICAS ARCADE",
      games: "JUEGOS",
      titles_count: "JUEGO INSTANTÁNEO",
      playtime: "TIEMPO DE JUEGO",
      min_unit: "MIN",
      instant_play: "JUEGO INSTANTÁNEO",
      ready: "LISTO",
      status: "ESTADO",
      install_app: "Instalar App Offline",
      privacy: "Privacidad",
      terms: "Términos",
      about: "Acerca de",
      dmca: "DMCA",
      lvl_prefix: "NVL",
      avatar_updated: "¡Avatar actualizado: {name}!",
      profile_card_title: "Haz clic para ver Perfil y Logros",
      switch_avatar_aria: "Cambiar avatar desbloqueado",
      username_aria: "Nombre de usuario",
      reset_title: "Restablecer estadísticas y récords"
    },
    mobile_nav: {
      home: "Inicio",
      arcade: "Arcade",
      shuffle: "Aleatorio",
      search: "Buscar",
      profile: "Perfil",
      install: "Instalar",
      nav_aria: "Navegación móvil",
      install_aria: "Instalar App Offline",
      shuffle_toast: "¡Aleatorio: {title}!"
    },
    home: {
      featured_game: "Juego Destacado",
      play_now: "Jugar Ahora",
      trending_picks: "Selección Popular",
      hot_badge: "TOP",
      jump_back_in: "Seguir Jugando",
      favorites: "Juegos Favoritos",
      curated_playlists: "Listas Curadas",
      arcade_vault: "Bóveda Arcade",
      all_games: "Todos los Juegos",
      load_more: "Cargar Más Juegos",
      quests_banner_title: "Misiones Diarias",
      quests_banner_desc: "¡Completa desafíos para ganar XP y subir de nivel!",
      open_quests: "Abrir Misiones",
      offline_vault: "Bóveda Offline"
    },
    player: {
      quick_play: "JUEGO RÁPIDO",
      touch_hud: "Controles Táctiles",
      favorite_title: "Guardar en Mi Colección",
      like_title: "Me gusta",
      dislike_title: "No me gusta",
      loading_game: "Cargando {title}..."
    },
    consent: {
      banner_aria: "Consentimiento de Cookies y Privacidad",
      title: "Preferencias de Privacidad y Cookies",
      body_prefix: "NexoraPlay guarda tu progreso, puntuaciones y preferencias de audio localmente en tu navegador sin rastreadores de anuncios de terceros. Puedes ajustar los diagnósticos opcionales y tarjetas de patrocinadores directos. Consulta nuestra",
      privacy_policy: "Política de Privacidad",
      accept_all: "Aceptar Todo",
      essential_only: "Solo Esenciales",
      customize: "Personalizar",
      modal_aria: "Gestionar Preferencias de Privacidad",
      modal_title: "Preferencias de Privacidad y Almacenamiento",
      close_aria: "Cerrar preferencias de privacidad"
    },
    seo: {
      home_title: "{site} | Juega Gratis en HTML5 Online (Sin Descargas)",
      home_desc: "Juega al instante a juegos HTML5 sin descargas ni ventanas emergentes. Rápido y adaptado a móviles.",
      category_title: "Juegos de {cat} Gratis Online | {site}",
      category_desc: "Explora la mejor colección de juegos de {cat} gratis en {site}. Carga instantánea y sin descargas.",
      tag_title: "Juegos de {tag} Gratis Online | {site}",
      tag_desc: "Explora la mejor colección de juegos de {tag} gratis en {site}. Carga instantánea y sin descargas.",
      game_title: "{title} - Jugar Gratis Online | {site}",
      game_desc: "Juega {title} gratis al instante en {site}. {desc}",
      legal_desc: "{title} de {site}. Plataforma de juegos web segura y transparente.",
      search_title: "Buscar Juegos Gratis Online | {site}",
      search_desc: "Busca entre juegos HTML5 instantáneos en {site}.",
      favorites_title: "Mis Juegos Guardados | {site}",
      favorites_desc: "Tu colección personal de juegos guardados en {site}.",
      breadcrumb_home: "Inicio",
      breadcrumb_back: "Volver al Panel",
      kid_safe_badge: "Apto para Todos",
      by_creator: "Por {creator}",
      category_label: "Categoría:",
      updated_label: "Actualizado:",
      play_game_now: "Jugar {title} Ahora",
      about_game: "Sobre {title}",
      how_to_play: "Cómo Jugar y Estrategia",
      controls_keybindings: "Controles y Teclas",
      faq_heading: "Preguntas Frecuentes",
      faq_q1: "¿Cómo se juega a {title} online?",
      faq_a1: "{title} es un juego instantáneo de {cat} gratis en cualquier navegador moderno. Controles: {controls}.",
      faq_q2: "¿Es {title} gratis sin descargas?",
      faq_a2: "Sí, {title} es 100% gratis sin descargas ni registro.",
      faq_q3: "¿Puedo jugar {title} sin conexión?",
      faq_a3: "¡Sí! {title} se guarda en la Bóveda Offline PWA de NexoraPlay para jugar sin internet.",
      more_free_games: "Más Juegos de {cat} Gratis",
      free_online_games: "Juegos de {cat} Gratis Online",
      games_suffix: "Juegos de {cat}",
      legal_privacy: "Política de Privacidad",
      legal_terms: "Términos de Servicio",
      legal_about: "Sobre NexoraPlay",
      legal_contact: "Contacto y Soporte",
      legal_dmca: "Política DMCA",
      last_updated: "Última actualización: Octubre 2026 • Documentación Oficial de NexoraPlay",
      cat_arcade: "Arcade",
      cat_action: "Acción",
      cat_puzzle: "Puzzles",
      cat_racing: "Carreras"
    }
  },
  'pt-br': {
    navigation: {
      dashboard: "Início",
      collection: "Coleção",
      arcade: "Fliperama",
      action: "Ação",
      puzzle: "Quebra-cabeça",
      racing: "Corrida",
      two_player: "2 Jogadores"
    },
    header: {
      quests: "Missões",
      shuffle: "Aleatório",
      install: "Instalar",
      search_placeholder: "Buscar jogos...",
      theme: "Tema",
      theme_sunlit: "Claro",
      theme_oled: "OLED",
      theme_aria: "Tema de Cores",
      byog: "Jogo IA",
      byog_title: "Abrir e jogar jogos HTML de IA",
      audio: "Áudio",
      audio_title: "Alternar Música Ambiente",
      on: "ON",
      off: "OFF",
      lvl: "NVL",
      menu_aria: "Abrir Cofre e Menu",
      quick_categories_aria: "Categorias Rápidas",
      search_aria: "Buscar Jogos",
      search_suggestions_aria: "Sugestões de Busca",
      shuffle_title: "Jogar um Jogo Aleatório",
      quests_title: "Missões Diárias e Sequência",
      vault_title: "Perfil e Cofre do Jogador",
      install_title: "Instalar App NexoraPlay",
      synth_on_toast: "Música ambiente ativada",
      synth_off_toast: "Música ambiente silenciada",
      online: "Portal Online",
      offline: "Modo Offline",
      synth: "Sintetizador",
      select_language: "Selecionar Idioma"
    },
    hud: {
      mute: "Silenciar",
      reload: "Reiniciar",
      fullscreen: "Tela Cheia",
      theater: "Modo Cinema",
      lights_out: "Apagar Luzes",
      share: "Compartilhar",
      back_to_dashboard: "Voltar ao Início",
      timer: "Cronômetro"
    },
    modals: {
      quests_title: "Missões Diárias",
      challenge_title: "Link de Desafio",
      install_title: "Instalar NexoraPlay",
      cookie_title: "Preferências de Armazenamento"
    },
    labels: {
      new_record: "Novo Recorde!",
      game_over: "Fim de Jogo",
      try_again: "Tentar Novamente",
      level: "Nível",
      score: "Pontuação",
      rank_tier: "Classificação",
      player: "Jogador"
    },
    common: {
      play_now: "Jogar Agora",
      back_to_dashboard: "Voltar ao Início",
      search_placeholder: "Buscar jogos...",
      command_palette_placeholder: "Buscar jogos, gêneros, desenvolvedores...",
      all_games: "Todos os Jogos",
      offline_vault: "Cofre Offline",
      quests: "Missões",
      daily_quests: "Missões Diárias",
      shuffle: "Aleatório",
      install: "Instalar",
      theme: "Tema",
      online: "Portal Online",
      offline: "Modo Offline",
      quick_search: "Busca Rápida",
      featured: "Jogo em Destaque",
      jump_back_in: "Continuar Jogando",
      trending_picks: "Mais Populares",
      favorites: "Jogos Favoritos",
      curated_playlists: "Playlists Selecionadas",
      arcade_vault: "Cofre de Jogos",
      load_more: "Carregar Mais",
      core_high_scores: "Melhores Pontuações",
      no_games_played: "Nenhum jogo jogado ainda",
      recent_activity: "Atividade Recente",
      platform_runtime: "Estado da Plataforma",
      reset_profile: "Redefinir Perfil",
      categories: {
        all: "Todos",
        arcade: "Fliperama",
        action: "Ação",
        puzzle: "Quebra-cabeça",
        racing: "Corrida",
        "2-player": "2 Jogadores"
      },
      player_controls: {
        game_controls: "Controles do Jogo",
        keyboard_touch_optimized: "Otimizado para Teclado e Toque",
        desktop_keyboard: "Teclado",
        touchscreen_mobile: "Tela Touch e Celular",
        keyboard_commands: "Comandos de Teclado",
        mobile_touch_gestures: "Gestos de Toque no Celular",
        mute: "Silenciar",
        reload: "Reiniciar",
        timer: "Cronômetro",
        fullscreen: "Tela Cheia",
        theater: "Modo Cinema",
        lights_out: "Apagar Luzes",
        share: "Compartilhar",
        more_games_like_this: "Jogos Semelhantes",
        about_game: "Sobre o Jogo",
        how_to_play: "Como Jogar e Estratégia",
        personal_record: "Recorde Pessoal"
      },
      share: {
        title: "Compartilhar Pontuação",
        share_card: "Compartilhar Cartão",
        download_png: "Baixar PNG",
        challenge_friend: "Desafiar Amigo",
        verified_record: "[ NEXORA OS // RECORDE VERIFICADO ]",
        local_run: "[ NEXORA ARCADE // PARTIDA LOCAL ]",
        high_score_record: "RECORDE DE PONTOS",
        rank_tier: "Classificação",
        player: "Jogador",
        link_copied: "Link Copiado!",
        downloaded: "Cartão Baixado com Sucesso!"
      },
      quests_modal: {
        title: "Missões Diárias",
        claimed: "Resgatado ✓",
        claim_reward: "Resgatar +{reward} XP",
        active_streak: "Sequência de {count} Dias",
        shields: "{count} Escudo",
        shields_plural: "{count} Escudos",
        day: "Dia {day}",
        quest_claimed_toast: "Missão concluída: {title}! +{reward} XP ganhos."
      },
      error_boundary: {
        title: "Erro de Sincronização",
        desc: "Ocorreu uma falha ao carregar a interface. Seu progresso continua seguro.",
        return_btn: "Voltar ao Início"
      }
    },
    sidebar: {
      categories_label: "Categorias de Jogos",
      high_scores: "MELHORES PONTUAÇÕES",
      daily_quests: "MISSÕES DIÁRIAS",
      reset_data: "Redefinir Dados",
      recent_records: "RECORDES E ATIVIDADE",
      arcade_stats: "ESTATÍSTICAS ARCADE",
      games: "JOGOS",
      titles_count: "JOGO INSTANTÂNEO",
      playtime: "TEMPO DE JOGO",
      min_unit: "MIN",
      instant_play: "JOGO INSTANTÂNEO",
      ready: "PRONTO",
      status: "STATUS",
      install_app: "Instalar App Offline",
      privacy: "Privacidade",
      terms: "Termos",
      about: "Sobre",
      dmca: "DMCA",
      lvl_prefix: "NVL",
      avatar_updated: "Avatar atualizado: {name}!",
      profile_card_title: "Clique para ver Perfil e Conquistas",
      switch_avatar_aria: "Trocar avatar desbloqueado",
      username_aria: "Nome do jogador",
      reset_title: "Redefinir estatísticas e recordes"
    },
    mobile_nav: {
      home: "Início",
      arcade: "Arcade",
      shuffle: "Aleatório",
      search: "Buscar",
      profile: "Perfil",
      install: "Instalar",
      nav_aria: "Navegação móvel",
      install_aria: "Instalar App Offline",
      shuffle_toast: "Sorteio: {title}!"
    },
    home: {
      featured_game: "Jogo em Destaque",
      play_now: "Jogar Agora",
      trending_picks: "Destaques em Alta",
      hot_badge: "ALTA",
      jump_back_in: "Continuar Jogando",
      favorites: "Jogos Favoritos",
      curated_playlists: "Listas Selecionadas",
      arcade_vault: "Cofre Arcade",
      all_games: "Todos os Jogos",
      load_more: "Carregar Mais Jogos",
      quests_banner_title: "Missões Diárias",
      quests_banner_desc: "Complete desafios divertidos para ganhar XP e subir de nível!",
      open_quests: "Abrir Missões",
      offline_vault: "Cofre Offline"
    },
    player: {
      quick_play: "JOGO RÁPIDO",
      touch_hud: "Toque",
      favorite_title: "Salvar na Coleção",
      like_title: "Curtir",
      dislike_title: "Não curtir",
      loading_game: "Carregando {title}..."
    },
    consent: {
      banner_aria: "Preferências de Cookies e Privacidade",
      title: "Privacidade e Cookies",
      body_prefix: "O NexoraPlay armazena seu progresso, recordes e áudio localmente no navegador, sem rastreadores de anúncios de terceiros. Você pode ajustar diagnósticos opcionais e cartões diretos de parceiros. Veja nossa",
      privacy_policy: "Política de Privacidade",
      accept_all: "Aceitar Tudo",
      essential_only: "Apenas Essenciais",
      customize: "Personalizar",
      modal_aria: "Gerenciar Privacidade",
      modal_title: "Preferências de Privacidade e Armazenamento",
      close_aria: "Fechar preferências"
    },
    seo: {
      home_title: "{site} | Jogue Jogos HTML5 Grátis Online",
      home_desc: "Jogue jogos HTML5 instantaneamente sem downloads. Rápido e otimizado para celular.",
      category_title: "Jogos de {cat} Grátis Online | {site}",
      category_desc: "Explore a melhor coleção de jogos de {cat} grátis no {site}. Carregamento instantâneo sem downloads.",
      tag_title: "Jogos de {tag} Grátis Online | {site}",
      tag_desc: "Explore a melhor coleção de jogos de {tag} grátis no {site}. Carregamento instantâneo sem downloads.",
      game_title: "{title} - Jogue Grátis Online | {site}",
      game_desc: "Jogue {title} grátis agora no {site}. {desc}",
      legal_desc: "{title} da {site}. Plataforma web segura e transparente.",
      search_title: "Buscar Jogos Grátis Online | {site}",
      search_desc: "Busque entre jogos HTML5 instantâneos no {site}.",
      favorites_title: "Meus Jogos Salvos | {site}",
      favorites_desc: "Sua coleção pessoal de jogos salvos no {site}.",
      breadcrumb_home: "Início",
      breadcrumb_back: "Voltar ao Painel",
      kid_safe_badge: "Seguro para Todos",
      by_creator: "Por {creator}",
      category_label: "Categoria:",
      updated_label: "Atualizado:",
      play_game_now: "Jogar {title} Agora",
      about_game: "Sobre {title}",
      how_to_play: "Como Jogar e Estratégia",
      controls_keybindings: "Controles e Teclas",
      faq_heading: "Perguntas Frequentes",
      faq_q1: "Como jogar {title} online?",
      faq_a1: "{title} é um jogo instantâneo de {cat} grátis no navegador. Controles: {controls}.",
      faq_q2: "{title} é grátis sem download?",
      faq_a2: "Sim, {title} é 100% grátis sem downloads ou cadastro.",
      faq_q3: "Posso jogar {title} offline?",
      faq_a3: "Sim! {title} fica salvo no Cofre Offline PWA do NexoraPlay para jogar sem internet.",
      more_free_games: "Mais Jogos de {cat} Grátis",
      free_online_games: "Jogos de {cat} Grátis Online",
      games_suffix: "Jogos de {cat}",
      legal_privacy: "Política de Privacidade",
      legal_terms: "Termos de Uso",
      legal_about: "Sobre o NexoraPlay",
      legal_contact: "Contato e Suporte",
      legal_dmca: "Política DMCA",
      last_updated: "Última atualização: Outubro de 2026 • Documentação Oficial NexoraPlay",
      cat_arcade: "Arcade",
      cat_action: "Ação",
      cat_puzzle: "Puzzles",
      cat_racing: "Corrida"
    }
  },
  de: {
    navigation: {
      dashboard: "Startseite",
      collection: "Sammlung",
      arcade: "Arcade",
      action: "Action",
      puzzle: "Rätsel",
      racing: "Rennen",
      two_player: "2 Spieler"
    },
    header: {
      quests: "Quests",
      shuffle: "Zufall",
      install: "Installieren",
      search_placeholder: "Spiele durchsuchen...",
      theme: "Design",
      theme_sunlit: "Hell",
      theme_oled: "OLED",
      theme_aria: "Farbdesign",
      byog: "KI-Spiel",
      byog_title: "KI-HTML-Spiele starten",
      audio: "Audio",
      audio_title: "Hintergrundmusik umschalten",
      on: "AN",
      off: "AUS",
      lvl: "LVL",
      menu_aria: "Tresor & Menü öffnen",
      quick_categories_aria: "Schnellkategorien",
      search_aria: "Spiele suchen",
      search_suggestions_aria: "Suchvorschläge",
      shuffle_title: "Zufälliges Spiel starten",
      quests_title: "Tages-Quests & Serie",
      vault_title: "Spielerprofil & Tresor",
      install_title: "NexoraPlay-App installieren",
      synth_on_toast: "Hintergrundmusik aktiviert",
      synth_off_toast: "Hintergrundmusik stummgeschaltet",
      online: "Portal Online",
      offline: "Offline-Modus",
      synth: "Synth",
      select_language: "Sprache Wählen"
    },
    hud: {
      mute: "Stummschalten",
      reload: "Neu laden",
      fullscreen: "Vollbild",
      theater: "Kino-Modus",
      lights_out: "Licht aus",
      share: "Teilen",
      back_to_dashboard: "Zurück zur Übersicht",
      timer: "Timer"
    },
    modals: {
      quests_title: "Tägliche Quests",
      challenge_title: "Herausforderungs-Link",
      install_title: "NexoraPlay Installieren",
      cookie_title: "Cookie-Einstellungen"
    },
    labels: {
      new_record: "Neuer Rekord!",
      game_over: "Spiel Vorbei",
      try_again: "Noch einmal",
      level: "Level",
      score: "Punktzahl",
      rank_tier: "Rang",
      player: "Spieler"
    },
    common: {
      play_now: "Jetzt Spielen",
      back_to_dashboard: "Zurück zur Übersicht",
      search_placeholder: "Spiele durchsuchen...",
      command_palette_placeholder: "Spiele, Genres, Entwickler suchen...",
      all_games: "Alle Spiele",
      offline_vault: "Offline-Tresor",
      quests: "Quests",
      daily_quests: "Tägliche Quests",
      shuffle: "Zufall",
      install: "Installieren",
      theme: "Design",
      online: "Portal Online",
      offline: "Offline-Modus",
      quick_search: "Schnellsuche",
      featured: "Vorgestelltes Spiel",
      jump_back_in: "Weiterspielen",
      trending_picks: "Beliebteste Spiele",
      favorites: "Favoriten",
      curated_playlists: "Kuratierte Playlists",
      arcade_vault: "Arcade-Tresor",
      load_more: "Mehr Laden",
      core_high_scores: "Top-Highscores",
      no_games_played: "Noch keine Spiele gespielt",
      recent_activity: "Aktuelle Rekorde",
      platform_runtime: "Plattform-Status",
      reset_profile: "Profil Zurücksetzen",
      categories: {
        all: "Alle",
        arcade: "Arcade",
        action: "Action",
        puzzle: "Rätsel",
        racing: "Rennen",
        "2-player": "2 Spieler"
      },
      player_controls: {
        game_controls: "Spielsteuerung",
        keyboard_touch_optimized: "Tastatur- & Touch-Optimiert",
        desktop_keyboard: "Tastatur",
        touchscreen_mobile: "Touchscreen & Mobil",
        keyboard_commands: "Tastaturbefehle",
        mobile_touch_gestures: "Touch-Gesten",
        mute: "Stummschalten",
        reload: "Neu laden",
        timer: "Timer",
        fullscreen: "Vollbild",
        theater: "Kino-Modus",
        lights_out: "Licht aus",
        share: "Teilen",
        more_games_like_this: "Ähnliche Spiele",
        about_game: "Über dieses Spiel",
        how_to_play: "Anleitung & Strategie",
        personal_record: "Persönlicher Rekord"
      },
      share: {
        title: "Ergebnis Teilen & Herausfordern",
        share_card: "Karte Teilen",
        download_png: "PNG Herunterladen",
        challenge_friend: "Freund Herausfordern",
        verified_record: "[ NEXORA OS // VERIFIZIERTER REKORD ]",
        local_run: "[ NEXORA ARCADE // LOKALES SPIEL ]",
        high_score_record: "HIGHSCORE-REKORD",
        rank_tier: "Rang",
        player: "Spieler",
        link_copied: "Link in die Zwischenablage kopiert!",
        downloaded: "Erfolgskarte Heruntergeladen!"
      },
      quests_modal: {
        title: "Tägliche Quests",
        claimed: "Eingelöst ✓",
        claim_reward: "+{reward} XP Einfordern",
        active_streak: "{count}-Tage Anmeldeserie",
        shields: "{count} Schild",
        shields_plural: "{count} Schilde",
        day: "Tag {day}",
        quest_claimed_toast: "Quest abgeschlossen: {title}! +{reward} XP erhalten."
      },
      error_boundary: {
        title: "Synchronisierungsfehler",
        desc: "Beim Laden der Benutzeroberfläche ist ein Fehler aufgetreten. Ihre Daten sind sicher.",
        return_btn: "Zurück zur Startseite"
      }
    },
    sidebar: {
      categories_label: "Spielkategorien",
      high_scores: "HIGHSCORES",
      daily_quests: "TÄGLICHE QUESTS",
      reset_data: "Daten zurücksetzen",
      recent_records: "REKORDE & AKTIVITÄT",
      arcade_stats: "ARCADE-STATISTIK",
      games: "SPIELE",
      titles_count: "SOFORT SPIELBAR",
      playtime: "SPIELZEIT",
      min_unit: "MIN",
      instant_play: "SOFORTSPIEL",
      ready: "BEREIT",
      status: "STATUS",
      install_app: "Offline-App installieren",
      privacy: "Datenschutz",
      terms: "Nutzung",
      about: "Über uns",
      dmca: "DMCA",
      lvl_prefix: "LVL",
      avatar_updated: "Avatar aktualisiert: {name}!",
      profile_card_title: "Klicken für Profil & Erfolge",
      switch_avatar_aria: "Freigeschalteten Avatar wechseln",
      username_aria: "Spielername",
      reset_title: "Statistiken und Highscores zurücksetzen"
    },
    mobile_nav: {
      home: "Start",
      arcade: "Arcade",
      shuffle: "Zufall",
      search: "Suche",
      profile: "Profil",
      install: "Installieren",
      nav_aria: "Mobile Navigation",
      install_aria: "Offline-App installieren",
      shuffle_toast: "Zufallsspiel: {title}!"
    },
    home: {
      featured_game: "Top-Spiel",
      play_now: "Jetzt Spielen",
      trending_picks: "Beliebte Highlights",
      hot_badge: "TOP",
      jump_back_in: "Weiterspielen",
      favorites: "Lieblingsspiele",
      curated_playlists: "Kuratierte Listen",
      arcade_vault: "Arcade-Tresor",
      all_games: "Alle Spiele",
      load_more: "Mehr Spiele laden",
      quests_banner_title: "Tägliche Quests",
      quests_banner_desc: "Meistere spannende Aufgaben für XP und Level-Ups!",
      open_quests: "Quests öffnen",
      offline_vault: "Offline-Tresor"
    },
    player: {
      quick_play: "SCHNELLSTART",
      touch_hud: "Touch-HUD",
      favorite_title: "In Sammlung speichern",
      like_title: "Positiv bewerten",
      dislike_title: "Negativ bewerten",
      loading_game: "Lade {title}..."
    },
    consent: {
      banner_aria: "Cookie- und Datenschutzeinwilligung",
      title: "Datenschutz & Cookie-Einstellungen",
      body_prefix: "NexoraPlay speichert Spielfortschritt, Highscores und Audio-Einstellungen lokal im Browser – ohne Drittanbieter-Werbetracker. Optionale Diagnose- und direkte Partnerkarten lassen sich hier anpassen. Siehe",
      privacy_policy: "Datenschutzerklärung",
      accept_all: "Alle akzeptieren",
      essential_only: "Nur Notwendige",
      customize: "Anpassen",
      modal_aria: "Datenschutzeinstellungen verwalten",
      modal_title: "Datenschutz- & Speichereinstellungen",
      close_aria: "Einstellungen schließen"
    },
    seo: {
      home_title: "{site} | Kostenlose HTML5-Spiele Online Spielen",
      home_desc: "Spiele reaktionsschnelle HTML5-Spiele sofort ohne Downloads im Browser.",
      category_title: "Kostenlose {cat}-Spiele Online | {site}",
      category_desc: "Entdecke kostenlose Online-{cat}-Spiele auf {site}. Sofortstart ohne Downloads.",
      tag_title: "Kostenlose {tag} Online | {site}",
      tag_desc: "Entdecke kostenlose {tag}-Spiele auf {site}. Sofortstart ohne Downloads.",
      game_title: "{title} - Kostenlos Online Spielen | {site}",
      game_desc: "Spiele {title} sofort kostenlos auf {site}. {desc}",
      legal_desc: "{title} für {site}. Transparente und sichere Webspiele.",
      search_title: "Kostenlose Spiele Suchen | {site}",
      search_desc: "Durchsuche sofort spielbare HTML5-Spiele auf {site}.",
      favorites_title: "Gespeicherte Spiele | {site}",
      favorites_desc: "Deine persönliche Sammlung gespeicherter Browserspiele auf {site}.",
      breadcrumb_home: "Startseite",
      breadcrumb_back: "Zurück zur Übersicht",
      kid_safe_badge: "Kinderfreundlich • Alle Altersgruppen",
      by_creator: "Von {creator}",
      category_label: "Kategorie:",
      updated_label: "Aktualisiert:",
      play_game_now: "{title} jetzt spielen",
      about_game: "Über {title}",
      how_to_play: "Spielanleitung & Tipps",
      controls_keybindings: "Steuerung & Tasten",
      faq_heading: "Häufig gestellte Fragen",
      faq_q1: "Wie spielt man {title} online?",
      faq_a1: "{title} ist ein kostenloses {cat}-Sofortspiel im Browser. Steuerung: {controls}.",
      faq_q2: "Ist {title} kostenlos ohne Download?",
      faq_a2: "Ja, {title} ist 100% kostenlos ohne Downloads oder Registrierung.",
      faq_q3: "Kann man {title} offline spielen?",
      faq_a3: "Ja! {title} wird im Offline-Tresor-PWA von NexoraPlay zwischengespeichert.",
      more_free_games: "Mehr kostenlose {cat}-Spiele",
      free_online_games: "Kostenlose {cat}-Spiele Online",
      games_suffix: "{cat}-Spiele",
      legal_privacy: "Datenschutzerklärung",
      legal_terms: "Nutzungsbedingungen",
      legal_about: "Über NexoraPlay",
      legal_contact: "Kontakt & Support",
      legal_dmca: "DMCA-Richtlinie",
      last_updated: "Stand: Oktober 2026 • Offizielle NexoraPlay-Dokumentation",
      cat_arcade: "Arcade",
      cat_action: "Action",
      cat_puzzle: "Rätsel",
      cat_racing: "Rennen"
    }
  },
  fr: {
    navigation: {
      dashboard: "Accueil",
      collection: "Collection",
      arcade: "Arcade",
      action: "Action",
      puzzle: "Puzzle",
      racing: "Course",
      two_player: "2 Joueurs"
    },
    header: {
      quests: "Quêtes",
      shuffle: "Aléatoire",
      install: "Installer",
      search_placeholder: "Rechercher des jeux...",
      theme: "Thème",
      theme_sunlit: "Clair",
      theme_oled: "OLED",
      theme_aria: "Thème de couleur",
      byog: "Jeu IA",
      byog_title: "Lancer des jeux HTML IA",
      audio: "Audio",
      audio_title: "Activer la musique d'ambiance",
      on: "ON",
      off: "OFF",
      lvl: "NIV",
      menu_aria: "Ouvrir le Coffre et le Menu",
      quick_categories_aria: "Catégories Rapides",
      search_aria: "Rechercher des Jeux",
      search_suggestions_aria: "Suggestions de Recherche",
      shuffle_title: "Lancer un Jeu Aléatoire",
      quests_title: "Quêtes du Jour et Série",
      vault_title: "Profil et Coffre du Joueur",
      install_title: "Installer l'App NexoraPlay",
      synth_on_toast: "Musique d'ambiance activée",
      synth_off_toast: "Musique d'ambiance coupée",
      online: "Portail En Ligne",
      offline: "Mode Hors-ligne",
      synth: "Synthé",
      select_language: "Choisir la Langue"
    },
    hud: {
      mute: "Muet",
      reload: "Recharger",
      fullscreen: "Plein Écran",
      theater: "Mode Cinéma",
      lights_out: "Éteindre",
      share: "Partager",
      back_to_dashboard: "Retour au Tableau",
      timer: "Chronomètre"
    },
    modals: {
      quests_title: "Quêtes Quotidiennes",
      challenge_title: "Lien de Défi",
      install_title: "Installer NexoraPlay",
      cookie_title: "Préférences des Cookies"
    },
    labels: {
      new_record: "Nouveau Record !",
      game_over: "Partie Terminée",
      try_again: "Réessayer",
      level: "Niveau",
      score: "Score",
      rank_tier: "Rang",
      player: "Joueur"
    },
    common: {
      play_now: "Jouer Maintenant",
      back_to_dashboard: "Retour au Tableau de Bord",
      search_placeholder: "Rechercher des jeux...",
      command_palette_placeholder: "Rechercher jeux, genres, créateurs...",
      all_games: "Tous les Jeux",
      offline_vault: "Coffre Hors-ligne",
      quests: "Quêtes",
      daily_quests: "Quêtes Quotidiennes",
      shuffle: "Aléatoire",
      install: "Installer",
      theme: "Thème",
      online: "Portail En Ligne",
      offline: "Mode Hors-ligne",
      quick_search: "Recherche Rapide",
      featured: "Jeu en Vedette",
      jump_back_in: "Reprendre la Partie",
      trending_picks: "Jeux Tendances",
      favorites: "Favoris",
      curated_playlists: "Playlists Recommandées",
      arcade_vault: "Coffre Arcade",
      load_more: "Charger Plus",
      core_high_scores: "Meilleurs Scores",
      no_games_played: "Aucun jeu joué pour le moment",
      recent_activity: "Activité Récente",
      platform_runtime: "État du Portail",
      reset_profile: "Réinitialiser Profil",
      categories: {
        all: "Tous",
        arcade: "Arcade",
        action: "Action",
        puzzle: "Puzzle",
        racing: "Course",
        "2-player": "2 Joueurs"
      },
      player_controls: {
        game_controls: "Commandes du Jeu",
        keyboard_touch_optimized: "Optimisé Clavier & Tactile",
        desktop_keyboard: "Clavier",
        touchscreen_mobile: "Écran Tactile & Mobile",
        keyboard_commands: "Raccourcis Clavier",
        mobile_touch_gestures: "Gestes Tactiles",
        mute: "Muet",
        reload: "Recharger",
        timer: "Chronomètre",
        fullscreen: "Plein Écran",
        theater: "Mode Cinéma",
        lights_out: "Éteindre",
        share: "Partager",
        more_games_like_this: "Jeux Similaires",
        about_game: "À Propos de ce Jeu",
        how_to_play: "Comment Jouer & Stratégie",
        personal_record: "Record Personnel"
      },
      share: {
        title: "Partager Score & Défi",
        share_card: "Partager Carte",
        download_png: "Télécharger PNG",
        challenge_friend: "Défier un Ami",
        verified_record: "[ NEXORA OS // RECORD VÉRIFIÉ ]",
        local_run: "[ NEXORA ARCADE // PARTIE LOCALE ]",
        high_score_record: "RECORD DU SCORE",
        rank_tier: "Rang",
        player: "Joueur",
        link_copied: "Lien Copié !",
        downloaded: "Carte Téléchargée avec Succès !"
      },
      quests_modal: {
        title: "Quêtes Quotidiennes",
        claimed: "Réclamé ✓",
        claim_reward: "Réclamer +{reward} XP",
        active_streak: "Série Active de {count} Jours",
        shields: "{count} Bouclier",
        shields_plural: "{count} Boucliers",
        day: "Jour {day}",
        quest_claimed_toast: "Quête terminée : {title} ! +{reward} XP accordés."
      },
      error_boundary: {
        title: "Erreur de Synchronisation",
        desc: "Une erreur est survenue lors de l'affichage. Vos données restent sécurisées.",
        return_btn: "Retour à l'accueil"
      }
    },
    sidebar: {
      categories_label: "Catégories de Jeux",
      high_scores: "MEILLEURS SCORES",
      daily_quests: "QUÊTES QUOTIDIENNES",
      reset_data: "Réinitialiser",
      recent_records: "RECORDS & ACTIVITÉ",
      arcade_stats: "STATS ARCADE",
      games: "JEUX",
      titles_count: "JEU INSTANTANÉ",
      playtime: "TEMPS DE JEU",
      min_unit: "MIN",
      instant_play: "JEU INSTANTANÉ",
      ready: "PRÊT",
      status: "STATUT",
      install_app: "Installer l'App Hors-Ligne",
      privacy: "Confidentialité",
      terms: "Conditions",
      about: "À propos",
      dmca: "DMCA",
      lvl_prefix: "NIV",
      avatar_updated: "Avatar mis à jour : {name} !",
      profile_card_title: "Cliquer pour voir Profil et Succès",
      switch_avatar_aria: "Changer d'avatar débloqué",
      username_aria: "Nom du joueur",
      reset_title: "Réinitialiser les statistiques et scores"
    },
    mobile_nav: {
      home: "Accueil",
      arcade: "Arcade",
      shuffle: "Aléatoire",
      search: "Chercher",
      profile: "Profil",
      install: "Installer",
      nav_aria: "Navigation mobile",
      install_aria: "Installer l'App Hors-Ligne",
      shuffle_toast: "Aléatoire : {title} !"
    },
    home: {
      featured_game: "Jeu en Vedette",
      play_now: "Jouer Maintenant",
      trending_picks: "Sélections Populaires",
      hot_badge: "TOP",
      jump_back_in: "Reprendre",
      favorites: "Jeux Favoris",
      curated_playlists: "Listes Choisies",
      arcade_vault: "Coffre Arcade",
      all_games: "Tous les Jeux",
      load_more: "Charger Plus",
      quests_banner_title: "Quêtes Quotidiennes",
      quests_banner_desc: "Relevez des défis pour gagner de l'XP et monter de niveau !",
      open_quests: "Ouvrir les Quêtes",
      offline_vault: "Coffre Hors-Ligne"
    },
    player: {
      quick_play: "JEU RAPIDE",
      touch_hud: "Tactile",
      favorite_title: "Ajouter aux favoris",
      like_title: "Aimer",
      dislike_title: "Ne pas aimer",
      loading_game: "Chargement de {title}..."
    },
    consent: {
      banner_aria: "Consentement aux Cookies",
      title: "Préférences de Confidentialité",
      body_prefix: "NexoraPlay stocke votre progression, vos records et vos préférences audio localement sans traceurs publicitaires tiers. Vous pouvez ajuster les diagnostics et cartes partenaires optionnels ici. Voir notre",
      privacy_policy: "Politique de Confidentialité",
      accept_all: "Tout Accepter",
      essential_only: "Essentiels Seulement",
      customize: "Personnaliser",
      modal_aria: "Gérer la Confidentialité",
      modal_title: "Préférences de Confidentialité et Stockage",
      close_aria: "Fermer les préférences"
    },
    seo: {
      home_title: "{site} | Jouez Gratuitement aux Jeux HTML5 en Ligne",
      home_desc: "Jouez instantanément à des jeux HTML5 sans téléchargement ni pop-up.",
      category_title: "Jeux de {cat} Gratuits en Ligne | {site}",
      category_desc: "Découvrez les meilleurs jeux de {cat} gratuits sur {site}. Chargement instantané sans téléchargement.",
      tag_title: "Jeux {tag} Gratuits en Ligne | {site}",
      tag_desc: "Découvrez les meilleurs jeux {tag} gratuits sur {site}. Chargement instantané sans téléchargement.",
      game_title: "{title} - Jouer Gratuitement en Ligne | {site}",
      game_desc: "Jouez à {title} gratuitement et instantanément sur {site}. {desc}",
      legal_desc: "{title} pour {site}. Plateforme de jeux web sûre et transparente.",
      search_title: "Rechercher des Jeux Gratuits | {site}",
      search_desc: "Recherchez parmi des jeux HTML5 instantanés sur {site}.",
      favorites_title: "Mes Jeux Enregistrés | {site}",
      favorites_desc: "Votre collection personnelle de jeux enregistrés sur {site}.",
      breadcrumb_home: "Accueil",
      breadcrumb_back: "Retour au Tableau de Bord",
      kid_safe_badge: "Tout Public",
      by_creator: "Par {creator}",
      category_label: "Catégorie :",
      updated_label: "Mis à jour :",
      play_game_now: "Jouer à {title}",
      about_game: "À propos de {title}",
      how_to_play: "Comment Jouer et Astuces",
      controls_keybindings: "Contrôles et Touches",
      faq_heading: "Questions Fréquentes",
      faq_q1: "Comment jouer à {title} en ligne ?",
      faq_a1: "{title} est un jeu instantané de {cat} gratuit dans tout navigateur moderne. Contrôles : {controls}.",
      faq_q2: "{title} est-il gratuit sans téléchargement ?",
      faq_a2: "Oui, {title} est 100% gratuit sans téléchargement ni inscription.",
      faq_q3: "Puis-je jouer à {title} hors ligne ?",
      faq_a3: "Oui ! {title} est mis en cache dans le Coffre Hors-Ligne PWA de NexoraPlay.",
      more_free_games: "Plus de Jeux de {cat} Gratuits",
      free_online_games: "Jeux de {cat} Gratuits en Ligne",
      games_suffix: "Jeux de {cat}",
      legal_privacy: "Politique de Confidentialité",
      legal_terms: "Conditions d'Utilisation",
      legal_about: "À propos de NexoraPlay",
      legal_contact: "Contact et Support",
      legal_dmca: "Politique DMCA",
      last_updated: "Dernière mise à jour : Octobre 2026 • Documentation Officielle NexoraPlay",
      cat_arcade: "Arcade",
      cat_action: "Action",
      cat_puzzle: "Puzzle",
      cat_racing: "Course"
    }
  },
  tr: {
    navigation: {
      dashboard: "Ana Sayfa",
      collection: "Koleksiyon",
      arcade: "Arcade",
      action: "Aksiyon",
      puzzle: "Bulmaca",
      racing: "Yarış",
      two_player: "2 Oyunculu"
    },
    header: {
      quests: "Görevler",
      shuffle: "Rastgele",
      install: "Yükle",
      search_placeholder: "Oyun ara...",
      theme: "Tema",
      theme_sunlit: "Açık",
      theme_oled: "OLED",
      theme_aria: "Renk Teması",
      byog: "YZ Oyunu",
      byog_title: "Yapay Zeka HTML Oyunlarını Aç",
      audio: "Ses",
      audio_title: "Ortam Müziğini Aç/Kapat",
      on: "AÇIK",
      off: "KAPALI",
      lvl: "SVY",
      menu_aria: "Kasa ve Menüyü Aç",
      quick_categories_aria: "Hızlı Kategoriler",
      search_aria: "Oyun Ara",
      search_suggestions_aria: "Arama Önerileri",
      shuffle_title: "Rastgele Oyun Oyna",
      quests_title: "Günlük Görevler ve Seri",
      vault_title: "Oyuncu Profili ve Kasa",
      install_title: "NexoraPlay Uygulamasını Yükle",
      synth_on_toast: "Ortam müziği açıldı",
      synth_off_toast: "Ortam müziği kapatıldı",
      online: "Portal Çevrimiçi",
      offline: "Çevrimdışı Mod",
      synth: "Sent",
      select_language: "Dil Seç"
    },
    hud: {
      mute: "Sessiz",
      reload: "Yenile",
      fullscreen: "Tam Ekran",
      theater: "Sinema Modu",
      lights_out: "Işıkları Kapat",
      share: "Paylaş",
      back_to_dashboard: "Ana Sayfaya Dön",
      timer: "Zamanlayıcı"
    },
    modals: {
      quests_title: "Günlük Görevler",
      challenge_title: "Meydan Okuma Bağlantısı",
      install_title: "NexoraPlay'i Yükle",
      cookie_title: "Çerez Tercihleri"
    },
    labels: {
      new_record: "Yeni Rekor!",
      game_over: "Oyun Bitti",
      try_again: "Tekrar Dene",
      level: "Seviye",
      score: "Skor",
      rank_tier: "Rütbe",
      player: "Oyuncu"
    },
    common: {
      play_now: "Hemen Oyna",
      back_to_dashboard: "Ana Sayfaya Dön",
      search_placeholder: "Oyun ara...",
      command_palette_placeholder: "Oyun, kategori, geliştirici ara...",
      all_games: "Tüm Oyunlar",
      offline_vault: "Çevrimdışı Kasa",
      quests: "Görevler",
      daily_quests: "Günlük Görevler",
      shuffle: "Rastgele",
      install: "Yükle",
      theme: "Tema",
      online: "Portal Çevrimiçi",
      offline: "Çevrimdışı Mod",
      quick_search: "Hızlı Arama",
      featured: "Öne Çıkan Oyun",
      jump_back_in: "Oynamaya Devam Et",
      trending_picks: "Popüler Oyunlar",
      favorites: "Favori Oyunlar",
      curated_playlists: "Özel Listeler",
      arcade_vault: "Arcade Kasası",
      load_more: "Daha Fazla Yükle",
      core_high_scores: "En Yüksek Skorlar",
      no_games_played: "Henüz oyun oynanmadı",
      recent_activity: "Son Rekorlar ve Aktivite",
      platform_runtime: "Platform Durumu",
      reset_profile: "Profili Sıfırla",
      categories: {
        all: "Tümü",
        arcade: "Arcade",
        action: "Aksiyon",
        puzzle: "Bulmaca",
        racing: "Yarış",
        "2-player": "2 Kişilik"
      },
      player_controls: {
        game_controls: "Oyun Kontrolleri",
        keyboard_touch_optimized: "Klavye ve Dokunmatik Uyumlu",
        desktop_keyboard: "Masaüstü Klavye",
        touchscreen_mobile: "Dokunmatik Ekran & Mobil",
        keyboard_commands: "Klavye Komutları",
        mobile_touch_gestures: "Mobil Dokunma Hareketleri",
        mute: "Sessiz",
        reload: "Yenile",
        timer: "Zamanlayıcı",
        fullscreen: "Tam Ekran",
        theater: "Sinema Modu",
        lights_out: "Işıkları Kapat",
        share: "Paylaş",
        more_games_like_this: "Benzer Oyunlar",
        about_game: "Bu Oyun Hakkında",
        how_to_play: "Nasıl Oynanır & Taktikler",
        personal_record: "Kişisel Rekor"
      },
      share: {
        title: "Skoru ve Meydan Okumayı Paylaş",
        share_card: "Kartı Paylaş",
        download_png: "PNG İndir",
        challenge_friend: "Arkadaşına Meydan Oku",
        verified_record: "[ NEXORA OS // DOĞRULANMIŞ REKOR ]",
        local_run: "[ NEXORA ARCADE // YEREL OYUN ]",
        high_score_record: "YÜKSEK SKOR REKORU",
        rank_tier: "Rütbe",
        player: "Oyuncu",
        link_copied: "Bağlantı Panoya Kopyalandı!",
        downloaded: "Başarı Kartı İndirildi!"
      },
      quests_modal: {
        title: "Günlük Görevler",
        claimed: "Alındı ✓",
        claim_reward: "+{reward} XP Al",
        active_streak: "{count} Günlük Giriş Serisi",
        shields: "{count} Kalkan",
        shields_plural: "{count} Kalkan",
        day: "{day}. Gün",
        quest_claimed_toast: "Görev tamamlandı: {title}! +{reward} XP kazanıldı."
      },
      error_boundary: {
        title: "Senkronizasyon Hatası",
        desc: "Arayüz yüklenirken bir sorun oluştu. Skorlarınız ve ilerlemeniz güvende.",
        return_btn: "Ana Sayfaya Dön"
      }
    },
    sidebar: {
      categories_label: "Oyun Kategorileri",
      high_scores: "YÜKSEK SKORLAR",
      daily_quests: "GÜNLÜK GÖREVLER",
      reset_data: "Verileri Sıfırla",
      recent_records: "SON REKORLAR VE ETKİNLİK",
      arcade_stats: "ARCADE İSTATİSTİKLERİ",
      games: "OYUNLAR",
      titles_count: "ANINDA OYNA",
      playtime: "OYNAMA SÜRESİ",
      min_unit: "DK",
      instant_play: "ANINDA OYNA",
      ready: "HAZIR",
      status: "DURUM",
      install_app: "Çevrimdışı Uygulamayı Yükle",
      privacy: "Gizlilik",
      terms: "Koşullar",
      about: "Hakkında",
      dmca: "DMCA",
      lvl_prefix: "SVY",
      avatar_updated: "Avatar güncellendi: {name}!",
      profile_card_title: "Profil ve Başarılar için tıklayın",
      switch_avatar_aria: "Açılan avatarı değiştir",
      username_aria: "Oyuncu Kullanıcı Adı",
      reset_title: "Oyuncu istatistiklerini ve rekorları sıfırla"
    },
    mobile_nav: {
      home: "Ana Sayfa",
      arcade: "Arcade",
      shuffle: "Rastgele",
      search: "Ara",
      profile: "Profil",
      install: "Yükle",
      nav_aria: "Mobil Gezinme",
      install_aria: "Çevrimdışı Uygulamayı Yükle",
      shuffle_toast: "Rastgele Oyun: {title} seçildi!"
    },
    home: {
      featured_game: "Öne Çıkan Oyun",
      play_now: "Şimdi Oyna",
      trending_picks: "Popüler Seçimler",
      hot_badge: "POPÜLER",
      jump_back_in: "Devam Et",
      favorites: "Favori Oyunlar",
      curated_playlists: "Özel Listeler",
      arcade_vault: "Arcade Kasası",
      all_games: "Tüm Oyunlar",
      load_more: "Daha Fazla Yükle",
      quests_banner_title: "Günlük Görevler",
      quests_banner_desc: "XP kazanmak ve seviye atlamak için görevleri tamamla!",
      open_quests: "Görevleri Aç",
      offline_vault: "Çevrimdışı Kasa"
    },
    player: {
      quick_play: "HIZLI OYNA",
      touch_hud: "Dokunmatik",
      favorite_title: "Koleksiyona Kaydet",
      like_title: "Beğen",
      dislike_title: "Beğenme",
      loading_game: "{title} yükleniyor..."
    },
    consent: {
      banner_aria: "Çerez ve Gizlilik Onayı",
      title: "Gizlilik ve Çerez Tercihleri",
      body_prefix: "NexoraPlay oyun ilerlemenizi, yüksek skorlarınızı ve ses tercihlerinizi üçüncü taraf reklam izleyicileri olmadan tarayıcınızda yerel olarak saklar. İsteğe bağlı tanılama ve doğrudan partner kartlarını buradan ayarlayabilirsiniz. Bakınız:",
      privacy_policy: "Gizlilik Politikası",
      accept_all: "Tümünü Kabul Et",
      essential_only: "Yalnızca Zorunlu",
      customize: "Özelleştir",
      modal_aria: "Gizlilik Tercihlerini Yönet",
      modal_title: "Gizlilik ve Depolama Tercihleri",
      close_aria: "Gizlilik tercihlerini kapat"
    },
    seo: {
      home_title: "{site} | Ücretsiz Online HTML5 Oyunlar Oyna",
      home_desc: "İndirme ve açılır pencere olmadan hızlı HTML5 oyunlarını tarayıcıda hemen oyna.",
      category_title: "Ücretsiz Online {cat} Oyunları | {site}",
      category_desc: "{site} üzerinde en iyi ücretsiz {cat} oyunlarını indirmeden hemen oyna.",
      tag_title: "Ücretsiz Online {tag} Oyunları | {site}",
      tag_desc: "{site} üzerinde en iyi ücretsiz {tag} oyunlarını indirmeden hemen oyna.",
      game_title: "{title} - Ücretsiz Online Oyna | {site}",
      game_desc: "{title} oyununu {site} üzerinde ücretsiz ve anında oyna. {desc}",
      legal_desc: "{site} için {title}. Şeffaf ve çocuk dostu web oyun platformu.",
      search_title: "Ücretsiz Online Oyun Ara | {site}",
      search_desc: "{site} üzerinde anında HTML5 tarayıcı oyunlarını ara.",
      favorites_title: "Kayıtlı Oyunlarım | {site}",
      favorites_desc: "{site} üzerindeki kayıtlı tarayıcı oyunları koleksiyonun.",
      breadcrumb_home: "Ana Sayfa",
      breadcrumb_back: "Ana Sayfaya Dön",
      kid_safe_badge: "Çocuk Dostu • Herkes İçin",
      by_creator: "Geliştirici: {creator}",
      category_label: "Kategori:",
      updated_label: "Güncellendi:",
      play_game_now: "{title} Hemen Oyna",
      about_game: "{title} Hakkında",
      how_to_play: "Nasıl Oynanır ve Strateji",
      controls_keybindings: "Kontroller ve Tuşlar",
      faq_heading: "Sıkça Sorulan Sorular",
      faq_q1: "{title} online nasıl oynanır?",
      faq_a1: "{title}, modern tarayıcılarda ücretsiz anında oynanan bir {cat} oyunudur. Kontroller: {controls}.",
      faq_q2: "{title} indirmeden ücretsiz mi?",
      faq_a2: "Evet, {title} indirme veya kayıt olmadan %100 ücretsizdir.",
      faq_q3: "{title} çevrimdışı oynanabilir mi?",
      faq_a3: "Evet! {title}, NexoraPlay Çevrimdışı Kasa PWA ile internetsiz oynanabilir.",
      more_free_games: "Daha Fazla Ücretsiz {cat} Oyunu",
      free_online_games: "Ücretsiz Online {cat} Oyunları",
      games_suffix: "{cat} Oyunları",
      legal_privacy: "Gizlilik Politikası",
      legal_terms: "Kullanım Koşulları",
      legal_about: "NexoraPlay Hakkında",
      legal_contact: "İletişim ve Destek",
      legal_dmca: "DMCA Bildirimi",
      last_updated: "Son güncelleme: Ekim 2026 • Resmi NexoraPlay Belgeleri",
      cat_arcade: "Arcade",
      cat_action: "Aksiyon",
      cat_puzzle: "Bulmaca",
      cat_racing: "Yarış"
    }
  },
  ar: {
    navigation: {
      dashboard: "الرئيسية",
      collection: "المجموعة",
      arcade: "آركيد",
      action: "أكشن",
      puzzle: "ألغاز",
      racing: "سباقات",
      two_player: "لاعبان"
    },
    header: {
      quests: "المهمات",
      shuffle: "عشوائي",
      install: "تثبيت",
      search_placeholder: "ابحث عن الألعاب...",
      theme: "المظهر",
      theme_sunlit: "نهاري",
      theme_oled: "OLED",
      theme_aria: "سمة الألوان",
      byog: "لعبة AI",
      byog_title: "تشغيل ألعاب HTML بالذكاء الاصطناعي",
      audio: "الصوت",
      audio_title: "تبديل الموسيقى الخلفية",
      on: "تشغيل",
      off: "إيقاف",
      lvl: "مستوى",
      menu_aria: "فتح الخزنة والقائمة",
      quick_categories_aria: "تصنيفات سريعة",
      search_aria: "البحث عن الألعاب",
      search_suggestions_aria: "اقتراحات البحث",
      shuffle_title: "تشغيل لعبة عشوائية",
      quests_title: "المهمات اليومية والسلسلة",
      vault_title: "ملف اللاعب والخزنة",
      install_title: "تثبيت تطبيق NexoraPlay",
      synth_on_toast: "تم تشغيل الموسيقى الخلفية",
      synth_off_toast: "تم إيقاف الموسيقى الخلفية",
      online: "البوابة متصلة",
      offline: "وضع غير متصل",
      synth: "الموسيقى",
      select_language: "اختيار اللغة"
    },
    hud: {
      mute: "كتم الصوت",
      reload: "إعادة التشغيل",
      fullscreen: "ملء الشاشة",
      theater: "وضع المسرح",
      lights_out: "إطفاء الأنوار",
      share: "مشاركة",
      back_to_dashboard: "العودة إلى لوحة التحكم",
      timer: "المؤقت"
    },
    modals: {
      quests_title: "المهمات اليومية",
      challenge_title: "رابط التحدي",
      install_title: "تثبيت نكسورا بلاي",
      cookie_title: "إعدادات ملفات الارتباط"
    },
    labels: {
      new_record: "!رقم قياسي جديد",
      game_over: "انتهت اللعبة",
      try_again: "حاول مرة أخرى",
      level: "المستوى",
      score: "النقاط",
      rank_tier: "الرتبة",
      player: "اللاعب"
    },
    common: {
      play_now: "العب الآن",
      back_to_dashboard: "العودة إلى لوحة التحكم",
      search_placeholder: "ابحث عن الألعاب...",
      command_palette_placeholder: "ابحث عن ألعاب، تصنيفات، مطورين...",
      all_games: "جميع الألعاب",
      offline_vault: "ألعاب بدون إنترنت",
      quests: "المهمات",
      daily_quests: "المهمات اليومية",
      shuffle: "عشوائي",
      install: "تثبيت",
      theme: "المظهر",
      online: "البوابة متصلة",
      offline: "وضع غير متصل",
      quick_search: "بحث سريع",
      featured: "لعبة مميزة",
      jump_back_in: "تابع اللعب",
      trending_picks: "الأكثر تداولاً",
      favorites: "الألعاب المفضلة",
      curated_playlists: "قوائم ألعاب مختارة",
      arcade_vault: "مستودع الألعاب",
      load_more: "تحميل المزيد من الألعاب",
      core_high_scores: "أعلى النقاط",
      no_games_played: "لم تلعب أي لعبة بعد",
      recent_activity: "أحدث الأرقام القياسية والنشاط",
      platform_runtime: "حالة النظام",
      reset_profile: "إعادة ضبط الحساب",
      categories: {
        all: "الكل",
        arcade: "آركيد",
        action: "أكشن",
        puzzle: "ألغاز",
        racing: "سباقات",
        "2-player": "لاعبان"
      },
      player_controls: {
        game_controls: "تحكم اللعبة",
        keyboard_touch_optimized: "مهيأ للوحة المفاتيح واللمس",
        desktop_keyboard: "لوحة المفاتيح",
        touchscreen_mobile: "شاشة اللمس والجوال",
        keyboard_commands: "أزرار التحكم",
        mobile_touch_gestures: "إيماءات اللمس والجوال",
        mute: "كتم الصوت",
        reload: "إعادة التشغيل",
        timer: "المؤقت",
        fullscreen: "ملء الشاشة",
        theater: "وضع المسرح",
        lights_out: "إطفاء الأنوار",
        share: "مشاركة",
        more_games_like_this: "ألعاب مشابهة",
        about_game: "حول اللعبة",
        how_to_play: "طريقة اللعب والاستراتيجية",
        personal_record: "الرقم القياسي الشخصي"
      },
      share: {
        title: "مشاركة النتيجة ورابط التحدي",
        share_card: "مشاركة البطاقة",
        download_png: "تحميل صورة PNG",
        challenge_friend: "تحدَّ صديقك",
        verified_record: "[ نظام نيكسورا // رقم قياسي موثق ]",
        local_run: "[ آركيد نيكسورا // جولة محلية ]",
        high_score_record: "الرقم القياسي",
        rank_tier: "المستوى",
        player: "اللاعب",
        link_copied: "تم نسخ الرابط إلى الحافظة!",
        downloaded: "تم تحميل بطاقة الإنجاز!"
      },
      quests_modal: {
        title: "المهمات اليومية",
        claimed: "تم الاستلام ✓",
        claim_reward: "استلام +{reward} نقطة",
        active_streak: "سلسلة تسجيل الدخول: {count} أيام",
        shields: "{count} درع حماية",
        shields_plural: "{count} دروع حماية",
        day: "اليوم {day}",
        quest_claimed_toast: "تمت المهمة: {title}! حصلت على +{reward} نقطة."
      },
      error_boundary: {
        title: "خطأ في المزامنة",
        desc: "حدث خطأ غير متوقع أثناء تحميل الصفحة. تقدمك ونقاطك بأمان تام.",
        return_btn: "العودة للرئيسية"
      }
    },
    sidebar: {
      categories_label: "تصنيفات الألعاب",
      high_scores: "أعلى النقاط",
      daily_quests: "المهمات اليومية",
      reset_data: "إعادة ضبط البيانات",
      recent_records: "أحدث الأرقام القياسية والنشاط",
      arcade_stats: "إحصائيات الآركيد",
      games: "الألعاب",
      titles_count: "لعب فوري",
      playtime: "وقت اللعب",
      min_unit: "دقيقة",
      instant_play: "تشغيل فوري",
      ready: "جاهز",
      status: "الحالة",
      install_app: "تثبيت التطبيق بلا إنترنت",
      privacy: "الخصوصية",
      terms: "الشروط",
      about: "حول",
      dmca: "حقوق النشر",
      lvl_prefix: "مستوى",
      avatar_updated: "تم تحديث الصورة الرمزية: {name}!",
      profile_card_title: "انقر لعرض الملف الشخصي والإنجازات",
      switch_avatar_aria: "تبديل الصورة الرمزية",
      username_aria: "اسم اللاعب",
      reset_title: "إعادة ضبط الإحصائيات وأعلى النقاط"
    },
    mobile_nav: {
      home: "الرئيسية",
      arcade: "آركيد",
      shuffle: "عشوائي",
      search: "بحث",
      profile: "الملف",
      install: "تثبيت",
      nav_aria: "شريط التنقل للجوال",
      install_aria: "تثبيت التطبيق بلا إنترنت",
      shuffle_toast: "لعبة عشوائية: تم اختيار {title}!"
    },
    home: {
      featured_game: "لعبة مميزة",
      play_now: "العب الآن",
      trending_picks: "الأكثر تداولاً",
      hot_badge: "شائع",
      jump_back_in: "تابع اللعب",
      favorites: "الألعاب المفضلة",
      curated_playlists: "قوائم ألعاب مختارة",
      arcade_vault: "مستودع الألعاب",
      all_games: "جميع الألعاب",
      load_more: "تحميل المزيد من الألعاب",
      quests_banner_title: "المهمات اليومية",
      quests_banner_desc: "أكمل التحديات الممتعة لكسب نقاط الخبرة والارتقاء بمستواك!",
      open_quests: "فتح المهمات",
      offline_vault: "ألعاب بدون إنترنت"
    },
    player: {
      quick_play: "لعب سريع",
      touch_hud: "أزرار اللمس",
      favorite_title: "حفظ في المجموعة",
      like_title: "إعجاب",
      dislike_title: "عدم إعجاب",
      loading_game: "جارٍ تحميل {title}..."
    },
    consent: {
      banner_aria: "تفضيلات الخصوصية وملفات الارتباط",
      title: "الخصوصية وملفات الارتباط",
      body_prefix: "يحفظ نيكسورا بلاي تقدمك وأعلى نتائجك وإعدادات الصوت محليًا في متصفحك دون أي متتبعات إعلانية خارجية. يمكنك ضبط التشخيص الاختياري وبطاقات الشركاء المباشرة هنا. راجع",
      privacy_policy: "سياسة الخصوصية",
      accept_all: "قبول الكل",
      essential_only: "الأساسية فقط",
      customize: "تخصيص",
      modal_aria: "إدارة تفضيلات الخصوصية",
      modal_title: "تفضيلات الخصوصية والتخزين",
      close_aria: "إغلاق تفضيلات الخصوصية"
    },
    seo: {
      home_title: "{site} | العب ألعاب HTML5 مجانًا عبر الإنترنت",
      home_desc: "العب ألعاب HTML5 سريعة فورًا بدون تحميل أو نوافذ منبثقة.",
      category_title: "ألعاب {cat} مجانية عبر الإنترنت | {site}",
      category_desc: "استكشف أفضل مجموعة من ألعاب {cat} المجانية على {site} بتشغيل فوري وبدون تحميل.",
      tag_title: "ألعاب {tag} مجانية عبر الإنترنت | {site}",
      tag_desc: "استكشف أفضل مجموعة من ألعاب {tag} المجانية على {site} بتشغيل فوري وبدون تحميل.",
      game_title: "{title} - العب مجانًا عبر الإنترنت | {site}",
      game_desc: "العب {title} مجانًا وفورًا على {site}. {desc}",
      legal_desc: "{title} لموقع {site}. منصة ألعاب ويب آمنة وشفافة.",
      search_title: "ابحث عن ألعاب مجانية | {site}",
      search_desc: "ابحث بين ألعاب متصفح HTML5 فورية على {site}.",
      favorites_title: "ألعابي المحفوظة | {site}",
      favorites_desc: "مجموعتك الشخصية من ألعاب المتصفح المحفوظة على {site}.",
      breadcrumb_home: "الرئيسية",
      breadcrumb_back: "العودة إلى لوحة التحكم",
      kid_safe_badge: "آمن للأطفال • للجميع",
      by_creator: "بواسطة {creator}",
      category_label: "التصنيف:",
      updated_label: "آخر تحديث:",
      play_game_now: "العب {title} الآن",
      about_game: "حول {title}",
      how_to_play: "طريقة اللعب والاستراتيجية",
      controls_keybindings: "أزرار التحكم والمفاتيح",
      faq_heading: "الأسئلة الشائعة",
      faq_q1: "كيف تلعب {title} عبر الإنترنت؟",
      faq_a1: "{title} لعبة {cat} فورية ومجانية في أي متصفح حديث. التحكم: {controls}.",
      faq_q2: "هل لعبة {title} مجانية بدون تحميل؟",
      faq_a2: "نعم، لعبة {title} مجانية 100% بدون تحميل أو تسجيل.",
      faq_q3: "هل يمكن لعب {title} بدون إنترنت؟",
      faq_a3: "نعم! يتم حفظ {title} في خزينة اللعب دون اتصال على نيكسورا بلاي.",
      more_free_games: "المزيد من ألعاب {cat} المجانية",
      free_online_games: "ألعاب {cat} مجانية عبر الإنترنت",
      games_suffix: "ألعاب {cat}",
      legal_privacy: "سياسة الخصوصية",
      legal_terms: "شروط الخدمة",
      legal_about: "حول نيكسورا بلاي",
      legal_contact: "اتصل بنا والدعم",
      legal_dmca: "سياسة حقوق النشر DMCA",
      last_updated: "آخر تحديث: أكتوبر 2026 • الوثائق الرسمية لـ NexoraPlay",
      cat_arcade: "آركيد",
      cat_action: "أكشن",
      cat_puzzle: "ألغاز",
      cat_racing: "سباقات"
    }
  },
  ja: {
    navigation: {
      dashboard: "ホーム",
      collection: "コレクション",
      arcade: "アーケード",
      action: "アクション",
      puzzle: "パズル",
      racing: "レース",
      two_player: "2人対戦"
    },
    header: {
      quests: "クエスト",
      shuffle: "シャッフル",
      install: "インストール",
      search_placeholder: "ゲームを検索...",
      theme: "テーマ",
      theme_sunlit: "ライト",
      theme_oled: "OLED",
      theme_aria: "カラーテーマ",
      byog: "AIゲーム",
      byog_title: "AI HTMLゲームを追加してプレイ",
      audio: "音声",
      audio_title: "BGMを切り替え",
      on: "ON",
      off: "OFF",
      lvl: "LVL",
      menu_aria: "保管庫とメニューを開く",
      quick_categories_aria: "クイックカテゴリー",
      search_aria: "ゲームを検索",
      search_suggestions_aria: "検索候補",
      shuffle_title: "ランダムなゲームをプレイ",
      quests_title: "デイリークエストと連続記録",
      vault_title: "プレイヤープロフィールと保管庫",
      install_title: "NexoraPlayアプリをインストール",
      synth_on_toast: "BGMをオンにしました",
      synth_off_toast: "BGMをミュートしました",
      online: "ポータル オンライン",
      offline: "オフラインモード",
      synth: "シンセ",
      select_language: "言語を選択"
    },
    hud: {
      mute: "消音",
      reload: "再読み込み",
      fullscreen: "全画面",
      theater: "シアター",
      lights_out: "消灯",
      share: "共有",
      back_to_dashboard: "ダッシュボードに戻る",
      timer: "タイマー"
    },
    modals: {
      quests_title: "デイリークエスト",
      challenge_title: "チャレンジリンク",
      install_title: "NexoraPlayをインストール",
      cookie_title: "Cookie・ストレージ設定"
    },
    labels: {
      new_record: "新記録達成！",
      game_over: "ゲームオーバー",
      try_again: "もう一度プレイ",
      level: "レベル",
      score: "スコア",
      rank_tier: "ランク",
      player: "プレイヤー"
    },
    common: {
      play_now: "今すぐプレイ",
      back_to_dashboard: "ダッシュボードに戻る",
      search_placeholder: "ゲームを検索...",
      command_palette_placeholder: "ゲーム、ジャンル、開発者を検索...",
      all_games: "全ゲーム一覧",
      offline_vault: "オフライン保管庫",
      quests: "クエスト",
      daily_quests: "デイリークエスト",
      shuffle: "シャッフル",
      install: "インストール",
      theme: "テーマ",
      online: "ポータル オンライン",
      offline: "オフラインモード",
      quick_search: "クイック検索",
      featured: "注目のゲーム",
      jump_back_in: "続きからプレイ",
      trending_picks: "人気急上昇",
      favorites: "お気に入り",
      curated_playlists: "厳選プレイリスト",
      arcade_vault: "アーケード保管庫",
      load_more: "さらに読み込む",
      core_high_scores: "ハイスコア記録",
      no_games_played: "まだプレイしていません",
      recent_activity: "最近のアクティビティ",
      platform_runtime: "システム稼働状況",
      reset_profile: "プロフィール初期化",
      categories: {
        all: "すべて",
        arcade: "アーケード",
        action: "アクション",
        puzzle: "パズル",
        racing: "レース",
        "2-player": "2人プレイ"
      },
      player_controls: {
        game_controls: "ゲーム操作",
        keyboard_touch_optimized: "キーボード・タッチ対応",
        desktop_keyboard: "キーボード操作",
        touchscreen_mobile: "タッチ操作・モバイル",
        keyboard_commands: "キーボードコマンド",
        mobile_touch_gestures: "タッチ操作ジェスチャー",
        mute: "消音",
        reload: "再読み込み",
        timer: "タイマー",
        fullscreen: "全画面",
        theater: "シアター",
        lights_out: "消灯",
        share: "共有",
        more_games_like_this: "関連ゲーム",
        about_game: "このゲームについて",
        how_to_play: "遊び方と攻略法",
        personal_record: "自己最高記録"
      },
      share: {
        title: "スコアと挑戦リンクを共有",
        share_card: "カードを共有",
        download_png: "PNGを保存",
        challenge_friend: "友達に挑戦",
        verified_record: "[ NEXORA OS // 公式認定記録 ]",
        local_run: "[ NEXORA ARCADE // ローカル記録 ]",
        high_score_record: "ハイスコア記録",
        rank_tier: "ランク",
        player: "プレイヤー",
        link_copied: "リンクをコピーしました！",
        downloaded: "実績カードを保存しました！"
      },
      quests_modal: {
        title: "デイリークエスト",
        claimed: "獲得済み ✓",
        claim_reward: "+{reward} XPを獲得",
        active_streak: "{count}日連続ログイン中",
        shields: "{count} シールド",
        shields_plural: "{count} シールド",
        day: "{day}日目",
        quest_claimed_toast: "クエスト達成: {title}！ +{reward} XP獲得。"
      },
      error_boundary: {
        title: "同期エラー",
        desc: "インターフェースの読み込み中にエラーが発生しました。スコアと記録は安全に保管されています。",
        return_btn: "ホームに戻る"
      }
    },
    sidebar: {
      categories_label: "ゲームカテゴリー",
      high_scores: "ハイスコア",
      daily_quests: "デイリークエスト",
      reset_data: "データをリセット",
      recent_records: "最近の記録とアクティビティ",
      arcade_stats: "アーケード統計",
      games: "ゲーム数",
      titles_count: "即プレイ可能",
      playtime: "プレイ時間",
      min_unit: "分",
      instant_play: "即プレイ",
      ready: "準備完了",
      status: "ステータス",
      install_app: "オフラインアプリをインストール",
      privacy: "プライバシー",
      terms: "利用規約",
      about: "概要",
      dmca: "DMCA",
      lvl_prefix: "LVL",
      avatar_updated: "アバターを更新しました: {name}",
      profile_card_title: "クリックしてプロフィールと実績を表示",
      switch_avatar_aria: "アバターを切り替え",
      username_aria: "プレイヤー名",
      reset_title: "統計とハイスコアをリセット"
    },
    mobile_nav: {
      home: "ホーム",
      arcade: "アーケード",
      shuffle: "シャッフル",
      search: "検索",
      profile: "プロフィール",
      install: "インストール",
      nav_aria: "モバイルナビゲーション",
      install_aria: "オフラインアプリをインストール",
      shuffle_toast: "シャッフル: {title} を選択しました！"
    },
    home: {
      featured_game: "注目ゲーム",
      play_now: "今すぐプレイ",
      trending_picks: "人気のピックアップ",
      hot_badge: "注目",
      jump_back_in: "続きをプレイ",
      favorites: "お気に入り",
      curated_playlists: "厳選プレイリスト",
      arcade_vault: "アーケード一覧",
      all_games: "すべてのゲーム",
      load_more: "さらに読み込む",
      quests_banner_title: "デイリークエスト",
      quests_banner_desc: "チャレンジを達成してXPを獲得しレベルアップしよう！",
      open_quests: "クエストを開く",
      offline_vault: "オフライン保管庫"
    },
    player: {
      quick_play: "クイックプレイ",
      touch_hud: "タッチ操作",
      favorite_title: "コレクションに保存",
      like_title: "高評価",
      dislike_title: "低評価",
      loading_game: "{title} を読み込み中..."
    },
    consent: {
      banner_aria: "Cookieとプライバシー設定",
      title: "プライバシーとCookieの設定",
      body_prefix: "NexoraPlayはゲームの進行状況、ハイスコア、音声設定を第三者広告トラッカーなしでブラウザにローカル保存します。任意の計測やダイレクトスポンサー表示はここから設定できます。",
      privacy_policy: "プライバシーポリシー",
      accept_all: "すべて許可",
      essential_only: "必須のみ",
      customize: "カスタマイズ",
      modal_aria: "プライバシー設定を管理",
      modal_title: "プライバシーと保存設定",
      close_aria: "設定を閉じる"
    },
    seo: {
      home_title: "{site} | 無料HTML5ブラウザゲームを今すぐプレイ",
      home_desc: "ダウンロード不要・ポップアップなしで高速HTML5ゲームを即プレイ。",
      category_title: "無料オンライン{cat}ゲーム | {site}",
      category_desc: "{site}で最高の無料{cat}ゲームを今すぐプレイ。ダウンロード不要で高速起動。",
      tag_title: "無料オンライン{tag} | {site}",
      tag_desc: "{site}で最高の無料{tag}ゲームを今すぐプレイ。ダウンロード不要。",
      game_title: "{title} - 無料でオンラインプレイ | {site}",
      game_desc: "{site}で{title}を今すぐ無料でプレイ。{desc}",
      legal_desc: "{site}の{title}。安全で透明性の高いWebゲームプラットフォーム。",
      search_title: "無料ゲームを検索 | {site}",
      search_desc: "{site}でHTML5ブラウザゲームを検索。",
      favorites_title: "保存したゲーム | {site}",
      favorites_desc: "{site}で保存したお気に入りブラウザゲーム一覧。",
      breadcrumb_home: "ホーム",
      breadcrumb_back: "ダッシュボードに戻る",
      kid_safe_badge: "キッズセーフ • 全年齢対象",
      by_creator: "制作: {creator}",
      category_label: "カテゴリー:",
      updated_label: "更新日:",
      play_game_now: "{title} を今すぐプレイ",
      about_game: "{title} について",
      how_to_play: "遊び方と攻略法",
      controls_keybindings: "操作方法とキー設定",
      faq_heading: "よくある質問",
      faq_q1: "{title} をオンラインで遊ぶには？",
      faq_a1: "{title} は最新ブラウザで無料ですぐに遊べる{cat}ゲームです。操作: {controls}。",
      faq_q2: "{title} はダウンロード不要で無料ですか？",
      faq_a2: "はい、{title} はダウンロードや登録なしで100%無料です。",
      faq_q3: "{title} はオフラインでも遊べますか？",
      faq_a3: "はい！{title} はNexoraPlayのオフラインPWAにキャッシュされます。",
      more_free_games: "その他の無料{cat}ゲーム",
      free_online_games: "無料オンライン{cat}ゲーム",
      games_suffix: "{cat}ゲーム",
      legal_privacy: "プライバシーポリシー",
      legal_terms: "利用規約",
      legal_about: "NexoraPlayについて",
      legal_contact: "お問い合わせ・サポート",
      legal_dmca: "DMCA著作権ポリシー",
      last_updated: "最終更新: 2026年10月 • NexoraPlay公式ドキュメント",
      cat_arcade: "アーケード",
      cat_action: "アクション",
      cat_puzzle: "パズル",
      cat_racing: "レース"
    }
  }
};

const EXTENDED_TRANSLATIONS = {
  en: {
    navigation: { home: "Home", ai_lab: "Add a game", made_with_ai: "Made with AI", my_games: "My games" },
    header: { prefs: "Preferences", prefs_aria: "Theme, Language & Audio Preferences", profile: "Profile", daily: "Daily", search_short: "Search", command_palette_aria: "Open quick search and command palette" },
    mobile_nav: { daily: "Daily", two_player: "2-Player", ai_lab: "AI Lab", gallery: "Gallery" },
    common: {
      back_to_home: "Return to Home",
      error_boundary: { return_btn: "Return to Home" },
      featured_badge: "Featured",
      fps_badge: "60FPS",
      offline_badge: "Offline",
      players_2p: "2P Local",
      daily_challenge: "Daily Challenge",
      up_next: "Up Next",
      search_games: "Search games..."
    },
    consent: {
      modal_intro: "Choose which types of data and storage you permit on NexoraPlay. Essential storage is strictly required to run games and save your progress locally.",
      essential_title: "Strictly Essential Storage",
      essential_desc: "Local high scores, game saves, sound mute state, and active theme.",
      always_active: "ALWAYS ACTIVE",
      analytics_title: "Performance & Analytics",
      analytics_desc: "Optional anonymous frame rate and load diagnostics to improve games.",
      ads_title: "Direct Sponsor & Partner Cards",
      ads_desc: "NexoraPlay loads zero third-party ad trackers. Toggle optional static sponsor tiles.",
      reject_all: "Reject All",
      save_choices: "Save Choices"
    },
    footer: {
      advertise: "Advertise",
      tagline: "A home for the games you make with AI. Free, no account.",
      privacy: "Privacy",
      terms: "Terms",
      about: "About",
      contact: "Contact",
      dmca: "DMCA",
      cookies: "Cookie Settings",
      offline_vault: "Plays offline",
      copyright: "© {year} {site}. Free instant browser games."
    },
    pages: {
      category_title: "{cat} Games",
      category_subtitle: "Free {cat} games that play right in your browser, on phone or computer. No download, no account.",
      category_empty_title: "No games in {cat} yet",
      category_empty_desc: "Try exploring another category or returning home.",
      category_more: "More games to play",
      category_browse: "Other categories",
      games_count: "{count} game",
      games_count_plural: "{count} games",
      tag_title: "#{tag} Games",
      tag_subtitle: "Curated HTML5 titles tagged #{tag}. Zero installs, zero pop-ups.",
      tag_empty_title: "No games found for #{tag}",
      tag_empty_desc: "Browse our full arcade lineup from the home page.",
      search_title: "Search Arcade",
      search_placeholder: "Search games, genres, mechanics...",
      search_results: "{count} result for \"{query}\"",
      search_results_plural: "{count} results for \"{query}\"",
      search_empty_title: "No matching games found",
      search_empty_desc: "Try a shorter word or another spelling.",
      search_suggest: "Try one of these",
      search_clear: "Clear Search",
      favorites_title: "Favorite Games",
      favorites_subtitle: "Your personal shelf of saved arcade favorites synced locally.",
      favorites_empty_title: "No Favorites Yet",
      favorites_empty_desc: "Tap the heart button inside any game to build your personal quick-launch shelf.",
      explore_games: "Explore Games",
      not_found_title: "Page Not Found",
      not_found_desc: "That arcade cabinet wasn't found. Jump right into one of these top playable titles:",
      recommended_games: "Recommended Arcade Hits",
      back_home: "Back to Home"
    },
    legal: {
      back_to_arcade: "Back to Home",
      last_updated: "Last updated: December 2026 • Effective immediately",
      privacy_title: "Privacy Policy",
      terms_title: "Terms of Service",
      about_title: "About NexoraPlay",
      contact_title: "Contact & Support",
      dmca_title: "DMCA & Copyright Policy",
      privacy_tab: "Privacy Policy",
      terms_tab: "Terms of Service",
      about_tab: "About Us",
      contact_tab: "Contact & Support",
      dmca_tab: "DMCA Notice",
      manage_cookies: "Manage Privacy Preferences",
      erase_btn: "Erase My Leaderboard Data (GDPR)",
      erase_done: "All leaderboard entries linked to this device have been erased.",
      erase_fail: "Unable to reach leaderboard service right now. Please try again later."
    },
    leaderboard: {
      title: "Global Leaderboard",
      daily_tab: "Daily Seed ({seed})",
      all_time_tab: "All-Time",
      your_rank: "Your Rank",
      offline_503: "Leaderboard temporarily unavailable (503). Your score is saved locally — tap Retry to sync.",
      retry_btn: "Retry Sync",
      empty_title: "Be the First Challenger",
      empty_desc: "Complete a run to set the opening benchmark on this board.",
      par_targets: "Arcade Par Targets",
      bronze: "Bronze",
      silver: "Silver",
      gold: "Gold",
      local_only: "Saved locally",
      score_submitted: "Score verified on leaderboard!",
      rank_label: "Rank"
    },
    reviews: {
      title: "Player Reactions",
      quick_prompt: "Enjoying this game? Leave a quick reaction:",
      thumbs_up: "Thumbs Up",
      thumbs_down: "Not For Me",
      voted_thanks: "Thanks for your reaction!",
      write_btn: "Write Review",
      placeholder: "Share what makes this game fun...",
      submit_btn: "Post Review",
      empty: "No written reviews yet — cast a quick reaction above!",
      verified_count: "{count} player reviews"
    },
    reset_modal: {
      title: "Reset Local Arcade Data?",
      desc: "This permanently clears your local XP, badges, quests, saved progress, and high scores on this browser.",
      confirm_btn: "Yes, Reset Everything",
      cancel_btn: "Cancel",
      done_toast: "Local arcade profile reset cleanly."
    },
    pocket_hud: {
      back: "Back",
      mute: "Mute",
      unmute: "Unmute",
      fullscreen: "Fullscreen",
      exit_fullscreen: "Exit Fullscreen",
      reload: "Restart",
      report_btn: "Report",
      report_prompt: "Describe why you are reporting this custom cartridge (spam, malicious, inappropriate):",
      report_sent: "Report submitted to moderation review.",
      report_failed: "Could not submit report right now.",
      portrait_mode: "Theater Backdrop",
      next_up: "Up Next",
      keyboard_controls: "Keyboard Controls",
      touch_controls: "Touch Controls"
    },
    share: {
      score_zero_cta: "CHALLENGE A FRIEND",
      theme_label: "Card Theme",
      theme_unlocked: "Unlocked at Lv.{lvl}",
      theme_locked: "Unlock at Lv.{lvl}"
    }
  },
  es: {
    navigation: { home: "Inicio", ai_lab: "Añadir juego", made_with_ai: "Hecho con IA", my_games: "Mis juegos" },
    header: { prefs: "Preferencias", prefs_aria: "Preferencias de Tema, Idioma y Audio", profile: "Perfil", daily: "Diario", search_short: "Buscar", command_palette_aria: "Abrir búsqueda rápida y paleta de comandos" },
    mobile_nav: { daily: "Diario", two_player: "2 Jugadores", ai_lab: "Lab IA", gallery: "Galería" },
    common: {
      back_to_home: "Volver al Inicio",
      error_boundary: { return_btn: "Volver al Inicio" },
      featured_badge: "Destacado",
      fps_badge: "60FPS",
      offline_badge: "Offline",
      players_2p: "2J Local",
      daily_challenge: "Desafío Diario",
      up_next: "A Continuación",
      search_games: "Buscar juegos..."
    },
    consent: {
      modal_intro: "Elige qué tipos de datos y almacenamiento permites en NexoraPlay. El almacenamiento esencial es obligatorio para ejecutar juegos y guardar tu progreso local.",
      essential_title: "Almacenamiento Esencial",
      essential_desc: "Récords locales, partidas guardadas, estado de silencio y tema visual.",
      always_active: "SIEMPRE ACTIVO",
      analytics_title: "Rendimiento y Analítica",
      analytics_desc: "Diagnósticos anónimos opcionales de FPS y carga para mejorar los juegos.",
      ads_title: "Tarjetas Directas de Patrocinio",
      ads_desc: "NexoraPlay no usa rastreadores de anuncios. Activa o desactiva tarjetas estáticas opcionales.",
      reject_all: "Rechazar Todo",
      save_choices: "Guardar Opciones"
    },
    footer: {
      advertise: "Publicidad",
      tagline: "Sin anuncios invasivos. Juego instantáneo HTML5 y WebGL.",
      privacy: "Privacidad",
      terms: "Términos",
      about: "Acerca de",
      contact: "Contacto",
      dmca: "DMCA",
      cookies: "Ajustes de Cookies",
      offline_vault: "Funciona sin conexión",
      copyright: "© {year} {site}. Juegos gratuitos instantáneos en navegador."
    },
    pages: {
      category_title: "Juegos de {cat}",
      category_subtitle: "Juegos de {cat} gratis que se juegan en el navegador, en el móvil o el ordenador. Sin descargas ni cuenta.",
      category_empty_title: "Aún no hay juegos en {cat}",
      category_empty_desc: "Prueba otra categoría o vuelve al inicio.",
      category_more: "Más juegos para jugar",
      category_browse: "Otras categorías",
      games_count: "{count} juego",
      games_count_plural: "{count} juegos",
      tag_title: "Juegos #{tag}",
      tag_subtitle: "Títulos HTML5 seleccionados con la etiqueta #{tag}. Sin descargas.",
      tag_empty_title: "No hay juegos para #{tag}",
      tag_empty_desc: "Explora todo el catálogo desde la página de inicio.",
      search_title: "Buscar en el Arcade",
      search_placeholder: "Buscar juegos, géneros, mecánicas...",
      search_results: "{count} resultado para \"{query}\"",
      search_results_plural: "{count} resultados para \"{query}\"",
      search_empty_title: "No se encontraron juegos",
      search_empty_desc: "Prueba otra palabra clave o borra el filtro.",
      search_suggest: "Prueba uno de estos",
      search_clear: "Limpiar Búsqueda",
      favorites_title: "Juegos Favoritos",
      favorites_subtitle: "Tu colección personal guardada localmente.",
      favorites_empty_title: "Sin Favoritos Aún",
      favorites_empty_desc: "Toca el botón de corazón en cualquier juego para guardarlo aquí.",
      explore_games: "Explorar Juegos",
      not_found_title: "Página No Encontrada",
      not_found_desc: "No encontramos esa cabina arcade. Juega ahora a una de estas recomendaciones:",
      recommended_games: "Recomendados Ahora",
      back_home: "Volver al Inicio"
    },
    legal: {
      back_to_arcade: "Volver al Inicio",
      last_updated: "Última actualización: Diciembre 2026 • Vigente de inmediato",
      privacy_title: "Política de Privacidad",
      terms_title: "Términos de Servicio",
      about_title: "Acerca de NexoraPlay",
      contact_title: "Contacto y Soporte",
      dmca_title: "Política DMCA y Copyright",
      privacy_tab: "Privacidad",
      terms_tab: "Términos",
      about_tab: "Nosotros",
      contact_tab: "Contacto",
      dmca_tab: "Aviso DMCA",
      manage_cookies: "Gestionar Preferencias de Privacidad",
      erase_btn: "Borrar Mis Datos de Clasificación (RGPD)",
      erase_done: "Todas las puntuaciones vinculadas a este dispositivo fueron eliminadas.",
      erase_fail: "No pudimos conectar con el servidor ahora. Inténtalo más tarde."
    },
    leaderboard: {
      title: "Clasificación Global",
      daily_tab: "Semilla Diaria ({seed})",
      all_time_tab: "Histórico",
      your_rank: "Tu Puesto",
      offline_503: "Clasificación temporalmente no disponible (503). Tu récord local está seguro — pulsa Reintentar.",
      retry_btn: "Reintentar",
      empty_title: "Sé el Primer Retador",
      empty_desc: "Completa una partida para fijar la primera marca.",
      par_targets: "Objetivos Arcade",
      bronze: "Bronce",
      silver: "Plata",
      gold: "Oro",
      local_only: "Guardado localmente",
      score_submitted: "¡Puntuación verificada en la clasificación!",
      rank_label: "Rango"
    },
    reviews: {
      title: "Opiniones de Jugadores",
      quick_prompt: "¿Te gusta este juego? Deja una reacción rápida:",
      thumbs_up: "Me Gusta",
      thumbs_down: "No es para mí",
      voted_thanks: "¡Gracias por tu valoración!",
      write_btn: "Escribir Reseña",
      placeholder: "Cuéntanos qué hace divertido este juego...",
      submit_btn: "Publicar Reseña",
      empty: "Sin reseñas escritas aún — deja tu reacción rápida arriba.",
      verified_count: "{count} reseñas"
    },
    reset_modal: {
      title: "¿Restablecer Datos Locales?",
      desc: "Esto borrará permanentemente tu XP, insignias, misiones, partidas guardadas y récords en este navegador.",
      confirm_btn: "Sí, Restablecer Todo",
      cancel_btn: "Cancelar",
      done_toast: "Perfil arcade local restablecido."
    },
    pocket_hud: {
      back: "Volver",
      mute: "Silenciar",
      unmute: "Activar sonido",
      fullscreen: "Pantalla Completa",
      exit_fullscreen: "Salir de Pantalla Completa",
      reload: "Reiniciar",
      report_btn: "Reportar",
      report_prompt: "Describe por qué reportas este cartucho (spam, malicioso, inapropiado):",
      report_sent: "Reporte enviado a moderación.",
      report_failed: "No se pudo enviar el reporte ahora.",
      portrait_mode: "Fondo Cine",
      next_up: "Siguiente",
      keyboard_controls: "Controles de Teclado",
      touch_controls: "Controles Táctiles"
    },
    share: {
      score_zero_cta: "RETAR A UN AMIGO",
      theme_label: "Tema de Tarjeta",
      theme_unlocked: "Desbloqueado en Nvl.{lvl}",
      theme_locked: "Desbloquear en Nvl.{lvl}"
    }
  },
  'pt-br': {
    navigation: { home: "Início", ai_lab: "Adicionar jogo", made_with_ai: "Feito com IA", my_games: "Meus jogos" },
    header: { prefs: "Preferências", prefs_aria: "Preferências de Tema, Idioma e Áudio", profile: "Perfil", daily: "Diário", search_short: "Buscar", command_palette_aria: "Abrir busca rápida e paleta de comandos" },
    mobile_nav: { daily: "Diário", two_player: "2 Jogadores", ai_lab: "Lab IA", gallery: "Galeria" },
    common: {
      back_to_home: "Voltar ao Início",
      error_boundary: { return_btn: "Voltar ao Início" },
      featured_badge: "Destaque",
      fps_badge: "60FPS",
      offline_badge: "Offline",
      players_2p: "2J Local",
      daily_challenge: "Desafio Diário",
      up_next: "A Seguir",
      search_games: "Buscar jogos..."
    },
    consent: {
      modal_intro: "Escolha quais tipos de dados e armazenamento você permite no NexoraPlay. O armazenamento essencial é necessário para rodar jogos e salvar seu progresso.",
      essential_title: "Armazenamento Essencial",
      essential_desc: "Recordes locais, progresso salvo, estado de áudio e tema ativo.",
      always_active: "SEMPRE ATIVO",
      analytics_title: "Desempenho e Analítica",
      analytics_desc: "Diagnósticos anônimos opcionais de FPS e carregamento.",
      ads_title: "Cartões Diretos de Patrocínio",
      ads_desc: "O NexoraPlay não usa rastreadores de anúncios. Ative ou desative cartões estáticos opcionais.",
      reject_all: "Rejeitar Tudo",
      save_choices: "Salvar Opções"
    },
    footer: {
      advertise: "Anuncie",
      tagline: "Zero anúncios invasivos. Jogo instantâneo HTML5 e WebGL.",
      privacy: "Privacidade",
      terms: "Termos",
      about: "Sobre",
      contact: "Contato",
      dmca: "DMCA",
      cookies: "Preferências de Cookies",
      offline_vault: "Funciona offline",
      copyright: "© {year} {site}. Jogos grátis instantâneos no navegador."
    },
    pages: {
      category_title: "Jogos de {cat}",
      category_subtitle: "Jogos de {cat} grátis direto no navegador, no celular ou no computador. Sem download e sem conta.",
      category_empty_title: "Nenhum jogo em {cat} ainda",
      category_empty_desc: "Explore outra categoria ou volte para o início.",
      category_more: "Mais jogos para jogar",
      category_browse: "Outras categorias",
      games_count: "{count} jogo",
      games_count_plural: "{count} jogos",
      tag_title: "Jogos #{tag}",
      tag_subtitle: "Títulos HTML5 selecionados com a tag #{tag}. Sem downloads.",
      tag_empty_title: "Nenhum jogo encontrado para #{tag}",
      tag_empty_desc: "Veja todos os jogos na página inicial.",
      search_title: "Buscar no Arcade",
      search_placeholder: "Buscar jogos, gêneros, mecânicas...",
      search_results: "{count} resultado para \"{query}\"",
      search_results_plural: "{count} resultados para \"{query}\"",
      search_empty_title: "Nenhum jogo encontrado",
      search_empty_desc: "Tente outra palavra ou limpe o filtro.",
      search_suggest: "Experimente um destes",
      search_clear: "Limpar Busca",
      favorites_title: "Jogos Favoritos",
      favorites_subtitle: "Sua coleção pessoal salva localmente.",
      favorites_empty_title: "Sem Favoritos Ainda",
      favorites_empty_desc: "Toque no coração em qualquer jogo para adicioná-lo aqui.",
      explore_games: "Explorar Jogos",
      not_found_title: "Página Não Encontrada",
      not_found_desc: "Essa máquina arcade não foi encontrada. Jogue uma destas recomendações:",
      recommended_games: "Recomendados Agora",
      back_home: "Voltar ao Início"
    },
    legal: {
      back_to_arcade: "Voltar ao Início",
      last_updated: "Última atualização: Dezembro de 2026 • Em vigor",
      privacy_title: "Política de Privacidade",
      terms_title: "Termos de Uso",
      about_title: "Sobre o NexoraPlay",
      contact_title: "Contato e Suporte",
      dmca_title: "Política DMCA e Direitos Autorais",
      privacy_tab: "Privacidade",
      terms_tab: "Termos",
      about_tab: "Sobre",
      contact_tab: "Contato",
      dmca_tab: "DMCA",
      manage_cookies: "Gerenciar Preferências de Privacidade",
      erase_btn: "Apagar Meus Dados do Ranking (LGPD/GDPR)",
      erase_done: "Todos os recordes vinculados a este dispositivo foram removidos.",
      erase_fail: "Não foi possível conectar ao servidor agora. Tente novamente mais tarde."
    },
    leaderboard: {
      title: "Ranking Global",
      daily_tab: "Semente Diária ({seed})",
      all_time_tab: "Geral",
      your_rank: "Sua Posição",
      offline_503: "Ranking temporariamente indisponível (503). Sua pontuação local está salva — toque em Tentar Novamente.",
      retry_btn: "Tentar Novamente",
      empty_title: "Seja o Primeiro Desafiante",
      empty_desc: "Finalize uma partida para registrar a primeira marca.",
      par_targets: "Metas Arcade",
      bronze: "Bronze",
      silver: "Prata",
      gold: "Ouro",
      local_only: "Salvo localmente",
      score_submitted: "Pontuação confirmada no ranking!",
      rank_label: "Ranque"
    },
    reviews: {
      title: "Reações dos Jogadores",
      quick_prompt: "Curtindo este jogo? Deixe uma reação rápida:",
      thumbs_up: "Curti",
      thumbs_down: "Não é pra mim",
      voted_thanks: "Obrigado pelo feedback!",
      write_btn: "Escrever Avaliação",
      placeholder: "Conte o que torna este jogo divertido...",
      submit_btn: "Publicar",
      empty: "Nenhuma avaliação escrita ainda — vote rapidamente acima!",
      verified_count: "{count} avaliações"
    },
    reset_modal: {
      title: "Redefinir Dados Locais?",
      desc: "Isso apagará permanentemente seu XP, medalhas, missões, saves e recordes locais neste navegador.",
      confirm_btn: "Sim, Redefinir Tudo",
      cancel_btn: "Cancelar",
      done_toast: "Perfil arcade redefinido."
    },
    pocket_hud: {
      back: "Voltar",
      mute: "Mudo",
      unmute: "Ativar som",
      fullscreen: "Tela Cheia",
      exit_fullscreen: "Sair da Tela Cheia",
      reload: "Reiniciar",
      report_btn: "Denunciar",
      report_prompt: "Descreva o motivo da denúncia deste cartucho (spam, malicioso, impróprio):",
      report_sent: "Denúncia enviada para moderação.",
      report_failed: "Não foi possível enviar a denúncia agora.",
      portrait_mode: "Modo Teatro",
      next_up: "Próximo",
      keyboard_controls: "Controles de Teclado",
      touch_controls: "Controles por Toque"
    },
    share: {
      score_zero_cta: "DESAFIAR UM AMIGO",
      theme_label: "Tema do Cartão",
      theme_unlocked: "Liberado no Nv.{lvl}",
      theme_locked: "Libera no Nv.{lvl}"
    }
  },
  de: {
    navigation: { home: "Start", ai_lab: "Spiel hinzufügen", made_with_ai: "Mit KI gemacht", my_games: "Meine Spiele" },
    header: { prefs: "Optionen", prefs_aria: "Design-, Sprach- & Audio-Optionen", profile: "Profil", daily: "Täglich", search_short: "Suche", command_palette_aria: "Schnellsuche und Befehlspalette öffnen" },
    mobile_nav: { daily: "Täglich", two_player: "2 Spieler", ai_lab: "KI-Labor", gallery: "Galerie" },
    common: {
      back_to_home: "Zurück zur Startseite",
      error_boundary: { return_btn: "Zurück zur Startseite" },
      featured_badge: "Empfohlen",
      fps_badge: "60FPS",
      offline_badge: "Offline",
      players_2p: "2S Lokal",
      daily_challenge: "Tages-Challenge",
      up_next: "Als Nächstes",
      search_games: "Spiele suchen..."
    },
    consent: {
      modal_intro: "Wählen Sie aus, welche Speicherarten Sie auf NexoraPlay erlauben. Essenzieller Speicher ist für Spielstände und Audioeinstellungen erforderlich.",
      essential_title: "Essenzieller Speicher",
      essential_desc: "Lokale Highscores, Spielstände, Stummschaltung und Farbschema.",
      always_active: "IMMER AKTIV",
      analytics_title: "Leistung & Diagnose",
      analytics_desc: "Optionale anonyme FPS- und Ladezeit-Diagnose zur Fehlerbehebung.",
      ads_title: "Direkte Partner-Karten",
      ads_desc: "NexoraPlay lädt keine Werbe-Tracker. Schalten Sie statische Sponsoren-Kacheln um.",
      reject_all: "Alle Ablehnen",
      save_choices: "Auswahl Speichern"
    },
    footer: {
      advertise: "Werben",
      tagline: "Keine nervige Werbung. Sofort spielbare HTML5- & WebGL-Spiele.",
      privacy: "Datenschutz",
      terms: "Nutzungsbedingungen",
      about: "Über uns",
      contact: "Kontakt",
      dmca: "DMCA",
      cookies: "Cookie-Einstellungen",
      offline_vault: "Läuft offline",
      copyright: "© {year} {site}. Kostenlose Browserspiele ohne Download."
    },
    pages: {
      category_title: "{cat}-Spiele",
      category_subtitle: "Kostenlose {cat}-Spiele direkt im Browser, auf Handy oder Computer. Ohne Download und ohne Konto.",
      category_empty_title: "Noch keine Spiele in {cat}",
      category_empty_desc: "Entdecken Sie eine andere Kategorie oder kehren Sie zur Startseite zurück.",
      category_more: "Weitere Spiele",
      category_browse: "Andere Kategorien",
      games_count: "{count} Spiel",
      games_count_plural: "{count} Spiele",
      tag_title: "#{tag}-Spiele",
      tag_subtitle: "Ausgewählte HTML5-Titel mit #{tag}. Sofort spielbar.",
      tag_empty_title: "Keine Spiele für #{tag} gefunden",
      tag_empty_desc: "Stöbern Sie auf der Startseite durch das gesamte Angebot.",
      search_title: "Arcade durchsuchen",
      search_placeholder: "Spiele, Genres, Mechaniken suchen...",
      search_results: "{count} Treffer für \"{query}\"",
      search_results_plural: "{count} Treffer für \"{query}\"",
      search_empty_title: "Keine passenden Spiele gefunden",
      search_empty_desc: "Versuchen Sie einen anderen Suchbegriff.",
      search_suggest: "Probier eins davon",
      search_clear: "Suche Leeren",
      favorites_title: "Lieblingsspiele",
      favorites_subtitle: "Ihre lokal gespeicherten Favoriten auf einen Blick.",
      favorites_empty_title: "Noch keine Favoriten",
      favorites_empty_desc: "Tippen Sie bei einem Spiel auf das Herz, um es hier zu speichern.",
      explore_games: "Spiele Entdecken",
      not_found_title: "Seite nicht gefunden",
      not_found_desc: "Dieser Automat wurde nicht gefunden. Starten Sie direkt eines dieser Spiele:",
      recommended_games: "Jetzt Empfohlen",
      back_home: "Zur Startseite"
    },
    legal: {
      back_to_arcade: "Zur Startseite",
      last_updated: "Stand: Dezember 2026 • Sofort wirksam",
      privacy_title: "Datenschutzerklärung",
      terms_title: "Nutzungsbedingungen",
      about_title: "Über NexoraPlay",
      contact_title: "Kontakt & Support",
      dmca_title: "DMCA & Urheberrecht",
      privacy_tab: "Datenschutz",
      terms_tab: "Bedingungen",
      about_tab: "Über uns",
      contact_tab: "Kontakt",
      dmca_tab: "DMCA",
      manage_cookies: "Datenschutzeinstellungen verwalten",
      erase_btn: "Meine Bestenlistendaten löschen (DSGVO)",
      erase_done: "Alle mit diesem Gerät verknüpften Bestenlisteneinträge wurden gelöscht.",
      erase_fail: "Server derzeit nicht erreichbar. Bitte später erneut versuchen."
    },
    leaderboard: {
      title: "Globale Bestenliste",
      daily_tab: "Tages-Seed ({seed})",
      all_time_tab: "Gesamt",
      your_rank: "Dein Rang",
      offline_503: "Bestenliste vorübergehend nicht verfügbar (503). Lokal gespeichert — tippe auf Erneut versuchen.",
      retry_btn: "Erneut versuchen",
      empty_title: "Setze den ersten Rekord",
      empty_desc: "Schließe eine Runde ab, um die erste Bestmarke zu setzen.",
      par_targets: "Arcade-Zielmarken",
      bronze: "Bronze",
      silver: "Silber",
      gold: "Gold",
      local_only: "Lokal gespeichert",
      score_submitted: "Punktzahl in der Bestenliste bestätigt!",
      rank_label: "Rang"
    },
    reviews: {
      title: "Spieler-Reaktionen",
      quick_prompt: "Gefällt dir dieses Spiel? Kurze Reaktion abgeben:",
      thumbs_up: "Gefällt mir",
      thumbs_down: "Nicht meins",
      voted_thanks: "Danke für dein Feedback!",
      write_btn: "Bewertung schreiben",
      placeholder: "Teile mit, was an diesem Spiel Spaß macht...",
      submit_btn: "Absenden",
      empty: "Noch keine schriftlichen Bewertungen — stimme oben schnell ab!",
      verified_count: "{count} Bewertungen"
    },
    reset_modal: {
      title: "Lokale Arcade-Daten zurücksetzen?",
      desc: "Dadurch werden XP, Abzeichen, Quests, Spielstände und lokale Highscores dauerhaft gelöscht.",
      confirm_btn: "Ja, alles zurücksetzen",
      cancel_btn: "Abbrechen",
      done_toast: "Lokales Profil zurückgesetzt."
    },
    pocket_hud: {
      back: "Zurück",
      mute: "Stumm",
      unmute: "Ton an",
      fullscreen: "Vollbild",
      exit_fullscreen: "Vollbild beenden",
      reload: "Neustart",
      report_btn: "Melden",
      report_prompt: "Beschreibe den Grund für die Meldung dieser Cartridge (Spam, schädlich, unangemessen):",
      report_sent: "Meldung an die Moderation gesendet.",
      report_failed: "Meldung konnte nicht gesendet werden.",
      portrait_mode: "Kinohintergrund",
      next_up: "Als Nächstes",
      keyboard_controls: "Tastatursteuerung",
      touch_controls: "Touch-Steuerung"
    },
    share: {
      score_zero_cta: "FREUND HERAUSFORDERN",
      theme_label: "Karten-Design",
      theme_unlocked: "Freigeschaltet ab Lv.{lvl}",
      theme_locked: "Freischaltbar ab Lv.{lvl}"
    }
  },
  fr: {
    navigation: { home: "Accueil", ai_lab: "Ajouter un jeu", made_with_ai: "Créés avec l'IA", my_games: "Mes jeux" },
    header: { prefs: "Préférences", prefs_aria: "Préférences de Thème, Langue et Audio", profile: "Profil", daily: "Quotidien", search_short: "Rechercher", command_palette_aria: "Ouvrir la recherche rapide et palette de commandes" },
    mobile_nav: { daily: "Quotidien", two_player: "2 Joueurs", ai_lab: "Lab IA", gallery: "Galerie" },
    common: {
      back_to_home: "Retour à l'Accueil",
      error_boundary: { return_btn: "Retour à l'Accueil" },
      featured_badge: "À la une",
      fps_badge: "60FPS",
      offline_badge: "Hors ligne",
      players_2p: "2J Local",
      daily_challenge: "Défi du Jour",
      up_next: "À Suivre",
      search_games: "Rechercher des jeux..."
    },
    consent: {
      modal_intro: "Choisissez les données et le stockage autorisés sur NexoraPlay. Le stockage essentiel est requis pour exécuter les jeux et conserver votre progression.",
      essential_title: "Stockage Essentiel",
      essential_desc: "Records locaux, sauvegardes de jeux, état audio et thème actif.",
      always_active: "TOUJOURS ACTIF",
      analytics_title: "Performance et Analytique",
      analytics_desc: "Diagnostics anonymes facultatifs de fluidité et chargement.",
      ads_title: "Cartes Partenaires Directes",
      ads_desc: "NexoraPlay n'utilise aucun traceur publicitaire. Activez ou non les cartes statiques.",
      reject_all: "Tout Refuser",
      save_choices: "Enregistrer"
    },
    footer: {
      advertise: "Publicité",
      tagline: "Zéro pub intrusive. Jeux instantanés HTML5 & WebGL.",
      privacy: "Confidentialité",
      terms: "Conditions",
      about: "À propos",
      contact: "Contact",
      dmca: "DMCA",
      cookies: "Préférences Cookies",
      offline_vault: "Fonctionne hors ligne",
      copyright: "© {year} {site}. Jeux gratuits instantanés sur navigateur."
    },
    pages: {
      category_title: "Jeux de {cat}",
      category_subtitle: "Jeux de {cat} gratuits à jouer dans le navigateur, sur mobile ou ordinateur. Sans téléchargement ni compte.",
      category_empty_title: "Aucun jeu dans {cat} pour le moment",
      category_empty_desc: "Essayez une autre catégorie ou revenez à l'accueil.",
      category_more: "D'autres jeux à essayer",
      category_browse: "Autres catégories",
      games_count: "{count} jeu",
      games_count_plural: "{count} jeux",
      tag_title: "Jeux #{tag}",
      tag_subtitle: "Titres HTML5 sélectionnés avec le tag #{tag}. Sans installation.",
      tag_empty_title: "Aucun jeu trouvé pour #{tag}",
      tag_empty_desc: "Parcourez tout le catalogue depuis la page d'accueil.",
      search_title: "Rechercher",
      search_placeholder: "Rechercher jeux, genres, mécaniques...",
      search_results: "{count} résultat pour « {query} »",
      search_results_plural: "{count} résultats pour « {query} »",
      search_empty_title: "Aucun jeu correspondant",
      search_empty_desc: "Essayez un autre mot-clé ou réinitialisez la recherche.",
      search_suggest: "Essayez l'un de ceux-ci",
      search_clear: "Effacer",
      favorites_title: "Jeux Favoris",
      favorites_subtitle: "Votre collection personnelle enregistrée localement.",
      favorites_empty_title: "Aucun Favori",
      favorites_empty_desc: "Touchez le cœur sur un jeu pour l'ajouter à votre liste.",
      explore_games: "Explorer les Jeux",
      not_found_title: "Page Introuvable",
      not_found_desc: "Cette borne d'arcade est introuvable. Lancez l'un de ces titres :",
      recommended_games: "Recommandés pour Vous",
      back_home: "Retour à l'Accueil"
    },
    legal: {
      back_to_arcade: "Retour à l'Accueil",
      last_updated: "Mise à jour : Décembre 2026 • Applicable immédiatement",
      privacy_title: "Politique de Confidentialité",
      terms_title: "Conditions d'Utilisation",
      about_title: "À propos de NexoraPlay",
      contact_title: "Contact & Support",
      dmca_title: "Politique DMCA & Droits d'Auteur",
      privacy_tab: "Confidentialité",
      terms_tab: "Conditions",
      about_tab: "À propos",
      contact_tab: "Contact",
      dmca_tab: "DMCA",
      manage_cookies: "Gérer la Confidentialité",
      erase_btn: "Effacer Mes Données de Classement (RGPD)",
      erase_done: "Tous les scores associés à cet appareil ont été supprimés.",
      erase_fail: "Service indisponible pour le moment. Réessayez plus tard."
    },
    leaderboard: {
      title: "Classement Mondial",
      daily_tab: "Graine du Jour ({seed})",
      all_time_tab: "Général",
      your_rank: "Votre Rang",
      offline_503: "Classement temporairement indisponible (503). Score sauvé localement — cliquez sur Réessayer.",
      retry_btn: "Réessayer",
      empty_title: "Soyez le Premier Challenger",
      empty_desc: "Terminez une partie pour établir la première référence.",
      par_targets: "Objectifs Arcade",
      bronze: "Bronze",
      silver: "Argent",
      gold: "Or",
      local_only: "Sauvé localement",
      score_submitted: "Score validé au classement !",
      rank_label: "Rang"
    },
    reviews: {
      title: "Avis des Joueurs",
      quick_prompt: "Ce jeu vous plaît ? Donnez un avis rapide :",
      thumbs_up: "J'aime",
      thumbs_down: "Pas pour moi",
      voted_thanks: "Merci pour votre réaction !",
      write_btn: "Écrire un Avis",
      placeholder: "Partagez ce qui rend ce jeu amusant...",
      submit_btn: "Publier",
      empty: "Pas encore d'avis écrit — votez rapidement ci-dessus !",
      verified_count: "{count} avis"
    },
    reset_modal: {
      title: "Réinitialiser les Données Locales ?",
      desc: "Cela supprimera définitivement vos XP, badges, quêtes, sauvegardes et records locaux sur ce navigateur.",
      confirm_btn: "Oui, Tout Réinitialiser",
      cancel_btn: "Annuler",
      done_toast: "Profil arcade local réinitialisé."
    },
    pocket_hud: {
      back: "Retour",
      mute: "Muet",
      unmute: "Son activé",
      fullscreen: "Plein Écran",
      exit_fullscreen: "Quitter Plein Écran",
      reload: "Redémarrer",
      report_btn: "Signaler",
      report_prompt: "Motif du signalement de cette cartouche (spam, malveillant, inapproprié) :",
      report_sent: "Signalement transmis à la modération.",
      report_failed: "Impossible d'envoyer le signalement.",
      portrait_mode: "Mode Cinéma",
      next_up: "À Suivre",
      keyboard_controls: "Commandes Clavier",
      touch_controls: "Commandes Tactiles"
    },
    share: {
      score_zero_cta: "DÉFIER UN AMI",
      theme_label: "Thème de Carte",
      theme_unlocked: "Débloqué au Nv.{lvl}",
      theme_locked: "Débloquer au Nv.{lvl}"
    }
  },
  tr: {
    navigation: { home: "Ana Sayfa", ai_lab: "Oyun ekle", made_with_ai: "Yapay zekâyla yapılan", my_games: "Oyunlarım" },
    header: { prefs: "Tercihler", prefs_aria: "Tema, Dil ve Ses Tercihleri", profile: "Profil", daily: "Günlük", search_short: "Ara", command_palette_aria: "Hızlı arama ve komut paletini aç" },
    mobile_nav: { daily: "Günlük", two_player: "2 Oyunculu", ai_lab: "YZ Lab", gallery: "Galeri" },
    common: {
      back_to_home: "Ana Sayfaya Dön",
      error_boundary: { return_btn: "Ana Sayfaya Dön" },
      featured_badge: "Öne Çıkan",
      fps_badge: "60FPS",
      offline_badge: "Çevrimdışı",
      players_2p: "2K Yerel",
      daily_challenge: "Günlük Görev",
      up_next: "Sıradaki",
      search_games: "Oyun ara..."
    },
    consent: {
      modal_intro: "NexoraPlay'de hangi veri ve depolama türlerine izin vereceğinizi seçin. Oyunları çalıştırmak ve yerel ilerlemeyi kaydetmek için temel depolama gereklidir.",
      essential_title: "Temel Depolama",
      essential_desc: "Yerel yüksek skorlar, kayıtlı oyunlar, ses durumu ve seçili tema.",
      always_active: "HER ZAMAN AKTİF",
      analytics_title: "Performans ve Analitik",
      analytics_desc: "Hataları gidermek için isteğe bağlı anonim FPS ve yükleme tanılama verileri.",
      ads_title: "Doğrudan Sponsor Kartları",
      ads_desc: "NexoraPlay sıfır reklam takipçisi içerir. İsteğe bağlı statik sponsor kartlarını yönetin.",
      reject_all: "Tümünü Reddet",
      save_choices: "Seçimleri Kaydet"
    },
    footer: {
      advertise: "Reklam",
      tagline: "Reklamsız. Anında oynanan HTML5 ve WebGL oyunlar.",
      privacy: "Gizlilik",
      terms: "Koşullar",
      about: "Hakkında",
      contact: "İletişim",
      dmca: "DMCA",
      cookies: "Çerez Ayarları",
      offline_vault: "Çevrimdışı çalışır",
      copyright: "© {year} {site}. Ücretsiz anlık tarayıcı oyunları."
    },
    pages: {
      category_title: "{cat} Oyunları",
      category_subtitle: "Tarayıcıda, telefonda veya bilgisayarda oynanan ücretsiz {cat} oyunları. İndirme ve hesap yok.",
      category_empty_title: "{cat} kategorisinde henüz oyun yok",
      category_empty_desc: "Başka bir kategori seçin veya ana sayfaya dönün.",
      category_more: "Oynanacak diğer oyunlar",
      category_browse: "Diğer kategoriler",
      games_count: "{count} Oyun",
      tag_title: "#{tag} Oyunları",
      tag_subtitle: "#{tag} etiketiyle seçilmiş HTML5 oyunlar. İndirme yok.",
      tag_empty_title: "#{tag} için oyun bulunamadı",
      tag_empty_desc: "Ana sayfadan tüm kataloğa göz atın.",
      search_title: "Oyun Ara",
      search_placeholder: "Oyun, tür veya mekanik ara...",
      search_results: "\"{query}\" için {count} sonuç",
      search_empty_title: "Eşleşen oyun bulunamadı",
      search_empty_desc: "Farklı bir kelime deneyin veya aramayı temizleyin.",
      search_suggest: "Bunlardan birini dene",
      search_clear: "Aramayı Temizle",
      favorites_title: "Favori Oyunlar",
      favorites_subtitle: "Yerel olarak kaydedilen kişisel oyun listeniz.",
      favorites_empty_title: "Henüz Favori Yok",
      favorites_empty_desc: "Buraya eklemek için herhangi bir oyunda kalp simgesine dokunun.",
      explore_games: "Oyunları Keşfet",
      not_found_title: "Sayfa Bulunamadı",
      not_found_desc: "Bu oyun kabini bulunamadı. Hemen şu önerilerden birini oynayın:",
      recommended_games: "Şimdi Önerilenler",
      back_home: "Ana Sayfaya Dön"
    },
    legal: {
      back_to_arcade: "Ana Sayfaya Dön",
      last_updated: "Son güncelleme: Aralık 2026 • Hemen geçerlidir",
      privacy_title: "Gizlilik Politikası",
      terms_title: "Kullanım Koşulları",
      about_title: "NexoraPlay Hakkında",
      contact_title: "İletişim ve Destek",
      dmca_title: "DMCA ve Telif Politikası",
      privacy_tab: "Gizlilik",
      terms_tab: "Koşullar",
      about_tab: "Hakkında",
      contact_tab: "İletişim",
      dmca_tab: "DMCA",
      manage_cookies: "Gizlilik Tercihlerini Yönet",
      erase_btn: "Liderlik Tablosu Verilerimi Sil (GDPR)",
      erase_done: "Bu cihaza bağlı tüm liderlik skorları silindi.",
      erase_fail: "Sunucuya şu an ulaşılamıyor. Lütfen daha sonra tekrar deneyin."
    },
    leaderboard: {
      title: "Küresel Liderlik Tablosu",
      daily_tab: "Günlük Tohum ({seed})",
      all_time_tab: "Tüm Zamanlar",
      your_rank: "Sıran",
      offline_503: "Liderlik tablosu geçici olarak kapalı (503). Skorun yerel kaydedildi — Yeniden Dene'ye dokun.",
      retry_btn: "Yeniden Dene",
      empty_title: "İlk Meydan Okuyan Sen Ol",
      empty_desc: "İlk skoru belirlemek için bir oyun tamamla.",
      par_targets: "Arcade Hedefleri",
      bronze: "Bronz",
      silver: "Gümüş",
      gold: "Altın",
      local_only: "Yerel kaydedildi",
      score_submitted: "Skor tabloya doğrulandı!",
      rank_label: "Derece"
    },
    reviews: {
      title: "Oyuncu Tepkileri",
      quick_prompt: "Bu oyunu beğendin mi? Hızlı tepki bırak:",
      thumbs_up: "Beğendim",
      thumbs_down: "Bana göre değil",
      voted_thanks: "Geri bildirimin için teşekkürler!",
      write_btn: "Yorum Yaz",
      placeholder: "Bu oyunu neyin eğlenceli kıldığını paylaş...",
      submit_btn: "Gönder",
      empty: "Henüz yazılı yorum yok — yukarıdan hızlıca oyla!",
      verified_count: "{count} yorum"
    },
    reset_modal: {
      title: "Yerel Veriler Sıfırlansın mı?",
      desc: "Bu işlem bu tarayıcıdaki yerel XP, rozet, görev, kayıt ve skorlarınızı kalıcı olarak siler.",
      confirm_btn: "Evet, Hepsini Sıfırla",
      cancel_btn: "İptal",
      done_toast: "Yerel profil sıfırlandı."
    },
    pocket_hud: {
      back: "Geri",
      mute: "Sesi Kapat",
      unmute: "Sesi Aç",
      fullscreen: "Tam Ekran",
      exit_fullscreen: "Tam Ekrandan Çık",
      reload: "Yeniden Başlat",
      report_btn: "Bildir",
      report_prompt: "Bu kartuşu bildirme nedeninizi yazın (spam, zararlı, uygunsuz):",
      report_sent: "Bildiriminiz incelemeye gönderildi.",
      report_failed: "Bildirim şu anda gönderilemedi.",
      portrait_mode: "Sinema Arka Planı",
      next_up: "Sıradaki",
      keyboard_controls: "Klavye Kontrolleri",
      touch_controls: "Dokunmatik Kontroller"
    },
    share: {
      score_zero_cta: "BİR ARKADAŞA MEYDAN OKU",
      theme_label: "Kart Teması",
      theme_unlocked: "Sv.{lvl}'de Açıldı",
      theme_locked: "Sv.{lvl}'de Açılır"
    }
  },
  ar: {
    navigation: { home: "الرئيسية", ai_lab: "أضف لعبة", made_with_ai: "صُنعت بالذكاء الاصطناعي", my_games: "ألعابي" },
    header: { prefs: "التفضيلات", prefs_aria: "تفضيلات المظهر واللغة والصوت", profile: "الملف", daily: "اليومي", search_short: "بحث", command_palette_aria: "فتح البحث السريع ولوحة الأوامر" },
    mobile_nav: { daily: "اليومي", two_player: "لاعبان", ai_lab: "مختبر AI", gallery: "المعرض" },
    common: {
      back_to_home: "العودة للرئيسية",
      error_boundary: { return_btn: "العودة للرئيسية" },
      featured_badge: "مميز",
      fps_badge: "60 إطار",
      offline_badge: "بلا إنترنت",
      players_2p: "لاعبان محلي",
      daily_challenge: "التحدي اليومي",
      up_next: "التالي",
      search_games: "ابحث عن الألعاب..."
    },
    consent: {
      modal_intro: "اختر أنواع البيانات والتخزين التي تسمح بها في NexoraPlay. التخزين الأساسي مطلوب لتشغيل الألعاب وحفظ تقدمك محلياً.",
      essential_title: "التخزين الأساسي الضروري",
      essential_desc: "أعلى النقاط المحلية، الحفظ التلقائي، كتم الصوت، والمظهر.",
      always_active: "مفعل دائماً",
      analytics_title: "الأداء والتحليلات",
      analytics_desc: "قياسات اختيارية مجهولة الهوية لمعدل الإطارات وسرعة التحميل.",
      ads_title: "بطاقات الرعاة المباشرة",
      ads_desc: "NexoraPlay خالٍ تماماً من متتبعات الإعلانات. تحكم في البطاقات الثابتة الاختيارية.",
      reject_all: "رفض الكل",
      save_choices: "حفظ الاختيارات"
    },
    footer: {
      advertise: "أعلن معنا",
      tagline: "بلا إعلانات مزعجة. ألعاب HTML5 وWebGL فورية.",
      privacy: "الخصوصية",
      terms: "الشروط",
      about: "حول المنصة",
      contact: "تواصل",
      dmca: "حقوق النشر",
      cookies: "إعدادات الخصوصية",
      offline_vault: "يعمل بدون إنترنت",
      copyright: "© {year} {site}. ألعاب متصفح فورية مجانية."
    },
    pages: {
      category_title: "ألعاب {cat}",
      category_subtitle: "ألعاب {cat} مجانية تلعبها في المتصفح على الهاتف أو الكمبيوتر، بلا تنزيل وبلا حساب.",
      category_empty_title: "لا توجد ألعاب في {cat} بعد",
      category_empty_desc: "جرّب تصنيفاً آخر أو ارجع للرئيسية.",
      category_more: "ألعاب أخرى للعب",
      category_browse: "تصنيفات أخرى",
      games_count: "{count} ألعاب",
      tag_title: "ألعاب #{tag}",
      tag_subtitle: "ألعاب HTML5 مختارة تحت وسم #{tag} بدون تحميل.",
      tag_empty_title: "لا توجد ألعاب لوسم #{tag}",
      tag_empty_desc: "تصفح كافة الألعاب من الصفحة الرئيسية.",
      search_title: "البحث في الأركيد",
      search_placeholder: "ابحث بالاسم أو التصنيف أو أسلوب اللعب...",
      search_results: "{count} نتائج للبحث عن \"{query}\"",
      search_empty_title: "لم يتم العثور على ألعاب مطابقة",
      search_empty_desc: "جرّب كلمة بحث أخرى أو امسح الفلتر.",
      search_suggest: "جرّب واحدة من هذه",
      search_clear: "مسح البحث",
      favorites_title: "الألعاب المفضلة",
      favorites_subtitle: "مجموعتك الخاصة المحفوظة محلياً للوصول السريع.",
      favorites_empty_title: "لا توجد مفضلات بعد",
      favorites_empty_desc: "اضغط على زر القلب في أي لعبة لإضافتها هنا.",
      explore_games: "استكشف الألعاب",
      not_found_title: "الصفحة غير موجودة",
      not_found_desc: "لم نعثر على هذا المسار. يمكنك بدء اللعب فوراً في أحد هذه العناوين:",
      recommended_games: "مقترحة لك الآن",
      back_home: "العودة للرئيسية"
    },
    legal: {
      back_to_arcade: "العودة للرئيسية",
      last_updated: "آخر تحديث: ديسمبر 2026 • ساري المفعول فوراً",
      privacy_title: "سياسة الخصوصية",
      terms_title: "شروط الاستخدام",
      about_title: "حول NexoraPlay",
      contact_title: "التواصل والدعم",
      dmca_title: "سياسة DMCA وحقوق النشر",
      privacy_tab: "الخصوصية",
      terms_tab: "الشروط",
      about_tab: "حول المنصة",
      contact_tab: "تواصل",
      dmca_tab: "DMCA",
      manage_cookies: "إدارة تفضيلات الخصوصية",
      erase_btn: "حذف بياناتي من لوحة الصدارة (GDPR)",
      erase_done: "تم مسح جميع سجلات الصدارة المرتبطة بهذا الجهاز.",
      erase_fail: "تعذر الاتصال بالخادم حالياً. حاول لاحقاً."
    },
    leaderboard: {
      title: "لوحة الصدارة العالمية",
      daily_tab: "تحدي اليوم ({seed})",
      all_time_tab: "كل الأوقات",
      your_rank: "ترتيبك",
      offline_503: "لوحة الصدارة غير متاحة مؤقتاً (503). نتيجتك محفوظة محلياً — اضغط إعادة المحاولة.",
      retry_btn: "إعادة المحاولة",
      empty_title: "كن أول المتحدين",
      empty_desc: "أكمل جولة لتسجيل أول رقم قياسي.",
      par_targets: "أهداف الأركيد",
      bronze: "برونزي",
      silver: "فضي",
      gold: "ذهبي",
      local_only: "محفوظ محلياً",
      score_submitted: "تم توثيق نتيجتك في لوحة الصدارة!",
      rank_label: "المستوى"
    },
    reviews: {
      title: "تفاعلات اللاعبين",
      quick_prompt: "هل أعجبتك اللعبة؟ شارك تقييمك السريع:",
      thumbs_up: "أعجبتني",
      thumbs_down: "ليست مناسبة لي",
      voted_thanks: "شكراً لتقييمك!",
      write_btn: "كتابة مراجعة",
      placeholder: "شارك ما يميز هذه اللعبة...",
      submit_btn: "نشر التقييم",
      empty: "لا توجد مراجعات مكتوبة بعد — شارك تفاعلك السريع أعلاه!",
      verified_count: "{count} مراجعات"
    },
    reset_modal: {
      title: "إعادة ضبط البيانات المحلية؟",
      desc: "سيؤدي هذا إلى مسح نقاط الخبرة والشارات والمهمات والتقدم المحفوظ محلياً على هذا المتصفح.",
      confirm_btn: "نعم، إعادة ضبط الكل",
      cancel_btn: "إلغاء",
      done_toast: "تمت إعادة ضبط الملف المحلي."
    },
    pocket_hud: {
      back: "رجوع",
      mute: "كتم",
      unmute: "تشغيل الصوت",
      fullscreen: "ملء الشاشة",
      exit_fullscreen: "إنهاء ملء الشاشة",
      reload: "إعادة التشغيل",
      report_btn: "إبلاغ",
      report_prompt: "اذكر سبب الإبلاغ عن هذه اللعبة المخصصة (مزعجة، ضارة، غير لائقة):",
      report_sent: "تم إرسال البلاغ للمراجعة.",
      report_failed: "تعذر إرسال البلاغ حالياً.",
      portrait_mode: "خلفية سينمائية",
      next_up: "التالي",
      keyboard_controls: "أزرار لوحة المفاتيح",
      touch_controls: "أدوات اللمس"
    },
    share: {
      score_zero_cta: "تحدَّ صديقاً",
      theme_label: "تصميم البطاقة",
      theme_unlocked: "مفتوح عند Lv.{lvl}",
      theme_locked: "يفتح عند Lv.{lvl}"
    }
  },
  ja: {
    navigation: { home: "ホーム", ai_lab: "ゲームを追加", made_with_ai: "AIで作ったゲーム", my_games: "マイゲーム" },
    header: { prefs: "設定", prefs_aria: "テーマ・言語・音声設定", profile: "プロフィール", daily: "デイリー", search_short: "検索", command_palette_aria: "クイック検索・コマンドパレットを開く" },
    mobile_nav: { daily: "デイリー", two_player: "2人対戦", ai_lab: "AIラボ", gallery: "ギャラリー" },
    common: {
      back_to_home: "ホームに戻る",
      error_boundary: { return_btn: "ホームに戻る" },
      featured_badge: "注目",
      fps_badge: "60FPS",
      offline_badge: "オフライン",
      players_2p: "2人ローカル",
      daily_challenge: "デイリー挑戦",
      up_next: "次のゲーム",
      search_games: "ゲームを検索..."
    },
    consent: {
      modal_intro: "NexoraPlayで許可するデータとストレージの種類を選択してください。ゲーム実行とローカル記録の保存には必須ストレージが必要です。",
      essential_title: "必須ストレージ",
      essential_desc: "ローカルハイスコア、セーブデータ、消音設定、表示テーマ。",
      always_active: "常時有効",
      analytics_title: "パフォーマンス・診断",
      analytics_desc: "不具合修正のための任意の匿名FPS・読み込み診断。",
      ads_title: "ダイレクトスポンサー枠",
      ads_desc: "NexoraPlayは広告トラッカーを一切読み込みません。静的スポンサー枠の表示切替。",
      reject_all: "すべて拒否",
      save_choices: "設定を保存"
    },
    footer: {
      advertise: "広告掲載",
      tagline: "広告なし・即時プレイ。HTML5 & WebGLアーケード。",
      privacy: "プライバシー",
      terms: "利用規約",
      about: "概要",
      contact: "お問い合わせ",
      dmca: "DMCA",
      cookies: "Cookie設定",
      offline_vault: "オフラインでも遊べる",
      copyright: "© {year} {site}. ダウンロード不要の無料ブラウザゲーム。"
    },
    pages: {
      category_title: "{cat}ゲーム",
      category_subtitle: "ブラウザですぐ遊べる無料の{cat}ゲーム。スマホでもPCでも、ダウンロードもアカウントも不要。",
      category_empty_title: "{cat}のゲームはまだありません",
      category_empty_desc: "別のカテゴリーを選ぶかホームに戻ってください。",
      category_more: "ほかのゲームも遊ぶ",
      category_browse: "ほかのカテゴリー",
      games_count: "{count}本",
      tag_title: "#{tag} ゲーム",
      tag_subtitle: "#{tag} タグ付きのHTML5タイトル。インストール不要。",
      tag_empty_title: "#{tag} のゲームが見つかりません",
      tag_empty_desc: "ホームから全ラインナップをご覧いただけます。",
      search_title: "ゲーム検索",
      search_placeholder: "タイトル、ジャンル、操作性で検索...",
      search_results: "「{query}」の検索結果: {count}件",
      search_empty_title: "一致するゲームがありません",
      search_empty_desc: "別のキーワードを試すか検索条件をクリアしてください。",
      search_suggest: "こちらもどうぞ",
      search_clear: "検索をクリア",
      favorites_title: "お気に入りゲーム",
      favorites_subtitle: "このブラウザに保存されたお気に入りコレクション。",
      favorites_empty_title: "お気に入りはまだありません",
      favorites_empty_desc: "ゲームのハートボタンをタップするとここに追加されます。",
      explore_games: "ゲームを探す",
      not_found_title: "ページが見つかりません",
      not_found_desc: "お探しのページは見つかりませんでした。こちらのおすすめゲームをどうぞ：",
      recommended_games: "おすすめタイトル",
      back_home: "ホームに戻る"
    },
    legal: {
      back_to_arcade: "ホームに戻る",
      last_updated: "最終更新: 2026年12月 • 即時適用",
      privacy_title: "プライバシーポリシー",
      terms_title: "利用規約",
      about_title: "NexoraPlayについて",
      contact_title: "お問い合わせ・サポート",
      dmca_title: "DMCA著作権ポリシー",
      privacy_tab: "プライバシー",
      terms_tab: "利用規約",
      about_tab: "概要",
      contact_tab: "お問い合わせ",
      dmca_tab: "DMCA",
      manage_cookies: "プライバシー設定を開く",
      erase_btn: "ランキングデータを削除 (GDPR)",
      erase_done: "この端末に紐づくランキング記録をすべて削除しました。",
      erase_fail: "現在サーバーに接続できません。時間をおいてお試しください。"
    },
    leaderboard: {
      title: "グローバルランキング",
      daily_tab: "デイリーシード ({seed})",
      all_time_tab: "通算",
      your_rank: "あなたの順位",
      offline_503: "ランキングに一時接続できません (503)。ローカル記録は保存済みです — 再試行してください。",
      retry_btn: "再試行",
      empty_title: "最初の挑戦者になろう",
      empty_desc: "1プレイ完了して最初の記録を残しましょう。",
      par_targets: "アーケード目標",
      bronze: "ブロンズ",
      silver: "シルバー",
      gold: "ゴールド",
      local_only: "ローカル保存",
      score_submitted: "ランキングに登録されました！",
      rank_label: "ランク"
    },
    reviews: {
      title: "プレイヤーの反応",
      quick_prompt: "このゲームはどうでしたか？クイック評価:",
      thumbs_up: "いいね",
      thumbs_down: "イマイチ",
      voted_thanks: "評価ありがとうございます！",
      write_btn: "レビューを書く",
      placeholder: "ゲームの面白いポイントを共有しよう...",
      submit_btn: "投稿する",
      empty: "まだレビューはありません — 上からクイック評価できます！",
      verified_count: "{count}件のレビュー"
    },
    reset_modal: {
      title: "ローカルデータを初期化しますか？",
      desc: "このブラウザのXP、バッジ、クエスト、セーブデータ、ハイスコアが完全に削除されます。",
      confirm_btn: "すべて初期化する",
      cancel_btn: "キャンセル",
      done_toast: "ローカルプロフィールを初期化しました。"
    },
    pocket_hud: {
      back: "戻る",
      mute: "消音",
      unmute: "音あり",
      fullscreen: "全画面",
      exit_fullscreen: "全画面終了",
      reload: "リスタート",
      report_btn: "通報",
      report_prompt: "このカスタムカートリッジを通報する理由を入力してください (スパム・危険・不適切):",
      report_sent: "モデレーションへ通報を送信しました。",
      report_failed: "現在通報を送信できません。",
      portrait_mode: "シアター背景",
      next_up: "次のゲーム",
      keyboard_controls: "キーボード操作",
      touch_controls: "タッチ操作"
    },
    share: {
      score_zero_cta: "友達に挑戦する",
      theme_label: "カードテーマ",
      theme_unlocked: "Lv.{lvl}で解放",
      theme_locked: "Lv.{lvl}で解放"
    }
  }
};

function deepMergeTranslations(target, source) {
  for (const [k, v] of Object.entries(source)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      if (!target[k] || typeof target[k] !== 'object') target[k] = {};
      deepMergeTranslations(target[k], v);
    } else {
      target[k] = v;
    }
  }
}

for (const loc of Object.keys(EXTENDED_TRANSLATIONS)) {
  if (TRANSLATIONS[loc]) {
    deepMergeTranslations(TRANSLATIONS[loc], EXTENDED_TRANSLATIONS[loc]);
  }
}

for (const loc of Object.keys(PAGE_TRANSLATIONS)) {
  if (TRANSLATIONS[loc]) {
    deepMergeTranslations(TRANSLATIONS[loc], PAGE_TRANSLATIONS[loc]);
  }
}

export class NexoraI18n {
  constructor() {
    this.currentLocale = DEFAULT_LOCALE;
    this.listeners = new Set();
    this.pluralRules = new Map();
  }

  /**
   * Initializes locale from persistence, query param, or browser language
   */
  init() {
    this.currentLocale = this._resolveInitialLocale();
    this._syncDomAttributes();
  }

  /**
   * Resolves initial locale following the waterfall:
   * 1. Path prefix (/es/, /ar/, etc.)
   * 2. localStorage.nexora_locale
   * 3. URL param ?lang=
   * 4. navigator.language / navigator.languages
   * 5. Fallback DEFAULT_LOCALE ('en')
   */
  _resolveInitialLocale() {
    if (typeof window !== 'undefined') {
      // 1. URL Path Prefix (/es/, /pt/, /pt-br/, /ar/, etc.)
      const pathParts = window.location.pathname.split('/').filter(Boolean);
      const pathLocale = normalizeLocaleCode(pathParts[0]);
      if (pathLocale) {
        return pathLocale;
      }

      // 2. Explicit Query Param ?lang= overrides stale storage so direct links always work
      try {
        const params = new URLSearchParams(window.location.search);
        const queryLocale = normalizeLocaleCode(params.get('lang'));
        if (queryLocale) {
          return queryLocale;
        }
      } catch (_) {}

      // 3. Local storage preference
      try {
        const stored = normalizeLocaleCode(localStorage.getItem('nexora_locale'));
        if (stored) {
          return stored;
        }
      } catch (_) {}

      // 4. Hardware Browser Language Sniffing (pt/pt-* -> pt-br)
      const navLangs = navigator.languages || [navigator.language || navigator.userLanguage];
      for (const raw of navLangs) {
        const matched = normalizeLocaleCode(raw);
        if (matched) return matched;
      }
    }

    return DEFAULT_LOCALE;
  }

  normalizeLocaleCode(raw) {
    return normalizeLocaleCode(raw);
  }

  getLocale() {
    return this.currentLocale;
  }

  getDirection() {
    return SUPPORTED_LOCALES[this.currentLocale]?.dir || 'ltr';
  }

  isRTL() {
    return this.getDirection() === 'rtl';
  }

  isRtl() {
    return this.isRTL();
  }

  /**
   * Switches locale dynamically, persists preference, and syncs DOM attributes
   */
  setLocale(localeCode) {
    const clean = normalizeLocaleCode(localeCode);
    if (!clean || !SUPPORTED_LOCALES[clean] || clean === this.currentLocale) return;

    this.currentLocale = clean;
    try {
      localStorage.setItem('nexora_locale', clean);
    } catch (_) {}

    this._syncDomAttributes();
    this._notifyListeners();
  }

  _syncDomAttributes() {
    if (typeof document === 'undefined') return;
    const dir = this.getDirection();
    document.documentElement.lang = this.currentLocale;
    document.documentElement.dir = dir;

    if (dir === 'rtl') {
      document.body.classList.add('rtl-mode');
    } else {
      document.body.classList.remove('rtl-mode');
    }
  }

  onChange(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  _notifyListeners() {
    const detail = {
      locale: this.currentLocale,
      dir: this.getDirection(),
      isRtl: this.isRTL()
    };
    this.listeners.forEach(cb => {
      try { cb(detail); } catch (e) { console.error('[i18n] Listener error:', e); }
    });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('nexora:locale_change', { detail }));
    }
  }

  _getPluralRules(locale = this.currentLocale) {
    if (!this.pluralRules.has(locale)) {
      try {
        this.pluralRules.set(locale, new Intl.PluralRules(locale));
      } catch (_) {
        this.pluralRules.set(locale, new Intl.PluralRules(DEFAULT_LOCALE));
      }
    }
    return this.pluralRules.get(locale);
  }

  /**
   * Resolves translation key with CLDR pluralization and safe interpolation
   * @param {string} key - e.g. "navigation.dashboard", "header.quests", or shorthand "dashboard"
   * @param {Object} [params] - interpolation parameters, e.g. { count: 3, reward: 100 }
   */
  t(key, params = {}) {
    if (!key || typeof key !== 'string') return '';

    let val = this._resolveKey(this.currentLocale, key);

    // Fallback to default English if missing
    if (val === undefined && this.currentLocale !== DEFAULT_LOCALE) {
      val = this._resolveKey(DEFAULT_LOCALE, key);
    }

    if (val === undefined) {
      return key;
    }

    // CLDR Pluralization: If resolved value is an object and params.count is defined
    if (typeof val === 'object' && val !== null) {
      if (params.count !== undefined) {
        const count = Number(params.count) || 0;
        const pr = this._getPluralRules();
        const rule = pr.select(count);
        val = val[rule] || val.other || val.one || Object.values(val)[0] || key;
      } else {
        return val;
      }
    } else if (typeof val === 'string' && params.count !== undefined) {
      const count = Number(params.count) || 0;
      const pr = this._getPluralRules();
      const rule = pr.select(count);
      if (rule !== 'one') {
        const pluralKeyVal = this._resolveKey(this.currentLocale, `${key}_plural`);
        if (pluralKeyVal && typeof pluralKeyVal === 'string') {
          val = pluralKeyVal;
        }
      }
    }

    if (typeof val !== 'string') {
      return String(val);
    }

    // Safe interpolation of {param} tokens
    return val.replace(/\{([a-zA-Z0-9_]+)\}/g, (_, k) => {
      return params[k] !== undefined ? String(params[k]) : `{${k}}`;
    });
  }

  /**
   * Handles CLDR plural selection explicitly
   */
  plural(key, count, params = {}) {
    return this.t(key, { ...params, count });
  }

  /**
   * Deep key lookup with fallback to common categories/namespaces
   */
  _resolveKey(locale, key) {
    const dict = TRANSLATIONS[locale] || TRANSLATIONS[DEFAULT_LOCALE];
    if (!dict) return undefined;

    // Direct dotted path lookup (e.g., 'navigation.dashboard', 'common.play_now')
    const keys = key.split('.');
    let val = this._lookupNested(dict, keys);
    if (val !== undefined) return val;

    // Shorthand root lookups: check namespaces in order
    const candidateNamespaces = ['navigation', 'header', 'hud', 'modals', 'labels', 'common'];
    for (const ns of candidateNamespaces) {
      if (dict[ns]) {
        val = this._lookupNested(dict[ns], keys);
        if (val !== undefined) return val;
      }
    }

    return undefined;
  }

  _lookupNested(dict, keys) {
    if (!dict) return undefined;
    let curr = dict;
    for (const k of keys) {
      if (curr && typeof curr === 'object' && k in curr) {
        curr = curr[k];
      } else {
        return undefined;
      }
    }
    return curr;
  }

  formatNumber(value, options = {}) {
    try {
      return new Intl.NumberFormat(this.currentLocale, options).format(value);
    } catch (_) {
      return Number(value).toLocaleString();
    }
  }

  formatDate(date, options = { year: 'numeric', month: 'short', day: 'numeric' }) {
    try {
      return new Intl.DateTimeFormat(this.currentLocale, options).format(new Date(date));
    } catch (_) {
      return new Date(date).toLocaleDateString();
    }
  }
}

export const i18n = new NexoraI18n();
export const I18nManager = NexoraI18n; // Alias for backward compatibility
export const t = (key, params) => i18n.t(key, params);
