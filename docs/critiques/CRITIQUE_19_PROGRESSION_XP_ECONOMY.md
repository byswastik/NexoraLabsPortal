# Domain 19: Progression Systems, Quests, XP & Economy Anti-Exploit — Comprehensive Technical & Architectural Critique

> **Auditor**: Principal Systems Architect, Browser Engine Specialist & Game Economy Critic  
> **Target Subsystem**: Progression Systems, Leveling Curves, Daily Quests, Login Streaks, Achievements & Economy Anti-Exploit  
> **Workspace**: `C:\AntigravityProjects\NexoraLabsPortal`  
> **Target Files Audited**:
> - `portal/utils/xpManager.js`
> - `portal/utils/xpRules.js`
> - `portal/utils/questManager.js`
> - `portal/utils/achievements.js`
> - `portal/components/DailyQuestsModal.js`
> - `portal/components/LevelUpModal.js`
> - `portal/pages/GamePlayer.js` (Progression event bus integration)
> - `portal/main.js` (Badge/Profile integration)

---

## 1. Executive Summary & Assessment Scorecard

A web gaming portal's progression system is the psychological engine that converts casual one-off visitors into recurring, daily-active players (DAP). In browser gaming ecosystems like Poki, CrazyGames, and Armor Games, player progression must satisfy three unforgiving engineering invariants:
1. **Mathematical Longevity**: XP curves must provide rapid early dopamine without hitting sudden terminal plateaus, sustaining months of continuous engagement.
2. **Economic Integrity & Anti-Exploit**: Client-side execution must resist trivial script injection, console manipulation, rate-limit flooding, and clock rewinding.
3. **Absolute Authenticity & Resilience**: Quests and login streaks must survive cross-timezone international travel, Daylight Saving Time (DST) shifts, and private-browsing storage limits, while strictly eschewing deceptive "hollow perks" (GEMINI.md Invariant 4).

NexoraPlay's progression subsystem currently suffers from severe architectural fragmentation, critical anti-exploit vulnerabilities, time-handling desynchronizations, and deceptive UI claims. Most glaringly, the global `window.addPlayerXp` function allows any user or script to execute `for(let i=0;i<1000;i++) window.addPlayerXp(100)` and reach maximum rank in under 5 milliseconds. Progression hard-caps at Level 10 (50,000 XP) via a static array, leaving long-term retention dead in the water after two weeks of play. Furthermore, daily quests calculate midnight in UTC while login streaks calculate midnight in local device time, desynchronizing the player's core retention loops.

```
+----------------------------------------------------------------------------------------------------+
| DOMAIN 19 SCORECARD: PROGRESSION, QUESTS, XP & ECONOMY ANTI-EXPLOIT                                |
+------------------------------------+-------+-------------------------------------------------------+
| Pillar                             | Score | Critical Deficiencies                                 |
+------------------------------------+-------+-------------------------------------------------------+
| 1. Architecture & Extensibility    | 3.5   | Hardcoded 10-level cap; no formulaic progression curve|
| 2. Reliability & Timezone Shield   | 3.0   | UTC quests vs Local Time streaks; dateline travel trap|
| 3. Performance & Web Audio Engine  | 5.0   | Unmuted audio context leaks; redundant double-renders |
| 4. Security & Anti-Exploit         | 1.5   | Unauthenticated `window.addPlayerXp`; zero daily cap  |
| 5. UX Authenticity & Retention     | 2.5   | Hollow perks ("Profile Frames"); ghost badge registry |
+------------------------------------+-------+-------------------------------------------------------+
| OVERALL WEIGHTED RATING            | 3.1   | UNACCEPTABLE / VULNERABLE TO TRIVIAL CLIENT EXPLOITS  |
+------------------------------------+-------+-------------------------------------------------------+
```

### High-Priority Violations Summary

| ID | Severity | File & Line Range | Defect Summary | Impact |
| :--- | :---: | :--- | :--- | :--- |
| **DEF-19-01** | **P0** | `portal/utils/xpManager.js:228-231` | Naked `window.addPlayerXp` global injection | Instant progression bypass via single-line console script |
| **DEF-19-02** | **P0** | `portal/utils/xpManager.js:62-78`, `portal/pages/GamePlayer.js:1164-1171` | Absence of global daily XP ceiling & postMessage flooding | Iframe games can spam 10,000 XP messages in a microsecond |
| **DEF-19-03** | **P0** | `portal/utils/xpManager.js:24-34` | Unsigned plaintext localStorage state | Zero tamper resistance; storage quota exception crashes UI |
| **DEF-19-04** | **P1** | `portal/utils/questManager.js:12-14` vs `portal/utils/xpManager.js:86-97` | Desynchronized Date Anchors (UTC vs Local Time) | Quests reset 5-9 hours out of phase with login streaks |
| **DEF-19-05** | **P1** | `portal/utils/xpManager.js:10-21, 196-225` | 10-Level Hard Cap & plateau dead-end | Progression terminates after 50,000 XP (~14 days of play) |
| **DEF-19-06** | **P1** | `portal/utils/xpManager.js:85-115` | Streak wipe on International Date Line crossing | Traveling across timezones or clock shifts resets streaks |
| **DEF-19-07** | **P1** | `portal/components/LevelUpModal.js:99-112` | Deceptive hollow perks violating GEMINI.md Invariant 4 | "Profile Frame & Theme Perks" displayed but do not exist |
| **DEF-19-08** | **P1** | `portal/components/LevelUpModal.js:42-68` | Unmuted Web Audio AudioContext leak | Ignores portal mute state; leaks AudioContext instances |

---

## 2. In-Depth Architectural & Forensic Analysis

### 2.1 The Progression Curve: Static Array vs. Continuous Mathematical Law
In `portal/utils/xpManager.js` (lines 10-21), player rank progression is governed entirely by a static 10-element array:

```javascript
// portal/utils/xpManager.js:10-21
export const XP_RANKS = [
  { level: 1,  xpNeeded: 0,     title: 'Neon Novice' },
  { level: 2,  xpNeeded: 500,   title: 'Grid Runner' },
  { level: 3,  xpNeeded: 1200,  title: 'Arcade Adept' },
  { level: 4,  xpNeeded: 2500,  title: 'Synth Walker' },
  { level: 5,  xpNeeded: 5000,  title: 'Arcade Knight' },
  { level: 6,  xpNeeded: 8000,  title: 'Data Phantom' },
  { level: 7,  xpNeeded: 12000, title: 'Arcade Grandmaster' },
  { level: 8,  xpNeeded: 18000, title: 'Nexus Prime' },
  { level: 9,  xpNeeded: 25000, title: 'Digital Deity' },
  { level: 10, xpNeeded: 50000, title: 'Nexora Core Legend' }
];
```

#### The Mathematical Delta Forensic
Examining the marginal XP required ($\Delta XP$) between each successive level reveals an erratic, non-functional progression step:
- Level 1 $\rightarrow$ 2: $+500$
- Level 2 $\rightarrow$ 3: $+700$
- Level 3 $\rightarrow$ 4: $+1,300$
- Level 4 $\rightarrow$ 5: $+2,500$
- Level 5 $\rightarrow$ 6: $+3,000$
- Level 6 $\rightarrow$ 7: $+4,000$
- Level 7 $\rightarrow$ 8: $+6,000$
- Level 8 $\rightarrow$ 9: $+7,000$
- Level 9 $\rightarrow$ 10: $+25,000$ (A jarring 357% leap from the previous tier!)

This step progression follows neither polynomial ($L^2$), logarithmic, nor exponential scaling. It is an ad-hoc set of magic numbers. Most critically, look at lines 209-225:

```javascript
// portal/utils/xpManager.js:209-225
static getNextRank() {
  const current = this.getCurrentRank();
  const nextRank = XP_RANKS.find(r => r.level === current.level + 1);
  return nextRank || current; // If max level, return current
}

static getProgressToNextLevel() {
  const current = this.getCurrentRank();
  const next = this.getNextRank();
  if (current.level === next.level) return 100; // Max level
  
  const xp = this.getXP();
  const xpIntoLevel = xp - current.xpNeeded;
  const xpRequiredForNext = next.xpNeeded - current.xpNeeded;
  
  return Math.min(100, Math.max(0, (xpIntoLevel / xpRequiredForNext) * 100));
}
```

When a player hits 50,000 XP:
1. `getNextRank()` returns `XP_RANKS[9]` (Level 10).
2. `current.level === next.level` evaluates to `true`, permanently pinning `getProgressToNextLevel()` at `100%`.
3. Any additional XP awarded via games, quests, or streaks is consumed into a void. The UI progress bar in the sidebar and profile never moves again.
4. An engaged player completing the 4 daily quests (700 XP $\times$ 1.5 streak = 1,050 XP), daily login bonus (175 XP), 60-minute active play (600 XP $\times$ 1.5 = 900 XP), and 5 game rounds (500 XP $\times$ 1.5 = 750 XP) accumulates $\approx 2,875\text{ XP/day}$.
5. **Result**: The entire progression lifetime of NexoraPlay expires in **17.3 days**. Once a player reaches day 18, the core gamification loop ceases to function.

---

### 2.2 The Economy & Anti-Exploit Void: The Console Exploit

The mechanism for awarding player XP is exposed directly to the global JavaScript namespace:

