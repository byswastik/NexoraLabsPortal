/**
 * Vue and Svelte keep a component in a file of its own kind. This turns such a file into a plain
 * module, in the maker's browser, with the compiler those projects use. Loaded only for them.
 */
import { GameProblem } from './prepareGame.js';

const TOOLS = '/vendor/maker/';
const ready = {};
/** A compiler, once per visit. Exported so that a test can hand in its own. */
export function loadCompiler(kind, given) {
  if (given) ready[kind] = Promise.resolve(given);
  ready[kind] ||= import(/* @vite-ignore */ `${location.origin}${TOOLS}${kind}-compiler.mjs`).catch(() => {
    ready[kind] = null;
    throw new GameProblem('try_again');
  });
  return ready[kind];
}

const broken = (line) => new GameProblem(line ? 'code_broken' : 'not_playable', { line: line || 0 });
const idOf = (name) => { let h = 7; for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h.toString(36); };

/** `{ code, styles }` of a .vue file: TypeScript stays in, the next step takes it out. */
export async function vueComponent(name, text) {
  const vue = await loadCompiler('vue');
  const { descriptor, errors } = vue.parse(text, { filename: name });
  if (errors.length) throw broken(errors[0].loc?.start?.line);
  const id = idOf(name);
  const scoped = descriptor.styles.some((s) => s.scoped);
  // Without hoisting the compiler never runs code to fold constants, which the site's policy forbids
  const template = { source: descriptor.template?.content, filename: name, id, scoped, slotted: descriptor.slotted, compilerOptions: { hoistStatic: false, scopeId: scoped ? `data-v-${id}` : undefined } };
  let code = 'const __part = {};';
  try {
    if (descriptor.script || descriptor.scriptSetup) {
      code = vue.compileScript(descriptor, { id, inlineTemplate: Boolean(descriptor.scriptSetup), genDefaultAs: '__part', templateOptions: template }).content;
    }
    if (descriptor.template && !descriptor.scriptSetup) {
      const made = vue.compileTemplate({ ...template, compilerOptions: { ...template.compilerOptions, expressionPlugins: descriptor.script?.lang === 'ts' ? ['typescript'] : [] } });
      if (made.errors.length) throw broken((made.errors[0].loc?.start?.line || 1) + (descriptor.template.loc.start.line - 1));
      code += `\n${made.code.replace(/\bexport function render\b/, 'function render')}\n__part.render = render;`;
    }
  } catch (err) {
    throw err instanceof GameProblem ? err : broken(err?.loc?.line || Number(/\((\d+):\d+\)/.exec(err?.message || '')?.[1]));
  }
  if (scoped) code += `\n__part.__scopeId = "data-v-${id}";`;
  const styles = descriptor.styles.map((s) => vue.compileStyle({ source: s.content, filename: name, id: `data-v-${id}`, scoped: s.scoped }).code);
  return { code: `${code}\nexport default __part;`, styles };
}

/** `{ code, styles }` of a .svelte file, or of a .svelte.js one with runes in it. */
export async function svelteComponent(name, text) {
  const svelte = await loadCompiler('svelte');
  try {
    const options = { filename: name, generate: 'client', dev: false };
    if (!/\.svelte$/i.test(name)) return { code: svelte.compileModule(text, options).js.code, styles: [] };
    const made = svelte.compile(text, { ...options, css: 'external' });
    return { code: made.js.code, styles: made.css?.code ? [made.css.code] : [] };
  } catch (err) {
    throw broken(err?.start?.line);
  }
}
