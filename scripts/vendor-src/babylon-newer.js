/* Calls that Babylon.js 7 and 8 added and AI tools write today, answered with the older ones they stand for. */
(function (add) {
  if (typeof BABYLON !== 'undefined') add(BABYLON);
  if (typeof module === 'object' && module.exports) add(module.exports);
})(function (B) {
  if (!B || !B.SceneLoader) return;
  var L = B.SceneLoader;
  // One address in place of a folder and a file name; a file by itself (ArrayBufferView, File) goes as it is
  var split = function (from) {
    if (typeof from !== 'string') return ['', from];
    if (/^(?:data|blob):/.test(from)) return ['', from];
    var cut = from.lastIndexOf('/') + 1;
    return [from.slice(0, cut), from.slice(cut)];
  };
  var asked = function (o) { return [o && o.onProgress, o && o.pluginExtension, o && o.name]; };
  B.ImportMeshAsync = B.ImportMeshAsync || function (from, scene, o) {
    var at = split(from), more = asked(o);
    return L.ImportMeshAsync(o && o.meshNames || '', (o && o.rootUrl) || at[0], at[1], scene, more[0], more[1], more[2]);
  };
  B.AppendSceneAsync = B.AppendSceneAsync || function (from, scene, o) { var at = split(from), more = asked(o); return L.AppendAsync((o && o.rootUrl) || at[0], at[1], scene, more[0], more[1], more[2]); };
  B.LoadSceneAsync = B.LoadSceneAsync || function (from, engine, o) { var at = split(from), more = asked(o); return L.LoadAsync((o && o.rootUrl) || at[0], at[1], engine, more[0], more[1], more[2]); };
  B.LoadAssetContainerAsync = B.LoadAssetContainerAsync || function (from, scene, o) { var at = split(from), more = asked(o); return L.LoadAssetContainerAsync((o && o.rootUrl) || at[0], at[1], scene, more[0], more[1], more[2]); };

  // The sound engine of version 8: sounds that are made with `await` and carry their own volume
  if (B.CreateAudioEngineAsync) return;
  var ready = function (v) { return Promise.resolve(v); };
  var make = function (name, from, o) {
    o = o || {};
    return new Promise(function (done) {
      var sound = null;
      var out = {
        name: name, onEndedObservable: new B.Observable(),
        play: function (p) { p = p || {}; if (p.volume !== undefined) sound.setVolume(p.volume); if (p.loop !== undefined) sound.loop = p.loop; sound.play(p.waitTime || 0, p.startOffset || 0, p.duration); },
        pause: function () { sound.pause(); }, resume: function () { sound.play(); }, stop: function () { sound.stop(); }, dispose: function () { sound.dispose(); },
        setVolume: function (v) { sound.setVolume(v); }, stereo: {}, spatial: { attachAsync: function () { return ready(); }, attach: function () {}, position: new B.Vector3(0, 0, 0) },
        get volume() { return sound.getVolume(); }, set volume(v) { sound.setVolume(v); },
        get loop() { return sound.loop; }, set loop(v) { sound.loop = v; },
        get playbackRate() { return sound._playbackRate || 1; }, set playbackRate(v) { sound.setPlaybackRate(v); }
      };
      var told = false, tell = function () { if (!told) { told = true; done(out); } };
      sound = new B.Sound(name, from, null, tell, { loop: Boolean(o.loop), autoplay: Boolean(o.autoplay), volume: o.volume === undefined ? 1 : o.volume, playbackRate: o.playbackRate || 1, maxDistance: o.spatialMaxDistance });
      sound.onended = function () { out.onEndedObservable.notifyObservers(out); };
      setTimeout(tell, 8000); // a sound that never comes does not hold up the game
    });
  };
  var bus = function (name) { return ready({ name: name, volume: 1, dispose: function () {} }); };
  var engine = {
    get volume() { return B.Engine.audioEngine ? B.Engine.audioEngine.getGlobalVolume() : 1; }, set volume(v) { if (B.Engine.audioEngine) B.Engine.audioEngine.setGlobalVolume(v); },
    setVolume: function (v) { engine.volume = v; }, get state() { return B.Engine.audioEngine && B.Engine.audioEngine.unlocked ? 'running' : 'suspended'; },
    listener: { attach: function () {}, position: new B.Vector3(0, 0, 0) }, unlockAsync: function () { if (B.Engine.audioEngine) B.Engine.audioEngine.unlock(); return ready(); }, resumeAsync: function () { return engine.unlockAsync(); }, pauseAsync: ready,
    createSoundAsync: make, createStreamingSoundAsync: make, createSoundBufferAsync: ready, createBusAsync: bus, createMainBusAsync: bus, dispose: function () {}
  };
  B.CreateAudioEngineAsync = function () { return ready(engine); };
  B.CreateSoundAsync = make;
  B.CreateStreamingSoundAsync = make;
  B.CreateSoundBufferAsync = function (from) { return ready(from); };
  B.CreateAudioBusAsync = bus;
});