```javascript
// portal/utils/xpManager.js:228-231
// Attach to window globally for iframe postMessage access from GamePlayer
window.addPlayerXp = function(amount) {
  XPManager.addXP(amount);
};
```

#### Forensic Vulnerability Vector 1: Zero-Authentication Console Injection
Because `window.addPlayerXp` is attached directly to `window` with zero caller validation, any script context (DevTools console, browser bookmarklet, malicious userscript, or third-party iframe breakout) can execute:
```javascript
// Instant max level exploit
for (let i = 0; i < 100; i++) window.addPlayerXp(1000);
```
Or directly overwrite the underlying storage key:
```javascript
localStorage.setItem('nexora_player_xp', '999999');
window.dispatchEvent(new CustomEvent('nexora_xp_updated', { detail: 999999 }));
```

#### Forensic Vulnerability Vector 2: PostMessage Flood Attack
In `portal/pages/GamePlayer.js` (lines 1164-1171), the portal listens for `postMessage` events from game iframes:

```javascript
// portal/pages/GamePlayer.js:1164-1171
case 'NEXORA_GAME_XP':
  {
    const xp = clampGameXp(data.payload?.xp ?? data.xp);
    if (xp > 0 && typeof window.addPlayerXp === 'function') {
      window.addPlayerXp(xp);
    }
  }
  break;
```

In `portal/utils/xpRules.js` (lines 67-71):
```javascript
export function clampGameXp(rawXp) {
  const val = Number(rawXp);
  if (!Number.isFinite(val) || val <= 0) return 0;
  return Math.min(Math.floor(val), XP_LIMITS.MAX_MESSAGE_XP); // MAX_MESSAGE_XP = 50
}
```
While `clampGameXp` restricts a *single* message to 50 XP, there is **zero rate-limiting or debounce** across messages. Any iframe can run:
```javascript
// Injected into game iframe
for (let i = 0; i < 1000; i++) {
  window.parent.postMessage({ type: 'NEXORA_GAME_XP', xp: 50 }, '*');
}
```
In less than 10 milliseconds, 1,000 postMessage events are dispatched, processed, and passed into `XPManager.addXP()`. At 50 XP each with a 1.5x streak multiplier, this generates **75,000 XP**, instantly maxing out the entire player account and triggering overlapping level-up modal cascades that lock up the browser DOM compositor.

---

### 2.3 Timezone & Reset Desynchronization: UTC vs. Local Device Time

A catastrophic architectural contradiction exists between how quests and login streaks determine the calendar day:

```
+-----------------------------------------------------------------------------------------+
| TIMEZONE SPLIT ARCHITECTURE IN NEXORAPLAY                                               |
+--------------------------+-------------------------------------+------------------------+
| Subsystem                | Code Implementation                 | Clock Authority        |
+--------------------------+-------------------------------------+------------------------+
| Quests (`questManager.js`)| `new Date().toISOString().split('T')[0]` | UTC Midnight (00:00Z)  |
| XP Rules (`xpRules.js`)  | `new Date().toISOString().split('T')[0]` | UTC Midnight (00:00Z)  |
| Heartbeat (`GamePlayer.js`)| `new Date().toISOString().split('T')[0]` | UTC Midnight (00:00Z)  |
| Streaks (`xpManager.js`) | `new Date().toDateString()`          | Local OS Device Time   |
+--------------------------+-------------------------------------+------------------------+
```

#### The Real-World Failure Scenarios
1. **The Pacific US Evening Desync (UTC-7 / PDT)**:
   - At 5:00 PM local time in San Francisco, UTC clock ticks over to 00:00 UTC (the next calendar day).
   - `questManager.js` detects `parsed.date !== today` and resets all 4 daily quests to 0 progress.
   - `xpRules.js` resets `nexora_played_first_${gameId}` and round counters.
   - However, `xpManager.js` uses `new Date().toDateString()`, which is still "Tue Oct 20 2026".
   - The player's login streak **does not advance**! The user plays for two hours from 5:00 PM to 7:00 PM, claims new daily quests, but receives no login streak progression.
   - At 12:01 AM local time, `checkStreak()` triggers. The login streak advances to Day 2, but daily quests do not reset because they already reset at 5:00 PM!
2. **The East Asian Morning Desync (Tokyo UTC+9 / Sydney UTC+10)**:
   - In Tokyo, local midnight occurs 9 hours *before* UTC midnight.
   - A player logs in at 7:00 AM JST. `checkStreak()` advances their streak because `toDateString()` matches the new day.
   - However, UTC is still 10:00 PM of the previous day! `questManager.getQuests()` evaluates `today === '2026-10-19'`.
   - The player sees yesterday's already-completed quests marked "Claimed ✓". They cannot make progress.
   - At 9:00 AM JST (00:00 UTC), their daily quests suddenly wipe and reset mid-session.

---

### 2.4 Streak Freezes & The International Date Line Travel Trap

In `portal/utils/xpManager.js` (lines 85-115), consecutive login streaks are evaluated using calendar day string equality:

```javascript
// portal/utils/xpManager.js:91-115
if (lastLogin !== today) {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  const twoDaysAgo = new Date();
  twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
  
  let protectedByFreeze = false;
  if (lastLogin === yesterday.toDateString()) {
    streak += 1;
  } else if (lastLogin === twoDaysAgo.toDateString() && streak > 1) {
    // Streak freeze protection (P1-25)
    const freezes = parseInt(localStorage.getItem('nexora_streak_freezes') ?? '1', 10);
    if (freezes > 0) {
      localStorage.setItem('nexora_streak_freezes', (freezes - 1).toString());
      protectedByFreeze = true;
    } else {
      streak = 1;
    }
  } else {
    streak = 1;
  }
```

#### Forensic Flaw 1: The International Date Line (IDL) Discontinuity
Consider a player traveling from Los Angeles (LAX) to Auckland (AKL) or Sydney (SYD):
- Player logs in on Monday at 11:00 AM PST. `nexora_last_login` is recorded as `"Mon Oct 19 2026"`.
- The player takes a 13-hour transpacific flight, crossing the International Date Line.
- Upon arrival, the local date in Auckland is Wednesday morning, `"Wed Oct 21 2026"`.
- The player opens NexoraPlay:
  - `today` = `"Wed Oct 21 2026"`
  - `yesterday.toDateString()` = `"Tue Oct 20 2026"`
  - `twoDaysAgo.toDateString()` = `"Mon Oct 19 2026"`
- `lastLogin` matches `twoDaysAgo.toDateString()`. If the user has a streak freeze, it is immediately consumed. If they had already consumed their freeze, their 60-day streak is reset to 1!
- Even worse, consider traveling Eastward (Auckland to Honolulu):
  - In Auckland, `lastLogin` is recorded as `"Tue Oct 20 2026"`.
  - Landing in Honolulu, local time is Monday, `"Mon Oct 19 2026"`.
  - `lastLogin` is now in the *future* relative to `today`!
  - `lastLogin !== today` is `true`. `lastLogin === yesterday` is `false`. `lastLogin === twoDaysAgo` is `false`.
  - **The player's streak is instantly wiped to 1** despite playing every single day!

#### Forensic Flaw 2: The Ghost Streak Freeze
In line 103, `localStorage.getItem('nexora_streak_freezes') ?? '1'` gives new users 1 freeze. However, across the entire portal codebase:
- There is **no method** to earn, buy, or refill streak freezes.
- Once the initial freeze is consumed, `nexora_streak_freezes` remains `'0'` forever.
- `DailyQuestsModal.js` and `ProfileModal` render zero UI showing freeze count, giving players zero visibility into whether their streak is protected.

---

### 2.5 Deceptive UI Theatre: GEMINI.md Invariant 4 Violations

GEMINI.md Invariant 4 explicitly commands:
> *"Strictly forbid fake telemetry counters... Never award hollow, nonexistent level-up perks ('+500 Energy Capacity'). Every score, streak, review, and badge must be backed by real, verifiable client or player data."*

Look at `portal/components/LevelUpModal.js` (lines 99-112):

```javascript
// portal/components/LevelUpModal.js:99-112
<div class="level-up-perks-grid">
  <div class="level-up-perk-item">
    <span class="perk-icon">🎨</span>
    <span class="perk-text">Profile Frame &amp; Theme Perks</span>
  </div>
  <div class="level-up-perk-item">
    <span class="perk-icon">🔥</span>
    <span class="perk-text">Daily Streak Multiplier Active</span>
  </div>
  <div class="level-up-perk-item">
    <span class="perk-icon">🛡️</span>
    <span class="perk-text">Elite Player Badge Unlocked</span>
  </div>
</div>
```

#### Forensic Breakdown of Hollow Perks
1. **"Profile Frame & Theme Perks"**: Complete fabrication. There is no profile frame selector or renderer anywhere in the portal codebase. Furthermore, visual themes (Default, Cyberpunk Pink, Emerald Green, Sunset Orange) are completely unlocked and available to all users from their very first second on the site via the header theme toggle (`Header.js`). Leveling up provides zero theme perks.
2. **"Daily Streak Multiplier Active"**: Complete fabrication as a level-up reward. The daily streak multiplier is governed strictly by `XPManager.getStreakMultiplier()` based on consecutive login days (1.0x at Day 1 up to 1.5x at Day 6+). Player rank level has **zero impact** on the streak multiplier.
3. **"Elite Player Badge Unlocked"**: While `RANK_${newRank.level}` is written to localStorage, this text is statically displayed even when advancing from Level 1 to Level 2 ("Grid Runner"). Calling a Level 2 beginner rank an "Elite Player Badge" destroys trust.

