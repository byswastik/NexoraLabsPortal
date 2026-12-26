/**
 * "Record a clip": films a built-in game while it is played, up to twenty seconds, and hands the film to the
 * phone's share sheet or saves it. Everything happens in the browser; nothing is sent to us. The strip at the
 * bottom of the film says which game it is and where it can be played.
 */
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { FocusTrap } from '../utils/a11y.js';
import { i18n } from '../utils/i18n.js';
import { showToast } from './Toast.js';

const LONGEST_MS = 20_000;
// The kind phones and chats like best comes first
const KINDS = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
const SILENT = ['video/mp4;codecs=avc1.42E01F', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']; // nothing is said of sound that is not there
const ct = (key, params) => i18n.t(`clip.${key}`, params);
let running = null;

const kindOf = (sound) => (sound ? KINDS : SILENT).find((k) => MediaRecorder.isTypeSupported(k)) || '';

/** A computer that hardly keeps up with the game would write a large film for minutes: it makes a smaller one. */
async function filmSize() {
  const from = performance.now();
  for (let i = 0; i < 6; i += 1) await new Promise(requestAnimationFrame);
  return performance.now() - from > 6 * 45 ? { side: 720, fps: 15 } : { side: 1280, fps: 30 };
}

/**
 * Starts filming; `tick` hears the seconds, `ending` that filming is over (a slow machine is still writing the
 * film then), `done` the film, or null when it came to nothing.
 */
export async function startClip(view, { tick, ending, done }) {
  stopClip();
  const { side, fps } = await filmSize();
  const win = view.iframeElement?.contentWindow, doc = win?.document;
  const frame = doc?.documentElement?.getBoundingClientRect();
  if (!frame?.width || !win.innerHeight) return false;
  const wide = win.innerWidth, high = win.innerHeight, scale = side / Math.max(wide, high);
  const canvas = document.createElement('canvas');
  const strip = Math.round(Math.min(wide, high) * scale * 0.075);
  // Film sizes are even numbers
  canvas.width = Math.round((wide * scale) / 2) * 2;
  canvas.height = Math.round((high * scale + strip) / 2) * 2;
  const pen = canvas.getContext('2d', { alpha: false });
  const videos = new Map(); // 3D pictures are gone by the time one can copy them, so they come as a stream
  const deep = () => new Set([...(win.NexoraSDK?.glContexts || [])].map((gl) => gl.canvas));
  const layers = () => [...win.document.querySelectorAll('canvas')].filter((c) => {
    const r = c.getBoundingClientRect();
    return c.width > 1 && r.width * r.height > wide * high * 0.12 && win.getComputedStyle(c).visibility !== 'hidden';
  });
  const pictureOf = (c) => {
    if (videos.has(c)) return videos.get(c);
    if (!deep().has(c)) return c;
    const v = document.createElement('video');
    Object.assign(v, { muted: true, playsInline: true, srcObject: c.captureStream(fps) });
    v.play().catch(() => {});
    videos.set(c, v);
    return v;
  };
  const back = doc.body ? win.getComputedStyle(doc.body).backgroundColor : '#000000';
  const title = view.game.title, home = location.host;
  let last = 0, over = false;
  const draw = () => {
    if (over || !view.iframeElement?.isConnected || !win.document?.body) return;
    requestAnimationFrame(draw); // our own: the game's loop holds one caller only
    const now = performance.now();
    if (now - last < 1000 / fps - 4) return;
    last = now;
    pen.fillStyle = /rgba?\(.*, 0\)|transparent/.test(back) ? '#000000' : back;
    pen.fillRect(0, 0, canvas.width, canvas.height);
    for (const c of layers()) {
      const r = c.getBoundingClientRect(), picture = pictureOf(c);
      try { pen.drawImage(picture, r.left * scale, r.top * scale, r.width * scale, r.height * scale); } catch (_) { /* not a picture yet */ }
    }
    const y = canvas.height - strip, pad = strip * 0.42;
    pen.fillStyle = '#14101f';
    pen.fillRect(0, y, canvas.width, strip);
    pen.font = `800 ${Math.round(strip * 0.46)}px "Plus Jakarta Sans", sans-serif`;
    pen.textBaseline = 'middle';
    pen.fillStyle = '#ffffff';
    pen.textAlign = 'left';
    pen.fillText(title, pad, y + strip * 0.53, canvas.width * 0.5);
    pen.fillStyle = '#ffd166';
    pen.textAlign = 'right';
    pen.fillText(home, canvas.width - pad, y + strip * 0.53, canvas.width * 0.45);
  };
  draw();

  const film = canvas.captureStream(fps);
  let mixer = null;
  try {
    const sounds = win.NexoraSDK?.soundStreams?.() || [];
    if (sounds.length) {
      mixer = new AudioContext();
      // A film with a sound track that stays asleep never gets its first picture (a device without a
      // loudspeaker, a browser that keeps sound shut): then it is a silent film.
      if (mixer.state !== 'running') await Promise.race([mixer.resume(), new Promise((r) => setTimeout(r, 400))]);
      if (mixer.state !== 'running') throw new Error('asleep');
      const out = mixer.createMediaStreamDestination();
      sounds.forEach((s) => mixer.createMediaStreamSource(s).connect(out));
      film.addTrack(out.stream.getAudioTracks()[0]);
    }
  } catch (_) { mixer?.close().catch(() => {}); mixer = null; }
  if (!view.iframeElement?.isConnected) { over = true; film.getTracks().forEach((t) => t.stop()); mixer?.close().catch(() => {}); return false; }

  const parts = [];
  let rec;
  try { rec = new MediaRecorder(film, { mimeType: kindOf(film.getAudioTracks().length > 0), videoBitsPerSecond: side > 1000 ? 5_000_000 : 1_500_000, audioBitsPerSecond: 128_000 }); } catch (_) { over = true; mixer?.close(); return false; }
  const began = performance.now();
  const clock = setInterval(() => {
    const s = (performance.now() - began) / 1000;
    tick(Math.floor(s));
    if (s * 1000 >= LONGEST_MS || !view.iframeElement?.isConnected) stopClip();
  }, 250);
  rec.ondataavailable = (e) => { if (e.data?.size) parts.push(e.data); };
  let told = false;
  rec.onstop = () => {
    if (told) return;
    told = true;
    over = true;
    clearInterval(clock);
    film.getTracks().forEach((t) => t.stop());
    videos.forEach((v) => v.srcObject?.getTracks().forEach((t) => t.stop()));
    mixer?.close().catch(() => {});
    const blob = new Blob(parts, { type: (rec.mimeType || 'video/webm').split(';')[0] });
    done(performance.now() - began > 900 && blob.size > 2000 ? { blob, width: canvas.width, height: canvas.height } : null);
    canvas.width = canvas.height = 0;
  };
  rec.start(1000);
  running = { rec, end: () => { over = true; clearInterval(clock); ending?.(); setTimeout(() => rec.onstop(), 20_000); } }; // a recorder that never answers has made no film
  tick(0);
  return true;
}

export function stopClip() {
  const film = running;
  running = null;
  if (!film || film.rec.state === 'inactive') return;
  film.end();
  film.rec.stop();
}

/** The film in a window: watch it, share it or save it. */
export function showClip(view, { blob, width, height }, closed) {
  const url = URL.createObjectURL(blob);
  const name = `${view.game.id}-nexoraplay.${blob.type.includes('mp4') ? 'mp4' : 'webm'}`;
  const file = typeof File === 'function' ? new File([blob], name, { type: blob.type }) : null;
  const canShare = Boolean(file && navigator.canShare?.({ files: [file] }));
  const el = document.createElement('div');
  el.className = 'cartridge-modal-overlay creator-sheet-overlay';
  el.id = 'clip-sheet';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', 'clip-title');
  el.innerHTML = `
    <div class="creator-sheet clip-sheet">
      <div class="creator-sheet-head">
        <h2 id="clip-title">${escapeHtml(ct('title'))}</h2>
        <button type="button" class="close-btn" data-clip="close" aria-label="${escapeAttribute(i18n.t('common.close'))}">&times;</button>
      </div>
      <video class="clip-film" src="${url}" width="${width}" height="${height}" autoplay loop muted playsinline controls></video>
      <div class="creator-sheet-actions">
        ${canShare ? `<button type="button" class="btn-cyber" data-clip="share">${escapeHtml(ct('share'))}</button>` : ''}
        <button type="button" class="${canShare ? 'btn-cyber-outline' : 'btn-cyber'}" data-clip="save">${escapeHtml(ct('save'))}</button>
      </div>
      <p class="creator-sheet-fineprint">${escapeHtml(ct('note'))}</p>
    </div>`;
  document.body.appendChild(el);
  const close = () => { window.removeEventListener('popstate', close); trap.deactivate(); el.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); closed?.(); view.focusGameFrame?.(); };
  const trap = new FocusTrap(el, { initialFocus: () => el.querySelector('.creator-sheet-actions button'), onEscape: close, returnFocus: true });
  trap.activate();
  window.addEventListener('popstate', close);
  el.addEventListener('click', async (e) => {
    const what = e.target === el ? 'close' : e.target.closest('[data-clip]')?.dataset.clip;
    if (what === 'close') close();
    if (what === 'share') navigator.share({ files: [file], title: view.game.title, text: `${location.origin}/game/${view.game.id}` }).catch(() => {});
    if (what === 'save') {
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast(ct('saved'));
    }
  });
}
