// Receives one compiled cartridge document from the portal and writes it into this frame.
// Only the direct parent (the portal's CartridgePlay view) may supply it, and only once.
(function () {
  if (!window.parent || window.parent === window) return;
  // Never write a cartridge with the site's own origin: only inside a sandbox with no origin.
  if (self.origin !== 'null') return;
  var loaded = false;
  function onMessage(event) {
    if (loaded || event.source !== window.parent) return;
    var data = event.data;
    if (!data || data.type !== 'NEXORA_CARTRIDGE_HOST_LOAD' || typeof data.html !== 'string') return;
    loaded = true;
    window.removeEventListener('message', onMessage);
    document.open();
    document.write(data.html);
    document.close();
  }
  window.addEventListener('message', onMessage);
  window.parent.postMessage({ type: 'NEXORA_CARTRIDGE_HOST_READY' }, '*');
})();