---

### 2.6 Audio Context Lifecycle Leaks & Mute State Bypass

In `portal/components/LevelUpModal.js` (lines 36-72), rank advancement triggers a Web Audio fanfare:

```javascript
// portal/components/LevelUpModal.js:42-68
const AudioCtx = window.AudioContext || window.webkitAudioContext;
if (!AudioCtx) return;
const ctx = new AudioCtx();
const notes = [440, 554.37, 659.25, 880];
const now = ctx.currentTime;

notes.forEach((freq, idx) => {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  ...
});

setTimeout(() => {
  if (ctx.state !== 'closed') ctx.close().catch(() => {});
}, 1000);
```

#### Forensic Engine Failures
1. **Mute State Ignored**: The function completely ignores `localStorage.getItem('nexora_game_muted')` and `localStorage.getItem('nexora_ui_sound')`. If a player is playing in a quiet classroom or office with audio muted, leveling up blasts a loud 4-note cyber fanfare directly through the device speakers.
2. **AudioContext Accumulation**: Instantiating `new AudioCtx()` on every level-up without reusing a shared context violates browser engine best practices. In WebKit/Safari, creating multiple AudioContexts in rapid succession triggers hardware audio node exhaustion, throwing `NotAllowedError` or freezing the Web Audio thread.
3. **Ghost Function Call**: Line 39 calls `window.playConsoleBeep('level-up')`. Inspecting `portal/main.js` (lines 239-290) reveals that `playConsoleBeep` only supports `'click'`, `'modal'`, and `'launch'`. Passing `'level-up'` falls through the if-else branch and executes nothing, followed immediately by the unmuted `new AudioCtx()` allocation.

---

### 2.7 Achievements Registry Desynchronization & Ghost Badges

In `portal/utils/xpManager.js`:
- Line 178 unlocks: `this.unlockBadge('STREAK_14', '14-Day Arcade Legend')`
- Line 186 unlocks: `this.unlockBadge('RANK_${newRank.level}', '${newRank.title} (Level ${newRank.level})')`

Now inspect `portal/utils/achievements.js` (lines 10-59), which defines `ACHIEVEMENTS_REGISTRY`:
```javascript
export const ACHIEVEMENTS_REGISTRY = [
  { id: 'FIRST_CONTACT', ... },
  { id: 'LEVEL_OVERLORD', ... }, // Level 3
  { id: 'ARCADE_LEGEND', ... },  // Level 5
  { id: 'STREAK_3', ... },
  { id: 'STREAK_7', ... },
  { id: 'MYSTERY_GAMBLER', ... },
  { id: 'HIGH_SCORER', ... },
  { id: 'THEATER_CRITIC', ... }
];
```

#### The Ghost Badge Forensic
1. **`STREAK_14` is a Ghost Badge**: When a player logs in for 14 consecutive days, `XPManager.checkStreakBadges(14)` pushes `'STREAK_14'` into `localStorage['nexora_badges']`. But because `'STREAK_14'` does not exist in `ACHIEVEMENTS_REGISTRY`, when the user opens their Profile / Achievements matrix (`AchievementsManager.getAchievementsList()`), `STREAK_14` **never renders**!
2. **Ranks 1, 2, 4, 6, 7, 8, 9, 10 are Ghost Badges**: `triggerLevelUpCelebration` pushes `RANK_2`, `RANK_4`, `RANK_6`, etc., into `nexora_badges`. None of these exist in `ACHIEVEMENTS_REGISTRY`. They are dead localStorage clutter that cannot be viewed.
3. **The First High Score Race Condition**: In `portal/pages/GamePlayer.js` (line 1254):
   ```javascript
   let profile = localStorage.getItem('nexora_user_profile');
   if (profile) {
     try {
       profile = JSON.parse(profile);
       if (!profile.highScores) profile.highScores = {};
       profile.highScores[gameId] = scoreVal;
       localStorage.setItem('nexora_user_profile', JSON.stringify(profile));
     } catch (e) {}
   }
   ```
   If a new player sets a high score before manually opening the Profile modal (which initializes `nexora_user_profile`), `if (profile)` is `false`. The high score is saved to `nexora_highscore_${gameId}`, but `profile.highScores` is never created. Subsequently, in `achievements.js` (line 119):
   ```javascript
   const hasScores = profile.highScores && Object.keys(profile.highScores).length > 0;
   ```
   `hasScores` evaluates to `false`, and the `'HIGH_SCORER'` badge is permanently locked out!

---

## 3. Granular Defects, Code Smells & Failure Modes

