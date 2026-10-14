const fs = require('fs');
const path = require('path');

const gamesDir = path.join(__dirname, 'games', 'active');
const games = fs.readdirSync(gamesDir);

let patchedCount = 0;

games.forEach(game => {
    const gamePath = path.join(gamesDir, game);
    if (!fs.statSync(gamePath).isDirectory()) return;
    
    const indexPath = path.join(gamePath, 'index.html');
    if (!fs.existsSync(indexPath)) return;
    
    let content = fs.readFileSync(indexPath, 'utf-8');
    let original = content;

    // 1. SDK Mute Toggle
    content = content.replace(/if\s*\(\s*e\.data\s*&&\s*e\.data\.type\s*===\s*['"]NEXORA_SDK_MUTE_TOGGLE['"]\s*\)\s*\{[^}]*\}/g, 
"if (e.data && e.data.type === 'NEXORA_SDK_MUTE_TOGGLE') {\n" +
"         let muteState;\n" +
"         if (e.data.payload && typeof e.data.payload.isMuted === 'boolean') {\n" +
"           muteState = e.data.payload.isMuted;\n" +
"         } else {\n" +
"           muteState = (typeof isMuted !== 'undefined') ? !isMuted : true;\n" +
"         }\n" +
"         if (typeof isMuted !== 'undefined') isMuted = muteState;\n" +
"         if (typeof sdkMuted !== 'undefined') sdkMuted = muteState;\n" +
"         if (typeof muted !== 'undefined') muted = muteState;\n" +
"         window.isMuted = muteState;\n" +
"       }");

    // 2. Game Over Score and XP
    content = content.replace(/window\.parent\.postMessage\(\{\s*type\s*:\s*['"]NEXORA_SUBMIT_SCORE['"]\s*,\s*score\s*:\s*([a-zA-Z0-9_.]+)\s*\}\s*,\s*['"]\*['"]\);/g, 
"try {\n" +
"       const GAME_ID = '" + game + "';\n" +
"       window.parent.postMessage({\n" +
"         type: 'NEXORA_HIGHSCORE',\n" +
"         payload: { score: $1, gameId: GAME_ID }\n" +
"       }, '*');\n" +
"       window.parent.postMessage({\n" +
"         type: 'NEXORA_GAME_XP',\n" +
"         payload: { xp: Math.min(100, Math.max(10, Math.floor($1 / 5))), gameId: GAME_ID }\n" +
"       }, '*');\n" +
"     } catch(e) {}");

    // 3. Mobile Touch & Responsive Canvas
    // Viewport
    if (!content.includes('user-scalable=no')) {
        content = content.replace(/<meta name="viewport"[^>]*>/gi, '<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">');
    }

    // Touch-action none on body/canvas
    if (!content.includes('touch-action: none')) {
        content = content.replace(/(body\s*,?\s*html\s*\{[^}]*)(?=\})/gi, '$1 touch-action: none;');
    }

    // Passive false & prevent default override
    const touchOverrideScript = 
"<script>\n" +
"(function() {\n" +
"    const originalAddEventListener = EventTarget.prototype.addEventListener;\n" +
"    EventTarget.prototype.addEventListener = function(type, listener, options) {\n" +
"        if (['touchstart', 'touchmove', 'touchend'].includes(type)) {\n" +
"            options = typeof options === 'object' ? options : { capture: !!options };\n" +
"            options.passive = false;\n" +
"            const originalListener = listener;\n" +
"            if (typeof listener === 'function') {\n" +
"                listener = function(e) {\n" +
"                    if (e.cancelable) e.preventDefault();\n" +
"                    return originalListener.apply(this, arguments);\n" +
"                };\n" +
"            } else if (listener && typeof listener.handleEvent === 'function') {\n" +
"                const origHandle = listener.handleEvent;\n" +
"                listener.handleEvent = function(e) {\n" +
"                    if (e.cancelable) e.preventDefault();\n" +
"                    return origHandle.apply(this, arguments);\n" +
"                };\n" +
"            }\n" +
"        }\n" +
"        return originalAddEventListener.call(this, type, listener, options);\n" +
"    };\n" +
"})();\n" +
"</script>\n";

    if (!content.includes('originalAddEventListener')) {
        content = content.replace('<head>', '<head>\n' + touchOverrideScript);
    }

    // 4. Audio Context Safety
    content = content.replace(/function\s+playSound\s*\(([^)]*)\)\s*\{/g, 
"function playSound($1) {\n" +
"    let _m = false;\n" +
"    if (typeof isMuted !== 'undefined' && isMuted) _m = true;\n" +
"    if (typeof sdkMuted !== 'undefined' && sdkMuted) _m = true;\n" +
"    if (typeof muted !== 'undefined' && muted) _m = true;\n" +
"    if (typeof window.isMuted !== 'undefined' && window.isMuted) _m = true;\n" +
"    if (_m || typeof audioCtx === 'undefined' || !audioCtx) return;\n" +
"    if (audioCtx.state === 'suspended') audioCtx.resume();\n");

    // Fix some playSound that had exactly `if (isMuted || !audioCtx) return;` which might now be redundant
    content = content.replace(/if\s*\([^)]*\)\s*return;\s*(?=\s*const osc)/g, "");

    if (original !== content) {
        fs.writeFileSync(indexPath, content, 'utf-8');
        patchedCount++;
    }
});

console.log('Patched ' + patchedCount + ' games.');
