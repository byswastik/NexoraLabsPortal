/**
 * Pixi for React, version 8, with the parts of version 7 beside it (Stage, Sprite, Container …), because
 * most AI tools still write those. The two differ in how a picture is named and in what useTick hands over.
 */
import { forwardRef, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatedSprite as PixiAnimated, Assets, BitmapText as PixiBitmapText, Container as PixiContainer, Graphics as PixiGraphics, Sprite as PixiSprite, Text as PixiText, TilingSprite as PixiTiling, Texture } from 'pixi.js';
import { Application, extend, useApplication, useTick as tick8 } from '@pixi/react';
import { PixiToReactEventPropNames } from './node_modules/@pixi/react/lib/constants/EventPropNames.mjs';
export { Application, extend, useApplication, useExtend, createRoot, applyProps } from '@pixi/react';

let seven = false;
export const useTick = (what, on = true) => {
  const now = useRef(what);
  now.current = what;
  if (typeof what === 'object') return tick8(what);
  return tick8({ isEnabled: on, callback: useCallback((ticker) => now.current?.(seven ? ticker.deltaTime : ticker, ticker), []) });
};
export const useApp = () => useApplication().app;

/** Version 7 said pointerdown, 8 says onPointerDown; a point could be a list. */
const props8 = (props) => {
  const out = {};
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined) continue;
    const event = PixiToReactEventPropNames[`on${key}`] || PixiToReactEventPropNames[key];
    if (event) out[event] = value;
    else if (key === 'interactive') out.eventMode = value ? 'static' : 'auto';
    else if (key === 'buttonMode') out.cursor = value ? 'pointer' : 'default';
    else if (Array.isArray(value) && /^(position|scale|anchor|pivot|skew|tilePosition|tileScale)$/.test(key)) out[key] = { x: value[0], y: value[1] ?? value[0] };
    else out[key] = value;
  }
  if (!out.eventMode && Object.keys(out).some((k) => /^on[A-Z]/.test(k))) out.eventMode = 'static';
  return out;
};

/** A picture by its address: nothing is drawn until it is there. */
function useTexture(image, texture) {
  const [loaded, setLoaded] = useState(null);
  useEffect(() => {
    if (texture || !image) return undefined;
    let here = true;
    Promise.resolve(typeof image === 'string' ? Assets.load(image) : Texture.from(image)).then((t) => here && setLoaded(t), () => {});
    return () => { here = false; };
  }, [image, texture]);
  return texture || loaded || Texture.EMPTY;
}

export const Stage = forwardRef(({ width = 800, height = 600, options = {}, children, onMount, onUnmount, raf, renderOnComponentChange, ...rest }, ref) => {
  seven = true;
  const { backgroundColor, background, backgroundAlpha, transparent, ...more } = options;
  const [app, setApp] = useState(null);
  useEffect(() => { app?.renderer?.resize?.(width, height); }, [app, width, height]);
  return <Application ref={ref} width={width} height={height} background={background ?? backgroundColor ?? 0} backgroundAlpha={transparent ? 0 : backgroundAlpha ?? 1} antialias {...more} {...rest}
    onInit={(made) => { setApp(made); onMount?.(made); }}>{children}</Application>;
});
extend({ Container: PixiContainer, Sprite: PixiSprite, Text: PixiText, Graphics: PixiGraphics, TilingSprite: PixiTiling, AnimatedSprite: PixiAnimated, BitmapText: PixiBitmapText });
export const Container = forwardRef((props, ref) => <pixiContainer ref={ref} {...props8(props)} />);
export const ParticleContainer = Container;
export const Sprite = forwardRef(({ image, source, texture, ...props }, ref) => <pixiSprite ref={ref} texture={useTexture(image ?? source, texture)} {...props8(props)} />);
export const TilingSprite = forwardRef(({ image, source, texture, ...props }, ref) => <pixiTilingSprite ref={ref} texture={useTexture(image ?? source, texture)} {...props8(props)} />);
export const Text = forwardRef(({ text = '', ...props }, ref) => <pixiText ref={ref} text={String(text)} {...props8(props)} />);
export const BitmapText = forwardRef(({ text = '', ...props }, ref) => <pixiBitmapText ref={ref} text={String(text)} {...props8(props)} />);
export const Graphics = forwardRef(({ draw, ...props }, ref) => <pixiGraphics ref={ref} draw={draw || (() => {})} {...props8(props)} />);
export const AnimatedSprite = forwardRef(({ images, textures, isPlaying = true, initialFrame, ...props }, ref) => {
  const [all, setAll] = useState(textures || null);
  const own = useRef(null);
  useEffect(() => { if (textures) setAll(textures); else if (images) Promise.all(images.map((i) => Assets.load(i))).then(setAll, () => {}); }, [textures, images?.join?.('|')]);
  useEffect(() => { const it = own.current; if (it) { if (isPlaying) it.play(); else it.stop(); } }, [isPlaying, all]);
  return all?.length ? <pixiAnimatedSprite ref={(it) => { own.current = it; if (typeof ref === 'function') ref(it); else if (ref) ref.current = it; }} textures={all} {...props8(props)} /> : null;
});
export const withPixiApp = (Part) => (props) => <Part {...props} app={useApp()} />;