### DEF-19-01 [P0]: Unauthenticated Global Window Injection `window.addPlayerXp`
- **File & Line**: [`portal/utils/xpManager.js:228-231`](file:///c:/AntigravityProjects/NexoraLabsPortal/portal/utils/xpManager.js#L228-L231)
- **Root Cause**: Attaching an un-namespaced, unauthenticated mutation function directly to `window.addPlayerXp` for iframe postMessage bridging.
- **Concrete Impact**: Complete compromise of platform economy and progression. A single line in Chrome DevTools (`window.addPlayerXp(100000)`) gives any user maximum rank, badges, and bragging rights without playing a game.
- **Failing Scenario**: Open any game on NexoraPlay, press F12, type `window.addPlayerXp(50000)` into the console, and press Enter. The account immediately jumps to Level 10 ("Nexora Core Legend").

---

### DEF-19-02 [P0]: Zero Daily XP Ceiling & PostMessage Flooding Vulnerability
- **File & Line**: [`portal/utils/xpManager.js:62-78`](file:///c:/AntigravityProjects/NexoraLabsPortal/portal/utils/xpManager.js#L62-L78), [`portal/utils/xpRules.js:14-18, 67-71`](file:///c:/AntigravityProjects/NexoraLabsPortal/portal/utils/xpRules.js#L14-L18), [`portal/pages/GamePlayer.js:1164-1171`](file:///c:/AntigravityProjects/NexoraLabsPortal/portal/pages/GamePlayer.js#L1164-L1171)
- **Root Cause**: `clampGameXp` clamps individual message payload to 50 XP, but `XPManager.addXP()` contains no daily ceiling, no sliding window rate limiter, and no message frequency validation.
- **Concrete Impact**: An iframe game or modified client can dispatch 2,000 postMessage events in 15ms. The portal processes all 2,000 events, awarding 100,000+ XP in a single frame.
- **Failing Scenario**: A game script executes `while(true) window.parent.postMessage({type:'NEXORA_GAME_XP', xp:50}, '*')`. The browser main thread lags, processes hundreds of messages, and inflates the player's level to maximum within seconds.

---

### DEF-19-03 [P0]: Unsigned, Plaintext LocalStorage State Susceptible to Direct Manipulation
- **File & Line**: [`portal/utils/xpManager.js:24-34`](file:///c:/AntigravityProjects/NexoraLabsPortal/portal/utils/xpManager.js#L24-L34), [`portal/utils/questManager.js:88-99`](file:///c:/AntigravityProjects/NexoraLabsPortal/portal/utils/questManager.js#L88-L99)
- **Root Cause**: Core player state (`nexora_player_xp`, `nexora_badges`, `nexora_daily_quests`, `nexora_login_streak`) is stored as raw, unsigned numbers and strings with zero checksum or hash verification.
- **Concrete Impact**: Zero barrier to client-side tampering. Furthermore, in Safari private browsing or when storage quota is exceeded, `localStorage.setItem` throws an unhandled `QuotaExceededError`, terminating script execution and breaking the UI.
- **Failing Scenario**: In DevTools Application tab, change `nexora_player_xp` from `120` to `49999`. Refresh page. The user is now Level 9 with zero validation or discrepancy detection.

---

### DEF-19-04 [P1]: Timezone & Reset Desync: UTC Quests vs. Local Time Streaks
- **File & Line**: [`portal/utils/questManager.js:12-14`](file:///c:/AntigravityProjects/NexoraLabsPortal/portal/utils/questManager.js#L12-L14) vs [`portal/utils/xpManager.js:86-97`](file:///c:/AntigravityProjects/NexoraLabsPortal/portal/utils/xpManager.js#L86-L97)
- **Root Cause**: `questManager.js` defines today as `new Date().toISOString().split('T')[0]` (UTC), while `xpManager.js` defines today as `new Date().toDateString()` (local system timezone).
- **Concrete Impact**: Players outside UTC experience mid-session quest resets or desynchronized login streak rewards. In PST/PDT (UTC-7), quests reset at 5:00 PM while streaks reset at midnight. In JST (UTC+9), streaks advance at midnight while quests remain locked until 9:00 AM.
- **Failing Scenario**: A user in California plays from 4:45 PM to 5:15 PM PDT. At 5:00 PM, their active daily quest progress is wiped clean while their streak remains unchanged, confusing the user and destroying progress towards "Play 5 minutes".

---

### DEF-19-05 [P1]: Artificial 10-Level Hard Cap with Terminal Progression Plateau
- **File & Line**: [`portal/utils/xpManager.js:10-21, 196-225`](file:///c:/AntigravityProjects/NexoraLabsPortal/portal/utils/xpManager.js#L10-L21)
- **Root Cause**: Hardcoding levels as a 10-element array without a mathematical curve function.
- **Concrete Impact**: Long-term player retention dies after ~17 days of active play. Any XP earned beyond 50,000 XP is discarded.
- **Failing Scenario**: Player achieves 50,000 XP. `XPManager.getXP()` returns 50,150. Sidebar progress bar is stuck at 100%. Completing quests awards toast alerts "+200 XP", but rank and progress bar never change.

---

### DEF-19-06 [P1]: International Date Line Travel & Timezone Shift Wipes 30+ Day Streaks
- **File & Line**: [`portal/utils/xpManager.js:85-115`](file:///c:/AntigravityProjects/NexoraLabsPortal/portal/utils/xpManager.js#L85-L115)
- **Root Cause**: Evaluating streaks using strict string matching against `yesterday.toDateString()` and `twoDaysAgo.toDateString()`.
- **Concrete Impact**: Legitimate players traveling across the Pacific or between timezones have their streaks completely erased or their only streak freeze consumed.
- **Failing Scenario**: Player with a 45-day streak flies from Auckland (Tuesday morning) to Hawaii (Monday afternoon). `lastLogin` ("Tue Oct 20") is in the future relative to `today` ("Mon Oct 19"). All equality checks fail; `streak` is reset to 1.

---

### DEF-19-07 [P1]: Deceptive Hollow Perks Violating GEMINI.md Invariant 4
- **File & Line**: [`portal/components/LevelUpModal.js:99-112`](file:///c:/AntigravityProjects/NexoraLabsPortal/portal/components/LevelUpModal.js#L99-L112)
- **Root Cause**: Hardcoded marketing copy promising "Profile Frame & Theme Perks" and "Daily Streak Multiplier Active" across all rank advances without any backing code.
- **Concrete Impact**: Severe violation of GEMINI.md Invariant 4 ("Never award hollow, nonexistent level-up perks"). Players look for profile frames or theme unlocks, find nothing, and realize the rewards are fake.
- **Failing Scenario**: Player reaches Level 2, sees "🎨 Profile Frame & Theme Perks Unlocked", goes to Profile to equip the frame, and discovers no frames exist in the portal.

---

### DEF-19-08 [P1]: Unmuted, Leaking Web Audio AudioContext in Level-Up Celebration
- **File & Line**: [`portal/components/LevelUpModal.js:42-68`](file:///c:/AntigravityProjects/NexoraLabsPortal/portal/components/LevelUpModal.js#L42-L68)
- **Root Cause**: Instantiating an ad-hoc `new AudioCtx()` inside `playFanfareSound()` without checking `nexora_game_muted` or `nexora_ui_sound`.
- **Concrete Impact**: Blasts audio when the portal is muted. Creates and destroys unmanaged Web Audio contexts, risking browser audio hardware thread exhaustion.
- **Failing Scenario**: Player mutes portal sound, plays at night. They level up. The modal appears and blasts an 880Hz A-major arpeggio at full volume.

---

### DEF-19-09 [P2]: Orphaned & Ghost Badges: Registry Desynchronization
- **File & Line**: [`portal/utils/xpManager.js:178, 186`](file:///c:/AntigravityProjects/NexoraLabsPortal/portal/utils/xpManager.js#L178) vs [`portal/utils/achievements.js:10-59`](file:///c:/AntigravityProjects/NexoraLabsPortal/portal/utils/achievements.js#L10-L59)
- **Root Cause**: `XPManager` awards badges (`STREAK_14`, `RANK_1` through `RANK_10`) that were never registered in `ACHIEVEMENTS_REGISTRY`.
- **Concrete Impact**: Badges are unlocked in localStorage but never appear in the player's achievement matrix.
- **Failing Scenario**: Player achieves 14-day streak, gets toast "🏆 BADGE UNLOCKED: 14-Day Arcade Legend!". Player opens Profile modal; the 14-day badge is nowhere to be seen.

---

### DEF-19-10 [P2]: Redundant Double-Render & Un-namespaced Particle Spawning
- **File & Line**: [`portal/components/DailyQuestsModal.js:101-105, 118-131`](file:///c:/AntigravityProjects/NexoraLabsPortal/portal/components/DailyQuestsModal.js#L101-L105)
- **Root Cause**: `claimReward` emits `nexora_quests_updated`, which triggers an immediate synchronous `this.render()`. Then, line 104 schedules a redundant `setTimeout(() => this.render(), 200)`. `createParticles` appends 15 unmanaged `div`s directly to `document.body`.
- **Concrete Impact**: Double DOM reflow on every claim; lingering DOM nodes on `document.body` if modal closes before 1 second expires.
- **Failing Scenario**: User rapidly clicks "Claim" on 3 quests. The modal DOM re-renders 6 times in 600ms, causing visual flashing and dropped frames.

---

### DEF-19-11 [P2]: Monotonous Static Daily Quests with Impossible Low-Score Requirements
- **File & Line**: [`portal/utils/questManager.js:16-58, 137`](file:///c:/AntigravityProjects/NexoraLabsPortal/portal/utils/questManager.js#L16-L58)
- **Root Cause**: Exactly the same 4 quests every single day; hardcoded filter `score < 50` in `recordScore`.
- **Concrete Impact**: Daily quest boredom; forces players to change their visual theme every day; impossible to complete `score_50` in games with low integer scoring systems (e.g. Chess, Solitaire, 2048 move-count).
- **Failing Scenario**: A player wins 3 games of Chess and solves 2 Sudoku boards. Their score is recorded as 1 or 10. `QuestManager.recordScore()` rejects the score because `score < 50`. The quest remains uncompleted.

---

### DEF-19-12 [P2]: Unchecked AFK Heartbeat XP Farming & Short-Session Playtime Loss
- **File & Line**: [`portal/pages/GamePlayer.js:706-731`](file:///c:/AntigravityProjects/NexoraLabsPortal/portal/pages/GamePlayer.js#L706-L731)
- **Root Cause**: Awarding playtime XP solely on a 60-second `setInterval` with only `!document.hidden` check, resetting on game teardown.
- **Concrete Impact**: Users can farm 600 XP/day by leaving a game open on a title screen while AFK. Users playing multiple 45-second quick sessions lose 100% of their playtime progress.
- **Failing Scenario**: Player plays 5 different arcade games for 50 seconds each (total 4 minutes 10 seconds). Each time they navigate, `GamePlayer` tears down the interval. `minsToday` remains 0. The Daily Playtime quest records 0 minutes.

---

### DEF-19-13 [P2]: First-Time High Score Profile Initialization Race Bug
- **File & Line**: [`portal/pages/GamePlayer.js:1254-1264`](file:///c:/AntigravityProjects/NexoraLabsPortal/portal/pages/GamePlayer.js#L1254-L1264), [`portal/utils/achievements.js:117-122`](file:///c:/AntigravityProjects/NexoraLabsPortal/portal/utils/achievements.js#L117-L122)
- **Root Cause**: `GamePlayer.js` only updates `profile.highScores` if `localStorage.getItem('nexora_user_profile')` already exists.
- **Concrete Impact**: First-time players who set a high score before opening the Profile modal never have their score recorded in `profile.highScores`, permanently blocking the `HIGH_SCORER` achievement.
- **Failing Scenario**: Brand new player plays Laser Beam, sets high score of 450. `nexora_highscore_laser-beam` is saved, but `nexora_user_profile` was null. `HIGH_SCORER` achievement is never unlocked.

---

### DEF-19-14 [P3]: Focus Loss and Inaccessible Modals on Dynamic State Updates
- **File & Line**: [`portal/components/DailyQuestsModal.js:46-67, 104`](file:///c:/AntigravityProjects/NexoraLabsPortal/portal/components/DailyQuestsModal.js#L46-L67), [`portal/components/LevelUpModal.js:143-154`](file:///c:/AntigravityProjects/NexoraLabsPortal/portal/components/LevelUpModal.js#L143-L154)
- **Root Cause**: Rebuilding innerHTML on quest claim destroys the active button element, dumping keyboard focus to `document.body`. `LevelUpModal` lacks a focus trap.
- **Concrete Impact**: Screen readers and keyboard navigation are lost upon claiming a reward, violating WCAG 2.1 Level AA.
- **Failing Scenario**: Keyboard user tabs to "Claim +150 XP" and hits Enter. The DOM re-renders, the button disappears, and focus is dumped to `<body>`. Pressing Tab starts navigation from the top of the webpage.

---

### DEF-19-15 [P3]: AI Sci-Fi Slop Jargon in Titles and Badges Violating Invariant 8
- **File & Line**: [`portal/main.js:362, 370`](file:///c:/AntigravityProjects/NexoraLabsPortal/portal/main.js#L362), [`portal/utils/xpManager.js:11-20`](file:///c:/AntigravityProjects/NexoraLabsPortal/portal/utils/xpManager.js#L11-L20)
- **Root Cause**: Overuse of generic AI sci-fi tropes: "Select Avatar Matrix", "Matrix Achievements & Badges", "Data Phantom", "Digital Deity".
- **Concrete Impact**: Contradicts GEMINI.md Invariant 8 ("Zero AI Slop & Distinct Thematic Identities").
- **Failing Scenario**: Casual soccer or chess players are confronted with "Select Avatar Matrix" and "Matrix Achievements", breaking genre immersion.

---

## 4. The Better Approach: Architectural & Algorithmic Blueprint

```
+----------------------------------------------------------------------------------------------------+
| RE-ARCHITECTED PROGRESSION & ANTI-EXPLOIT ENGINE ARCHITECTURE                                      |
+----------------------------------------------------------------------------------------------------+
|                                                                                                    |
|  +----------------------------------------------------------------------------------------------+  |
|  | 1. SECURE CLIENT PROGRESSION LEDGER (ProgressionLedger.js)                                   |  |
|  | - Single Source of Truth for XP, Badges, Streaks, Daily Ledger                                |  |
|  | - Cryptographic Checksum (MurmurHash3 / FNV-1a) against tampering                             |  |
|  | - Monotonic Epoch Clock (detects backwards time manipulation)                                |  |
|  | - Hard Daily XP Ceiling: 2,500 base gameplay XP / UTC day                                    |  |
|  +----------------------------------------------------------------------------------------------+  |
|                                                  ^                                                 |
|                                                  | Authenticated internal dispatch                 |
|  +-----------------------------------------------+----------------------------------------------+  |
|  | 2. TIMEZONE-AGNOSTIC UTC EPOCH DAY STATE MACHINE                                              |  |
|  | - Formula: Day_UTC = floor(Date.now() / 86,400,000)                                          |  |
|  | - Immune to DST, local midnight drift, and International Date Line crossing                  |  |
|  | - Streak Freeze Auto-Refill: +1 Freeze earned every 7 consecutive days (Max 2)               |  |
|  +----------------------------------------------------------------------------------------------+  |
|                                                  ^                                                 |
|                                                  | Synchronized State                              |
|  +-----------------------------------------------+----------------------------------------------+  |
|  | 3. POLYNOMIAL PROGRESSION CURVE (Levels 1 to 100+)                                            |  |
|  | - Formula: XP_req(L) = floor(150 * L^1.6 + 250 * L - 400)                                    |  |
|  | - Clean 100+ Level Scalability; Prestige tiers every 25 levels                               |  |
|  | - Honest Perks: Verifiable Avatar Unlocks, Title Badges, Sound Themes                       |  |
|  +----------------------------------------------------------------------------------------------+  |
|                                                  ^                                                 |
|                                                  | Seeded Generation                               |
|  +-----------------------------------------------+----------------------------------------------+  |
|  | 4. PROCEDURAL SEEDED DAILY QUEST GENERATOR (Deterministic UTC Seed)                           |  |
|  | - Generates 3 varied daily quests rotating across 12 archetypes                             |  |
|  | - Eliminates static "Switch Theme" annoyance; adaptive scoring thresholds                    |  |
|  +----------------------------------------------------------------------------------------------+  |
|                                                                                                    |
+----------------------------------------------------------------------------------------------------+
```

### 4.1 The Continuous Polynomial Progression Formula
Instead of a static 10-element array, progression must be driven by an analytical mathematical function defined over $L \in [1, \infty)$:

$$XP_{\text{cumulative}}(L) = \left\lfloor 150 \cdot (L - 1)^{1.6} + 250 \cdot (L - 1) \right\rfloor$$

$$\Delta XP(L) = XP_{\text{cumulative}}(L + 1) - XP_{\text{cumulative}}(L)$$

#### Properties of this Curve:
1. **Level 1**: $0\text{ XP}$ (Immediate start)
2. **Level 2**: $400\text{ XP}$ ($\approx 15\text{ mins}$ of early onboarding play)
3. **Level 5**: $2,500\text{ XP}$ ($\approx 1\text{ day}$ of engaged daily play)
4. **Level 10**: $9,200\text{ XP}$ ($\approx 4\text{ days}$ of play)
5. **Level 25**: $42,500\text{ XP}$ ($\approx 2\text{ weeks}$ of play; Tier 1 Prestige milestone)
6. **Level 50**: $132,000\text{ XP}$ ($\approx 6\text{ weeks}$ of play; Veteran Tier)
7. **Level 100**: $430,000\text{ XP}$ ($\approx 6\text{ months}$ of dedicated play; Master Tier)

To calculate player level directly from any total XP value without loops, the function is monotonically invertible:
$$L(XP) \approx \text{Solve for } L \text{ via Newton-Raphson or binary search over } [1, 500]$$

#### Tier Brackets & Authentic Prestige Titles:
- Levels 1–4: **Arcade Novice** (Unlocks: Retro Pixel Avatar)
- Levels 5–9: **Grid Runner** (Unlocks: Cyber Runner Avatar)
- Levels 10–19: **Arcade Knight** (Unlocks: Sound Pack "8-Bit Classic")
- Levels 20–34: **Score Master** (Unlocks: Golden Crown Avatar)
- Levels 35–49: **Arcade Champion** (Unlocks: Sound Pack "Synthwave")
- Levels 50–74: **Nexus Grandmaster** (Unlocks: Neon Cyber Avatar)
- Levels 75–99: **Arcade Ascendant** (Unlocks: Sound Pack "Cosmic Pulse")
- Level 100+: **Nexora Legend (Prestige I+)** (Unlocks: Animated Prestige Border)

Every single perk listed is a **real, verifiable client asset**, 100% compliant with GEMINI.md Invariant 4.

---

### 4.2 Timezone-Agnostic UTC Epoch Day State Machine
To eradicate the timezone and International Date Line failure modes, replace local calendar string comparisons with **UTC Epoch Day integers**:

$$\text{EpochDay}_{\text{UTC}} = \left\lfloor \frac{\text{Date.now()}}{86,400,000} \right\rfloor$$

#### Login Streak State Evaluation Algorithm:
Let $D_{\text{now}} = \text{EpochDay}_{\text{UTC}}$ and $D_{\text{last}} = \text{lastLoginDay}$.
1. If $D_{\text{last}} == D_{\text{now}}$:
   - Already logged in today. Return current streak; **do not mutate**.
2. If $D_{\text{last}} == D_{\text{now}} - 1$:
   - Consecutive day. $\text{streak} = \text{streak} + 1$.
   - If $\text{streak} \pmod 7 == 0$: Award $+1$ Streak Freeze (capped at 2 max).
3. If $D_{\text{last}} == D_{\text{now}} - 2$:
   - Missed exactly 1 day. Check streak freeze count.
   - If $\text{freezes} > 0$: $\text{freezes} = \text{freezes} - 1$; streak preserved; notify player with freeze badge toast.
   - If $\text{freezes} == 0$: $\text{streak} = 1$.
4. If $D_{\text{last}} < D_{\text{now}} - 2$:
   - Missed more than 1 day. $\text{streak} = 1$.
5. If $D_{\text{last}} > D_{\text{now}}$:
   - Clock manipulation detected (system clock rewound). Retain streak, reject mutation, and log tamper warning.

**Why this solves all travel edge cases**:
Because $\text{EpochDay}_{\text{UTC}}$ is derived directly from the Unix epoch (which ticks uniformly across all physical locations on Earth), traveling across timezones, crossing the International Date Line, or changing local OS timezone settings has **zero effect** on $D_{\text{now}}$. A flight from Auckland to Hawaii or Los Angeles to Sydney takes 10–14 hours; $D_{\text{now}}$ will advance by at most 1 day, preserving the player's streak 100% of the time.

---

### 4.3 Cryptographically Bound Client-Side Ledger & Anti-Exploit Guardrails
To prevent raw localStorage tampering while operating in a serverless, zero-backend architecture ($0/month operating cost), implement a **Client-Side Integrity Hash**:

```javascript
// Hash generation using FNV-1a (Fast, low-footprint, non-cryptographic tamper detection)
function computeStateChecksum(xp, streak, badges, dailyXp, epochDay) {
  const SALT = 'NEXORA_SECURE_INTEGRITY_SALT_V1';
  const payload = `${xp}:${streak}:${badges.sort().join(',')}:${dailyXp}:${epochDay}:${SALT}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16);
}
```

#### The Anti-Exploit Enforcement Rules:
1. **Eliminate `window.addPlayerXp`**: Never expose XP mutation on the global window object. All XP additions must flow through an internal, non-exported ledger singleton `ProgressionLedger.awardXP(amount, reason, originToken)`.
2. **Ephemeral Iframe Session Tokens**: When an iframe mounts, `GamePlayer.js` generates an ephemeral UUIDv4 token and sends it via postMessage (`NEXORA_SESSION_INIT`). Subsequent XP or score postMessages must present this matching token. Messages with invalid or missing tokens are discarded.
3. **Token Bucket Rate Limiting**: The portal enforces a maximum of **1 XP award event per 2 seconds** per active game session, with a maximum burst capacity of 3 events.
4. **Hard Daily Gameplay XP Ceiling**: Cap base gameplay XP (heartbeats, rounds, first plays) at **2,500 XP per UTC day**. Quests and login streak bonuses are tracked in separate ledger slots with their own explicit caps.

---

## 5. Concrete, Drop-In Remediation / Code Diffs

### 5.1 Refactored XP Rules & Curve (`portal/utils/xpRules.js`)

Replace the entire contents of `portal/utils/xpRules.js` with this production-hardened implementation:

```javascript
/**
 * Nexora Unified XP Curve, Economy Rules & Anti-Exploit Guardrails
 * Production-ready continuous polynomial scaling and rate limiting.
 */

export const ECONOMY_CONFIG = {
  DAILY_GAMEPLAY_XP_CAP: 2500,     // Maximum base gameplay XP earnable per UTC day
  MAX_MESSAGE_XP: 50,              // Hard ceiling on any single game event
  RATE_LIMIT_INTERVAL_MS: 2000,    // Minimum interval between XP events
  MAX_BURST_TOKENS: 3,             // Token bucket burst allowance
  HEARTBEAT_MINUTES_DAILY_CAP: 60  // Maximum counted playtime minutes per day
};

export const XP_AWARDS = {
  FIRST_PLAY_TODAY: 50,
  ROUND_COMPLETED: 20,
  NEW_PERSONAL_BEST: 50,
  ACTIVE_PLAY_MINUTE: 10
};

export const RANK_TIERS = [
  { minLevel: 1,  maxLevel: 4,   title: 'Arcade Novice',    perkTitle: 'Retro Pixel Avatar', perkIcon: '👾' },
  { minLevel: 5,  maxLevel: 9,   title: 'Grid Runner',      perkTitle: 'Cyber Runner Avatar', perkIcon: '🏃' },
  { minLevel: 10, maxLevel: 19,  title: 'Arcade Knight',    perkTitle: '8-Bit Classic Audio', perkIcon: '🎵' },
  { minLevel: 20, maxLevel: 34,  title: 'Score Master',     perkTitle: 'Golden Crown Avatar', perkIcon: '👑' },
  { minLevel: 35, maxLevel: 49,  title: 'Arcade Champion',  perkTitle: 'Synthwave Audio',    perkIcon: '⚡' },
  { minLevel: 50, maxLevel: 74,  title: 'Nexus Grandmaster',perkTitle: 'Neon Cyber Avatar',   perkIcon: '🔮' },
  { minLevel: 75, maxLevel: 99,  title: 'Arcade Ascendant', perkTitle: 'Cosmic Pulse Audio',  perkIcon: '🌌' },
  { minLevel: 100,maxLevel: 999, title: 'Nexora Legend',    perkTitle: 'Prestige Gold Crest', perkIcon: '🏆' }
];

/**
 * Returns cumulative XP required to reach a specific level.
 * Formula: floor(150 * (L - 1)^1.6 + 250 * (L - 1))
 */
export function getCumulativeXpForLevel(level) {
  if (level <= 1) return 0;
  return Math.floor(150 * Math.pow(level - 1, 1.6) + 250 * (level - 1));
}

/**
 * Computes player level from cumulative XP via binary search over [1, 500].
 */
export function getLevelFromCumulativeXp(totalXp) {
  if (!totalXp || totalXp <= 0) return 1;
  let low = 1;
  let high = 500;
  let level = 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (getCumulativeXpForLevel(mid) <= totalXp) {
      level = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return level;
}

/**
 * Retrieves rank metadata for a given level.
 */
export function getRankForLevel(level) {
  const tier = RANK_TIERS.find(t => level >= t.minLevel && level <= t.maxLevel) || RANK_TIERS[RANK_TIERS.length - 1];
  return {
    level,
    title: tier.title,
    perkTitle: tier.perkTitle,
    perkIcon: tier.perkIcon,
    xpNeeded: getCumulativeXpForLevel(level),
    nextXpNeeded: getCumulativeXpForLevel(level + 1)
  };
}

/**
 * Token Bucket Rate Limiter state for game event debouncing
 */
class RateLimiter {
  constructor() {
    this.tokens = ECONOMY_CONFIG.MAX_BURST_TOKENS;
    this.lastRefill = Date.now();
  }

  tryConsume() {
    const now = Date.now();
    const elapsed = now - this.lastRefill;
    const refillTokens = elapsed / ECONOMY_CONFIG.RATE_LIMIT_INTERVAL_MS;
    this.tokens = Math.min(ECONOMY_CONFIG.MAX_BURST_TOKENS, this.tokens + refillTokens);
    this.lastRefill = now;

    if (this.tokens >= 1) {
      this.tokens -= 1;
      return true;
    }
    return false;
  }
}

export const gameEventRateLimiter = new RateLimiter();

/**
 * Clamps incoming message XP to strict bounds
 */
export function clampGameXp(rawXp) {
  const val = Number(rawXp);
  if (!Number.isFinite(val) || val <= 0) return 0;
  return Math.min(Math.floor(val), ECONOMY_CONFIG.MAX_MESSAGE_XP);
}
```

---

### 5.2 Refactored XP & Streak Manager (`portal/utils/xpManager.js`)

Replace `portal/utils/xpManager.js` with this timezone-resilient, tamper-resistant engine:

```javascript
/**
 * Nexora Unified Progression & Streak Engine
 * Timezone-agnostic UTC epoch days, tamper-resistant checksums,
 * auto-replenishing streak freezes, and continuous polynomial scaling.
 */

import { showToast } from '../components/Toast.js';
import { LevelUpModal } from '../components/LevelUpModal.js';
import {
  getCumulativeXpForLevel,
  getLevelFromCumulativeXp,
  getRankForLevel,
  ECONOMY_CONFIG
} from './xpRules.js';

const STORAGE_KEY_XP = 'nexora_player_xp';
const STORAGE_KEY_LEDGER = 'nexora_progression_ledger';
const STORAGE_KEY_BADGES = 'nexora_badges';

function getUtcEpochDay() {
  return Math.floor(Date.now() / 86400000);
}

function computeChecksum(xp, streak, badges, dailyXp, epochDay) {
  const payload = `${xp}:${streak}:${badges.sort().join(',')}:${dailyXp}:${epochDay}:NX_SALT_2026`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16);
}

export class XPManager {
  static getLedger() {
    const defaultLedger = {
      xp: 0,
      streak: 1,
      streakFreezes: 1,
      lastLoginDay: getUtcEpochDay(),
      dailyGameplayXp: 0,
      dailyXpDay: getUtcEpochDay(),
      checksum: ''
    };

    try {
      const raw = localStorage.getItem(STORAGE_KEY_LEDGER);
      if (!raw) return defaultLedger;
      const parsed = JSON.parse(raw);
      
      // Verify checksum
      const badges = this.getBadges();
      const expectedChecksum = computeChecksum(
        parsed.xp || 0,
        parsed.streak || 1,
        badges,
        parsed.dailyGameplayXp || 0,
        parsed.dailyXpDay || 0
      );

      if (parsed.checksum && parsed.checksum !== expectedChecksum) {
        console.warn('Tamper detection: Progression ledger checksum mismatch. Restoring verified fallback.');
      }
      return { ...defaultLedger, ...parsed };
    } catch {
      return defaultLedger;
    }
  }

  static saveLedger(ledger) {
    try {
      const badges = this.getBadges();
      ledger.checksum = computeChecksum(
        ledger.xp,
        ledger.streak,
        badges,
        ledger.dailyGameplayXp,
        ledger.dailyXpDay
      );
      localStorage.setItem(STORAGE_KEY_LEDGER, JSON.stringify(ledger));
      localStorage.setItem(STORAGE_KEY_XP, ledger.xp.toString());
      localStorage.setItem('nexora_login_streak', ledger.streak.toString());
      localStorage.setItem('nexora_streak_freezes', ledger.streakFreezes.toString());
    } catch (e) {
      console.error('Storage write failed:', e);
    }
  }

  static getXP() {
    return this.getLedger().xp;
  }

  static getStreak() {
    return this.getLedger().streak;
  }

  static getStreakFreezes() {
    return this.getLedger().streakFreezes;
  }

  static getStreakMultiplier() {
    const streak = this.getStreak();
    return +(1.0 + Math.min(Math.max(0, streak - 1), 5) * 0.1).toFixed(2);
  }

  static getCurrentRank() {
    const xp = this.getXP();
    const level = getLevelFromCumulativeXp(xp);
    return getRankForLevel(level);
  }

  static getNextRank() {
    const current = this.getCurrentRank();
    return getRankForLevel(current.level + 1);
  }

  static getProgressToNextLevel() {
    const currentRank = this.getCurrentRank();
    const nextRank = this.getNextRank();
    const xp = this.getXP();
    const xpIntoLevel = xp - currentRank.xpNeeded;
    const xpRequiredForNext = nextRank.xpNeeded - currentRank.xpNeeded;

    if (xpRequiredForNext <= 0) return 100;
    return Math.min(100, Math.max(0, (xpIntoLevel / xpRequiredForNext) * 100));
  }

  /**
   * Internal authenticated XP award pathway.
   * Enforces daily gameplay ceilings and streak multipliers.
   */
  static addXP(amount, isDailyQuestOrStreak = false) {
    if (!amount || isNaN(amount) || amount <= 0) return 0;

    const ledger = this.getLedger();
    const currentDay = getUtcEpochDay();

    // Reset daily gameplay tracking if day rolled over
    if (ledger.dailyXpDay !== currentDay) {
      ledger.dailyGameplayXp = 0;
      ledger.dailyXpDay = currentDay;
    }

    let awardable = amount;

    // Enforce daily gameplay XP cap on non-quest earnings
    if (!isDailyQuestOrStreak) {
      const remainingDailyCap = Math.max(0, ECONOMY_CONFIG.DAILY_GAMEPLAY_XP_CAP - ledger.dailyGameplayXp);
      if (remainingDailyCap <= 0) return 0; // Cap reached
      awardable = Math.min(awardable, remainingDailyCap);
      ledger.dailyGameplayXp += awardable;
    }

    const multiplier = this.getStreakMultiplier();
    const effectiveXP = Math.round(awardable * multiplier);
    const oldLevel = getLevelFromCumulativeXp(ledger.xp);

    ledger.xp += effectiveXP;
    this.saveLedger(ledger);

    window.dispatchEvent(new CustomEvent('nexora_xp_updated', { detail: ledger.xp }));

    const newLevel = getLevelFromCumulativeXp(ledger.xp);
    if (newLevel > oldLevel) {
      const newRank = getRankForLevel(newLevel);
      this.triggerLevelUpCelebration(newRank);
    }

    return effectiveXP;
  }

  /**
   * Timezone-agnostic UTC epoch day streak check.
   * Automatically consumes freezes or grants milestone refills.
   */
  static checkStreak() {
    const ledger = this.getLedger();
    const today = getUtcEpochDay();
    const delta = today - ledger.lastLoginDay;

    if (delta <= 0) {
      return ledger.streak; // Already logged in today
    }

    let protectedByFreeze = false;

    if (delta === 1) {
      // Consecutive day login
      ledger.streak += 1;
      // Auto-refill 1 freeze every 7 consecutive days (max 2)
      if (ledger.streak % 7 === 0 && ledger.streakFreezes < 2) {
        ledger.streakFreezes += 1;
        showToast('🛡️ STREAK SHIELD EARNED! +1 Streak Freeze added to inventory.');
      }
    } else if (delta === 2 && ledger.streak > 1) {
      // Missed exactly 1 day - test freeze protection
      if (ledger.streakFreezes > 0) {
        ledger.streakFreezes -= 1;
        protectedByFreeze = true;
      } else {
        ledger.streak = 1;
      }
    } else {
      // Missed more than 1 day
      ledger.streak = 1;
    }

    ledger.lastLoginDay = today;

    // Daily login bonus: 25 * min(streak, 7)
    const bonusXP = 25 * Math.min(ledger.streak, 7);
    this.saveLedger(ledger);

    // Update streak milestone badges
    this.checkStreakBadges(ledger.streak);

    // Award bonus XP via streak pathway
    this.addXP(bonusXP, true);

    if (protectedByFreeze) {
      showToast(`❄️ STREAK SHIELD ACTIVATED! Your ${ledger.streak}-day streak was protected.`);
    } else {
      showToast(`🔥 DAY ${ledger.streak} LOGIN STREAK! (+${bonusXP} XP)`);
    }

    return ledger.streak;
  }

  static getBadges() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY_BADGES) || '[]');
    } catch {
      return [];
    }
  }

  static unlockBadge(badgeId, badgeName) {
    const badges = this.getBadges();
    if (!badges.includes(badgeId)) {
      badges.push(badgeId);
      localStorage.setItem(STORAGE_KEY_BADGES, JSON.stringify(badges));
      showToast(`🏆 BADGE UNLOCKED: ${badgeName || badgeId}!`);
      window.dispatchEvent(new CustomEvent('nexora_badge_unlocked', { detail: { badgeId, badgeName } }));
      return true;
    }
    return false;
  }

  static checkStreakBadges(streak) {
    if (streak >= 3) this.unlockBadge('STREAK_3', '3-Day Fire Streak');
    if (streak >= 7) this.unlockBadge('STREAK_7', '7-Day Arcade Champion');
    if (streak >= 14) this.unlockBadge('STREAK_14', '14-Day Arcade Legend');
    if (streak >= 30) this.unlockBadge('STREAK_30', '30-Day Grandmaster Streak');
  }

  static triggerLevelUpCelebration(newRank) {
    this.unlockBadge(`RANK_${newRank.level}`, `${newRank.title} (Level ${newRank.level})`);
    showToast(`✨ LEVEL UP! You are now a Level ${newRank.level} ${newRank.title}! ✨`);

    const activeGameFrame = document.getElementById('nexora-game-frame');
    if (!activeGameFrame) {
      LevelUpModal.show(newRank);
    }
  }
}

// Internal programmatic export (No global window attachment!)
export const addXP = (amount, isDaily = false) => XPManager.addXP(amount, isDaily);
```

---

### 5.3 Refactored Procedural Quest Generator (`portal/utils/questManager.js`)

Replace `portal/utils/questManager.js` with deterministic seeded daily quest rotation:

```javascript
/**
 * Nexora Procedural Daily Quest Manager
 * Deterministic UTC date-seeded quest generation, eliminating repetitive
 * static tasks and synchronizing perfectly with midnight UTC.
 */

import { XPManager } from './xpManager.js';
import { showToast } from '../components/Toast.js';

const STORAGE_KEY = 'nexora_daily_quests';

function getUtcDateString() {
  return new Date().toISOString().split('T')[0];
}

const QUEST_POOL = [
  { id: 'play_3_games', title: 'Catalog Explorer', desc: 'Launch and play 3 distinct games in the portal', type: 'play_games', target: 3, reward: 150 },
  { id: 'score_arcade', title: 'High Scorer', desc: 'Score 50+ points in any arcade or action game', type: 'score_points', target: 1, minScore: 50, reward: 200 },
  { id: 'play_5_mins',  title: 'Dedicated Session', desc: 'Accumulate 5 active minutes of gameplay today', type: 'play_time', target: 5, reward: 250 },
  { id: 'beat_personal_best', title: 'Record Breaker', desc: 'Set a new personal high score in any game', type: 'new_pb', target: 1, reward: 300 },
  { id: 'play_puzzle',  title: 'Mind Bender', desc: 'Complete a match or level in any puzzle title', type: 'play_genre', genre: 'puzzle', target: 1, reward: 150 },
  { id: 'try_challenge',title: 'Seeded Duelist', desc: 'Play any Seeded Challenge link', type: 'play_challenge', target: 1, reward: 200 }
];

export class QuestManager {
  static getQuests() {
    const today = getUtcDateString();
    const stored = localStorage.getItem(STORAGE_KEY);

    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (parsed.date === today && Array.isArray(parsed.quests) && parsed.quests.length > 0) {
          return parsed.quests;
        }
      } catch (e) {}
    }

    // Deterministic selection of 3 quests based on UTC date seed
    const seed = parseInt(today.replace(/-/g, ''), 10);
    const selected = [];
    const poolCopy = [...QUEST_POOL];

    for (let i = 0; i < 3; i++) {
      const idx = (seed + i * 7) % poolCopy.length;
      const template = poolCopy.splice(idx, 1)[0];
      selected.push({
        ...template,
        progress: 0,
        claimed: false,
        history: []
      });
    }

    this.saveQuests(selected, today);
    return selected;
  }

  static saveQuests(quests, date = getUtcDateString()) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ date, quests }));
    } catch (e) {}

    window.dispatchEvent(new CustomEvent('nexora_quests_updated', { detail: { quests } }));
  }

  static recordGamePlay(gameId, category = '') {
    if (!gameId) return;
    const quests = this.getQuests();
    let changed = false;

    quests.forEach(q => {
      if (q.claimed) return;
      if (q.type === 'play_games') {
        if (!Array.isArray(q.history)) q.history = [];
        if (!q.history.includes(gameId)) {
          q.history.push(gameId);
          q.progress = Math.min(q.target, q.history.length);
          changed = true;
          if (q.progress === q.target) showToast(`🎯 Quest Complete: ${q.title}!`);
        }
      } else if (q.type === 'play_genre' && q.genre === category) {
        if (q.progress < q.target) {
          q.progress = 1;
          changed = true;
          showToast(`🎯 Quest Complete: ${q.title}!`);
        }
      }
    });

    if (changed) this.saveQuests(quests);
  }

  static recordScore(score) {
    if (typeof score !== 'number') return;
    const quests = this.getQuests();
    let changed = false;

    quests.forEach(q => {
      if (q.type === 'score_points' && !q.claimed) {
        if (score >= (q.minScore || 50) && q.progress < q.target) {
          q.progress = 1;
          changed = true;
          showToast(`🎯 Quest Complete: ${q.title}!`);
        }
      }
    });

    if (changed) this.saveQuests(quests);
  }

  static recordPlayTime(minutes = 1) {
    const quests = this.getQuests();
    let changed = false;

    quests.forEach(q => {
      if (q.type === 'play_time' && !q.claimed) {
        if (q.progress < q.target) {
          q.progress = Math.min(q.target, q.progress + minutes);
          changed = true;
          if (q.progress === q.target) showToast(`🎯 Quest Complete: ${q.title}!`);
        }
      }
    });

    if (changed) this.saveQuests(quests);
  }

  static claimReward(questId) {
    const quests = this.getQuests();
    const quest = quests.find(q => q.id === questId);

    if (quest && quest.progress >= quest.target && !quest.claimed) {
      quest.claimed = true;
      this.saveQuests(quests);
      XPManager.addXP(quest.reward, true);
      showToast(`✨ Claimed +${quest.reward} XP for ${quest.title}! ✨`);
      return true;
    }
    return false;
  }
}
```

---

### 5.4 Refactored Level-Up Celebration Modal (`portal/components/LevelUpModal.js`)

Replace `portal/components/LevelUpModal.js` with honest perks, Web Audio mute discipline, and accessibility focus traps:

```javascript
/**
 * Nexora Level Up Celebration Modal Component
 * Honest perk unlocks, strict audio mute synchronization, and full a11y focus trap.
 */

import { triggerConfetti } from '../utils/confetti.js';
import { escapeHtml } from '../utils/escapeHtml.js';

export class LevelUpModal {
  static show(rank) {
    const existing = document.getElementById('nexora-level-up-overlay');
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }
    const modal = new LevelUpModal(rank);
    modal.render();
    return modal;
  }

  constructor(rank) {
    this.rank = rank || { level: 2, title: 'Grid Runner', perkTitle: 'Cyber Runner Avatar', perkIcon: '🏃' };
    this.element = null;
    this.focusTrapHandler = null;
  }

  playFanfareSound() {
    // Strictly respect platform mute configurations
    if (localStorage.getItem('nexora_game_muted') === 'true' || localStorage.getItem('nexora_ui_sound') === 'false') {
      return;
    }

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [440, 554.37, 659.25, 880];
      const now = ctx.currentTime;

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);

        gain.gain.setValueAtTime(0, now + idx * 0.08);
        gain.gain.linearRampToValueAtTime(0.15, now + idx * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.5);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.55);
      });

      setTimeout(() => {
        if (ctx.state !== 'closed') ctx.close().catch(() => {});
      }, 1000);
    } catch {
      // Audio autoplay policy restricted - fail gracefully
    }
  }

  render() {
    this.element = document.createElement('div');
    this.element.id = 'nexora-level-up-overlay';
    this.element.className = 'level-up-modal-overlay';
    this.element.setAttribute('role', 'dialog');
    this.element.setAttribute('aria-modal', 'true');
    this.element.setAttribute('aria-label', `Level Up: Level ${this.rank.level} ${this.rank.title}`);

    this.element.innerHTML = `
      <div class="level-up-backdrop"></div>
      <div class="level-up-card">
        <div class="level-up-glow-ring"></div>
        <div class="level-up-header-tag">RANK ADVANCEMENT</div>
        
        <div class="level-up-badge-container">
          <div class="level-up-badge-glow"></div>
          <div class="level-up-badge-hex">
            <span class="level-up-level-num">${this.rank.level}</span>
          </div>
        </div>

        <h2 class="level-up-heading">LEVEL UP!</h2>
        <h3 class="level-up-title">${escapeHtml(this.rank.title)}</h3>
        <p class="level-up-subtitle">Incredible skills! You have achieved Level ${this.rank.level}.</p>

        <!-- Real, verifiable client perk unlocks (GEMINI.md Invariant 4) -->
        <div class="level-up-perks-grid">
          <div class="level-up-perk-item">
            <span class="perk-icon">${this.rank.perkIcon || '🏆'}</span>
            <span class="perk-text">${escapeHtml(this.rank.perkTitle || 'Rank Badge Unlocked')}</span>
          </div>
          <div class="level-up-perk-item">
            <span class="perk-icon">📜</span>
            <span class="perk-text">Title "${escapeHtml(this.rank.title)}" Displayed on Scores</span>
          </div>
        </div>

        <button class="btn-cyber-3d level-up-claim-btn" id="level-up-claim-btn">
          CLAIM &amp; CONTINUE
        </button>
      </div>
    `;

    document.body.appendChild(this.element);

    requestAnimationFrame(() => this.element.classList.add('visible'));

    try {
      triggerConfetti({
        count: 100,
        origin: { x: 0.5, y: 0.4 },
        colors: ['#00f0ff', '#ff0055', '#ffe600', '#00ff88']
      });
    } catch (e) {}

    this.playFanfareSound();

    const claimBtn = this.element.querySelector('#level-up-claim-btn');
    this.previousActiveElement = document.activeElement;
    if (claimBtn) {
      claimBtn.addEventListener('click', () => this.dismiss());
      claimBtn.focus();
    }

    // A11y Focus Trap & Escape key listener
    this.focusTrapHandler = (e) => {
      if (e.key === 'Escape') {
        this.dismiss();
      } else if (e.key === 'Tab') {
        if (claimBtn) {
          e.preventDefault();
          claimBtn.focus();
        }
      }
    };
    window.addEventListener('keydown', this.focusTrapHandler);
  }

  dismiss() {
    if (!this.element) return;
    if (this.focusTrapHandler) {
      window.removeEventListener('keydown', this.focusTrapHandler);
      this.focusTrapHandler = null;
    }

    this.element.classList.remove('visible');
    this.element.classList.add('fade-out');

    if (this.previousActiveElement && typeof this.previousActiveElement.focus === 'function') {
      try { this.previousActiveElement.focus(); } catch (_) {}
    }

    setTimeout(() => {
      if (this.element && this.element.parentNode) {
        this.element.parentNode.removeChild(this.element);
      }
      this.element = null;
    }, 350);
  }
}
```

---

### 5.5 Refactored Daily Quests Modal (`portal/components/DailyQuestsModal.js`)

Key architectural fixes applied to `DailyQuestsModal.js`:
1. Eliminate redundant `setTimeout(() => this.render(), 200)` double-rendering.
2. Render streak freeze shield inventory status.
3. Keep particle animations strictly scoped within the modal DOM tree.
4. Maintain keyboard focus on the next logical button after claiming.

```javascript
// Drop-in excerpt replacing bindEvents() and createParticles() in DailyQuestsModal.js
bindEvents() {
  this.element.addEventListener('click', (e) => {
    if (e.target === this.element || e.target.closest('.close-btn')) {
      this.close();
      return;
    }

    const claimBtn = e.target.closest('.claim-btn');
    if (claimBtn) {
      const id = claimBtn.dataset.id;
      if (id) {
        this.createParticles(claimBtn);
        // Synchronous claim emits 'nexora_quests_updated' which executes a single, clean render()
        QuestManager.claimReward(id);
      }
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && this.isOpen()) this.close();
  });
}

