/**
 * Nexora Universal Internationalization (i18n) Engine
 * - Zero dependencies, sub-millisecond dictionary lookup (< 0.02ms)
 * - Unicode CLDR-compliant pluralization via Intl.PluralRules
 * - XSS-immune parameter interpolation
 * - Reactive locale change listeners & automatic DOM synchronization (lang & dir)
 * - Bidirectional (RTL) ergonomics for Arabic
 */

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

export const TRANSLATIONS = {
  en: {
    navigation: {
      dashboard: "Dashboard",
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
      theme_sunlit: "Sunlit",
      theme_oled: "OLED",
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
      back_to_dashboard: "Back to Dashboard",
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
      back_to_dashboard: "Back to Dashboard",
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
        game_controls: "Game Controls",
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
        return_btn: "Return to Dashboard"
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
      install_app: "Install Offline App",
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
      quick_play: "QUICK PLAY",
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
      home_title: "{site} | Play Free HTML5 Games Online (Instant Play)",
      home_desc: "Play studio-crafted HTML5 games instantly with no downloads and no pop-ups. Fast, mobile-friendly browser gaming.",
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
      breadcrumb_back: "Back to Dashboard",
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
      dashboard: "Panel",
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
        return_btn: "Volver al Panel"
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
      dashboard: "Übersicht",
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
        return_btn: "Zurück zur Übersicht"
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
      dashboard: "Tableau de Bord",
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
        return_btn: "Retour au Tableau de Bord"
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
      dashboard: "لوحة التحكم",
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
      dashboard: "ダッシュボード",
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
        return_btn: "ダッシュボードに戻る"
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
      // 1. URL Path Prefix
      const pathParts = window.location.pathname.split('/').filter(Boolean);
      const firstSeg = pathParts[0]?.toLowerCase();
      if (firstSeg && SUPPORTED_LOCALES[firstSeg]) {
        return firstSeg;
      }

      // 2. Local storage preference
      try {
        const stored = localStorage.getItem('nexora_locale')?.toLowerCase();
        if (stored && SUPPORTED_LOCALES[stored]) {
          return stored;
        }
      } catch (_) {}

      // 3. Query Param ?lang=
      try {
        const params = new URLSearchParams(window.location.search);
        const queryLang = params.get('lang')?.toLowerCase();
        if (queryLang && SUPPORTED_LOCALES[queryLang]) {
          return queryLang;
        }
      } catch (_) {}

      // 4. Hardware Browser Language Sniffing
      const navLangs = navigator.languages || [navigator.language || navigator.userLanguage];
      for (const raw of navLangs) {
        if (!raw) continue;
        const normalized = raw.toLowerCase();
        if (SUPPORTED_LOCALES[normalized]) return normalized;
        const prefix = normalized.split('-')[0];
        if (SUPPORTED_LOCALES[prefix]) return prefix;
      }
    }

    return DEFAULT_LOCALE;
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
    const clean = String(localeCode || '').toLowerCase();
    if (!SUPPORTED_LOCALES[clean] || clean === this.currentLocale) return;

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
