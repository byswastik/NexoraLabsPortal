/**
 * NexoraPlay's own stand-in for troika-three-text: the same Text with the same settings, drawn on a small
 * canvas in the browser's letters. The real one fetches its font from another site, which a game here may not.
 */
import { CanvasTexture, Color, DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';

const PX = 96;
const NAMES = ['text', 'fontSize', 'color', 'anchorX', 'anchorY', 'maxWidth', 'textAlign', 'lineHeight', 'fontWeight', 'fontStyle', 'outlineWidth', 'outlineColor', 'fillOpacity', 'font', 'letterSpacing', 'depthOffset',
  'strokeWidth', 'strokeColor', 'curveRadius', 'direction', 'overflowWrap', 'whiteSpace', 'outlineBlur', 'outlineOpacity', 'outlineOffsetX', 'outlineOffsetY', 'glyphGeometryDetail', 'sdfGlyphSize', 'gpuAccelerateSDF', 'clipRect', 'orientation'];
const START = { text: '', fontSize: 0.1, color: null, anchorX: 0, anchorY: 0, maxWidth: Infinity, textAlign: 'left', lineHeight: 'normal', fontWeight: 'normal', fontStyle: 'normal', outlineWidth: 0, outlineColor: 0, fillOpacity: 1 };

/** How far an edge lies from the anchor: a word, a share of the size, or a length. */
const shift = (anchor, size, words) => (typeof anchor === 'number' ? anchor : /%$/.test(anchor) ? (parseFloat(anchor) / 100) * size : (words[anchor] ?? 0) * size);

export class Text extends Mesh {
  constructor() {
    super(new PlaneGeometry(1, 1), new MeshBasicMaterial({ transparent: true, side: DoubleSide, depthWrite: false, toneMapped: false }));
    this.isTroikaText = true;
    this._said = { ...START };
    this._stale = true;
    this.textRenderInfo = null;
  }

  onBeforeRender() { if (this._stale) this.sync(); }

  updateMatrixWorld(force) { if (this._stale) this.sync(); super.updateMatrixWorld(force); }

  sync(done) {
    this._stale = false;
    const { text, fontSize, color, anchorX, anchorY, maxWidth, textAlign, lineHeight, fontWeight, fontStyle, outlineWidth, outlineColor, fillOpacity } = this._said;
    const canvas = document.createElement('canvas');
    const c = canvas.getContext('2d');
    const look = `${fontStyle || 'normal'} ${fontWeight === 'normal' ? 400 : fontWeight} ${PX}px system-ui, sans-serif`;
    c.font = look;
    const wide = (maxWidth / fontSize) * PX;
    const lines = String(text ?? '').split('\n').flatMap((row) => {
      const out = [];
      let line = '';
      for (const word of row.split(' ')) {
        const longer = line ? `${line} ${word}` : word;
        if (line && c.measureText(longer).width > wide) { out.push(line); line = word; } else line = longer;
      }
      return [...out, line];
    });
    const edge = Math.max(4, (typeof outlineWidth === 'number' ? outlineWidth / fontSize : parseFloat(outlineWidth) / 100 || 0) * PX);
    const step = PX * (typeof lineHeight === 'number' ? lineHeight : 1.2);
    canvas.width = Math.max(1, Math.ceil(Math.max(...lines.map((l) => c.measureText(l).width)) + edge * 2));
    canvas.height = Math.ceil(lines.length * step + edge * 2);
    c.font = look;
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.textAlign = textAlign === 'center' || textAlign === 'right' ? textAlign : 'left';
    const x = textAlign === 'center' ? canvas.width / 2 : textAlign === 'right' ? canvas.width - edge : edge;
    lines.forEach((l, i) => {
      const y = edge + step * (i + 0.5);
      if (outlineWidth) { c.lineWidth = edge * 2; c.strokeStyle = new Color(outlineColor).getStyle(); c.strokeText(l, x, y); }
      c.fillStyle = new Color(color ?? 0xffffff).getStyle();
      c.fillText(l, x, y);
    });
    const [w, h, rim] = [(canvas.width / PX) * fontSize, (canvas.height / PX) * fontSize, (edge / PX) * fontSize];
    this.geometry.dispose();
    this.geometry = new PlaneGeometry(w, h);
    this.geometry.translate(w / 2 - rim - shift(anchorX, w - rim * 2, { left: 0, center: 0.5, right: 1 }), rim - h / 2 + shift(anchorY, h - rim * 2, { top: 0, 'top-baseline': 0.2, 'top-cap': 0.1, middle: 0.5, 'bottom-baseline': 0.8, bottom: 1 }), 0);
    this.geometry.computeBoundingSphere();
    this.material.map?.dispose();
    this.material.map = new CanvasTexture(canvas);
    this.material.map.colorSpace = SRGBColorSpace;
    this.material.opacity = fillOpacity;
    this.material.transparent = true;
    this.material.needsUpdate = true;
    const [x0, y0] = [this.geometry.attributes.position.getX(0), this.geometry.attributes.position.getY(0)];
    this.textRenderInfo = { blockBounds: [x0, y0 - h, x0 + w, y0], visibleBounds: [x0, y0 - h, x0 + w, y0] };
    if (done) queueMicrotask(done);
    this.dispatchEvent({ type: 'synccomplete' });
  }

  dispose() { this.geometry.dispose(); this.material.map?.dispose(); this.material.dispose(); }
}
for (const name of NAMES) Object.defineProperty(Text.prototype, name, { get() { return this._said[name]; }, set(value) { if (this._said[name] !== value) { this._said[name] = value; this._stale = true; } } });

export class BatchedText extends Text { addText(one) { this.add(one); } removeText(one) { this.remove(one); } }
export const preloadFont = (options, done) => { if (done) queueMicrotask(done); };
export const configureTextBuilder = () => {};
export const getTextRenderInfo = (options, done) => done({});
export const createTextDerivedMaterial = (material) => material;
export default { Text, preloadFont, configureTextBuilder };