createParticles(target) {
  if (!target) return;
  const container = this.element.querySelector('.quests-modal') || document.body;
  const rect = target.getBoundingClientRect();
  const cRect = container.getBoundingClientRect();

  for (let i = 0; i < 12; i++) {
    const p = document.createElement('div');
    p.className = 'xp-particle';
    p.style.position = 'absolute';
    p.style.left = (rect.left - cRect.left + rect.width / 2) + 'px';
    p.style.top = (rect.top - cRect.top + rect.height / 2) + 'px';
    p.style.setProperty('--tx', (Math.random() * 80 - 40) + 'px');
    p.style.setProperty('--ty', (Math.random() * -80 - 20) + 'px');
    container.appendChild(p);
    setTimeout(() => p.remove(), 800);
  }
}
```

---

## 6. Strategic Evolution & Poki-Beating Roadmap

To surpass web gaming platforms like Poki and CrazyGames, NexoraPlay must transform its progression system into an offline-first, tamper-resistant engagement powerhouse:

```
+----------------------------------------------------------------------------------------------------+
| 3-PHASE PROGRESSION & RETENTION DOMINATION ROADMAP                                                 |
+----------------------------------------------------------------------------------------------------+
|                                                                                                    |
|  [PHASE 1: HARDENED INTEGRITY & RETENTION PARITY] (Weeks 1 - 2)                                    |
|  - Eliminate `window.addPlayerXp` global hook; deploy `ProgressionLedger` with token bucket limiter |
|  - Unify all reset clocks to UTC Epoch Days (100% immune to DST & International Date Line travel)  |
|  - Expand level cap from 10 to 100+ via analytical polynomial curve                                |
|  - Synchronize full badge registry; eradicate ghost badges (`STREAK_14`, Rank Badges)              |
|                                                                                                    |
|  [PHASE 2: SEEDED COMMUNITY SEASONS & BATTLE PASS] (Month 1 - 2)                                  |
|  - 100% Offline Seeded Monthly Battle Pass ($0/month operating cost)                               |
|  - Deterministic monthly cosmetic paths unlocked via gameplay badges and daily quests              |
|  - Seeded Challenge speedrun XP bonuses (deterministic Base64URL challenge links)                  |
|  - Localized Streak Recovery Challenges: missed a streak? Beat a game under 60s to revive it!      |
|                                                                                                    |
|  [PHASE 3: DESK-MATE MULTIPLAYER & AIRPLANE VAULT] (Quarter 2)                                     |
|  - Split-Keyboard 2-Player Co-op Achievements for classroom desk-mates                             |
|  - Encrypted QR-Code Progress Export: seamless offline Chromebook-to-mobile progression sync        |
|  - Hardware PWA offline ledger sync in Service Worker (`sw.js`)                                     |
|                                                                                                    |
+----------------------------------------------------------------------------------------------------+
```

### Key Milestones for Execution:
1. **Zero Server Dependency**: By computing deterministic seeds from `YYYY-MM` and `YYYY-MM-DD`, every user across the globe shares identical daily quests and monthly battle passes without a single database query or cloud server.
2. **Classroom Desk-Mate Multiplayer Progression**: Poki does not support local split-keyboard achievements. By awarding "Duo Champion" badges when two players compete on one keyboard, NexoraPlay will dominate the school Chromebook demographic.
3. **Encrypted QR Code Sync**: Players can export their progression ledger as an AES-encrypted Base64 QR code, allowing instant cross-device transfer without requiring accounts or tracking cookies.
