/** React 19's additions to react-dom, see react-newer.js. */
(function (D, R) {
  if (!D || !D.createPortal || D.useFormStatus) return;
  D.useFormStatus = function () { return { pending: false, data: null, method: null, action: null }; };
  D.useFormState = R && R.useActionState;
  D.requestFormReset = function (form) { form.reset(); };
  ['preload', 'preloadModule', 'preconnect', 'prefetchDNS', 'preinit', 'preinitModule'].forEach(function (name) { D[name] = function () {}; });
})(typeof module === 'object' && module && module.exports && module.exports.createPortal ? module.exports : globalThis.ReactDOM, typeof module === 'object' && module && typeof require === 'function' ? require('react') : globalThis.React);
