import fs from 'fs';
import path from 'path';

const games = [
  'cosmic-swarm',
  'grid-shooter',
  'neon-knight',
  'neon-strike-force',
  'plasma-assault',
  'quantum-flapper',
  'shadow-tag'
];

games.forEach(slug => {
  const file = path.join(process.cwd(), 'games', 'active', slug, 'index.html');
  const html = fs.readFileSync(file, 'utf8');

  const webAudio = /(?:AudioContext|webkitAudioContext|NexoraSDK\.audio|NexoraAudio)/i.test(html) &&
    !html.match(/\.(?:mp3|wav|ogg|m4a|aac|flac)(?:['"?#\s)]|$)/i) &&
    !/new\s+Audio\s*\(/i.test(html) &&
    /(?:NEXORA_SDK_MUTE_TOGGLE|NEXORA_SET_MUTE|isMuted|setMute|sdkMuted|NexoraSDK\.audio\.setMuted|onMute|muted\s*=)/i.test(html);

  const particles = /(?:particlePool|particles\s*=\s*\[|new\s+Particle|NexoraJuice\.burst|NexoraJuice\.spawn|NexoraSDK\.juice\.burst|particles\.push|emitParticles|spawnParticles|createParticles|addParticle|triggerParticles|emit\(|burst\()/i.test(html) &&
    /(?:particles|particlePool|NexoraJuice|NexoraSDK\.juice)/i.test(html);

  const screenShake = /(?:screenTrauma|trauma|shakeMagnitude|shakeX|shakeY|cameraShake|shakeTimer|shakeT|currentShake|shakeDecay|NexoraJuice\.addTrauma|NexoraJuice\.applyCamera|NexoraSDK\.juice\.addTrauma|ctx\.translate\([^)]*shake)/i.test(html);

  const floatingScore = /(?:floatingTexts|scorePops|floatingScores|popups|floatingNumbers|floatText|addFloatText|spawnScore|NexoraJuice\.spawnScore|NexoraSDK\.juice\.spawnScore|fillText\([^)]*(?:score|\+\$|\+[0-9]|popup))/i.test(html);

  const clampedDt = /(?:Math\.min\([^)]*(?:dt|delta|1000|currentTime)[^)]*0\.1|dt\s*=\s*Math\.min|rawDt\s*=\s*Math\.min|Math\.min\([^,]+,\s*(?:0\.0[1-9]|0\.1|0\.2|1\/30|1\/60)\)|NexoraJuice\.getDt|dt\s*<\s*0\.1)/i.test(html);

  const hasSafeWrapper = /(?:NexoraSDK\.storage|store\s*=\s*|safeStorage|try\s*\{\s*(?:window\.)?localStorage)/i.test(html);
  const hasDirectLocalStorage = /(?:window\.)?localStorage\.(?:setItem|getItem|removeItem)/.test(html);
  const hasTryCatch = /try\s*\{[^}]*localStorage[^}]*\}\s*catch/s.test(html) || !hasDirectLocalStorage;
  const safeStore = (hasSafeWrapper || !hasDirectLocalStorage) && hasTryCatch;

  const hasTouchListeners = /(?:addEventListener\(['"](?:touchstart|touchmove|touchend|pointerdown|pointermove|pointerup|click)['"]|ontouchstart|onpointerdown|onclick|NexoraTouch|touchThumbstick|touch-thumbstick|touchControls|\.onclick)/i.test(html);
  const hasTouchMetaOrAction = /(?:viewport|touch-action|passive:\s*false|touchControls|virtualStick|touchBtn)/i.test(html);
  const mobileTouch = hasTouchListeners && hasTouchMetaOrAction;

  const score = [webAudio, particles, screenShake, floatingScore, clampedDt, safeStore, mobileTouch].filter(Boolean).length;
  console.log(`${slug.padEnd(19)}: ${score}/7 [A:${webAudio?'✔':'✖'} P:${particles?'✔':'✖'} S:${screenShake?'✔':'✖'} Sc:${floatingScore?'✔':'✖'} C:${clampedDt?'✔':'✖'} St:${safeStore?'✔':'✖'} T:${mobileTouch?'✔':'✖'}]`);
});
