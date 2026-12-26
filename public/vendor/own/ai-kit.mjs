/**
 * NexoraPlay's own stand-in for the kits of AI services. A made game cannot reach them, so every request
 * is turned down, which games answer with words of their own; lists in a kit (Type.OBJECT) keep working.
 */
const no = () => Promise.reject(new Error('This game has no AI service here'));
const ask = () => new Proxy(function () {}, {
  get: (t, k) => (k === 'then' ? (ok, bad) => no().then(ok, bad) : k === 'catch' ? (bad) => no().catch(bad) : k === 'finally' ? (f) => no().finally(f) : typeof k === 'symbol' ? undefined : ask()),
  apply: () => ask(), construct: () => ask()
});
const kit = new Proxy(function () {}, { get: (t, k) => (k === 'prototype' || typeof k === 'symbol' ? t[k] : String(k)), apply: () => ask(), construct: () => ask() });
export default kit;
export { kit as GoogleGenAI, kit as GoogleGenerativeAI, kit as Type, kit as SchemaType, kit as Modality, kit as HarmCategory, kit as HarmBlockThreshold, kit as FunctionCallingConfigMode, kit as FunctionCallingMode, kit as DynamicRetrievalConfigMode, kit as MediaResolution, kit as PersonGeneration, kit as SafetyFilterLevel, kit as ThinkingLevel, kit as FinishReason, kit as ApiError, kit as Chat, kit as Session, kit as createUserContent, kit as createPartFromUri, kit as createPartFromBase64, kit as OpenAI, kit as Anthropic, kit as Groq, kit as generateText, kit as streamText, kit as generateObject };
