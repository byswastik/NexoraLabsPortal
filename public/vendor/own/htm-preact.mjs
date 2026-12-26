/** htm bound to Preact, as the package's own `htm/preact` does it. */
import htm from 'htm';
import { h, render, Component } from 'preact';
export { h, render, Component };
export const html = htm.bind(h);
