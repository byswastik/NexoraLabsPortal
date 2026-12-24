/** Hands a drawn picture to the phone's share sheet, or saves it where there is none. */
import { showToast } from './Toast.js';

export function sharePicture(canvas, { file: name, title, text, saved }) {
  canvas.toBlob(async (blob) => {
    canvas.width = canvas.height = 0;
    if (!blob) return;
    const file = typeof File === 'function' ? new File([blob], name, { type: 'image/png' }) : null;
    try {
      if (file && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title, text }); return; }
    } catch (err) { if (err?.name === 'AbortError') return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    showToast(saved);
  }, 'image/png');
}
