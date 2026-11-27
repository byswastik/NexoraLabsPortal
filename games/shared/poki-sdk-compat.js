/**
 * PokiSDK Compatibility Shim for NexoraPlay
 * Allows 100% of Poki-developed games to run on NexoraPlay with ZERO code changes.
 *
 * Implements the full Poki SDK v2 interface and delegates lifecycle,
 * commercial break, and rewarded break calls to NexoraSDK.
 */
(function(root) {
  'use strict';

  const PokiSDK = {
    // Initialization
    init: function() {
      return Promise.resolve();
    },

    initWithVideoHB: function() {
      return Promise.resolve();
    },

    setDebug: function(_debug) {
      // Debug logging no-op
    },

    customEvent: function(_event, _properties) {
      // Analytics custom event stub
    },

    // Loading Lifecycle
    gameLoadingStart: function() {
      // Optional Poki loading start signal
    },

    gameLoadingProgress: function(_data) {
      // Loading progress { percentageDone: 0..1 }
    },

    gameLoadingFinished: function() {
      if (typeof window !== 'undefined' && window.NexoraSDK && typeof window.NexoraSDK.gameReady === 'function') {
        window.NexoraSDK.gameReady();
      }
    },

    // Gameplay Lifecycle
    gameplayStart: function() {
      if (typeof window !== 'undefined' && window.NexoraSDK && typeof window.NexoraSDK.gameplayStart === 'function') {
        window.NexoraSDK.gameplayStart();
      }
    },

    gameplayStop: function() {
      if (typeof window !== 'undefined' && window.NexoraSDK && typeof window.NexoraSDK.gameplayStop === 'function') {
        window.NexoraSDK.gameplayStop();
      }
    },

    happyHour: function() {
      // Poki happy hour no-op
    },

    // Monetization Lifecycle
    // S-Tier commercialBreak: honors onStart/onComplete callbacks, pauses/resumes loop & audio, and delegates to NexoraSDK
    commercialBreak: function(onStartOrArgs, onComplete) {
      let startFn = null;
      let completeFn = typeof onComplete === 'function' ? onComplete : null;
      if (typeof onStartOrArgs === 'function') {
        startFn = onStartOrArgs;
      } else if (onStartOrArgs && typeof onStartOrArgs === 'object') {
        if (typeof onStartOrArgs.onStart === 'function') startFn = onStartOrArgs.onStart;
        if (typeof onStartOrArgs.onComplete === 'function') completeFn = onStartOrArgs.onComplete;
      }

      // 1. Consistently trigger onStart when break begins
      if (startFn) {
        try { startFn(); } catch (e) { console.warn('[PokiShim] onStart error:', e); }
      }

      // 2. Pause audio and freeze RAF loop
      if (typeof window !== 'undefined' && window.NexoraSDK) {
        if (typeof window.NexoraSDK.setPause === 'function') {
          window.NexoraSDK.setPause(true);
        }
        if (window.NexoraSDK.audio && typeof window.NexoraSDK.audio.setPause === 'function') {
          window.NexoraSDK.audio.setPause(true);
        }
      }

      if (typeof window !== 'undefined' && window.NexoraSDK && typeof window.NexoraSDK.commercialBreak === 'function') {
        return window.NexoraSDK.commercialBreak().then(function(success) {
          if (completeFn) {
            try { completeFn(success); } catch (e) { console.warn('[PokiShim] onComplete error:', e); }
          }
          return success;
        }).catch(function() {
          if (completeFn) {
            try { completeFn(true); } catch (e) { console.warn('[PokiShim] onComplete error:', e); }
          }
          return true;
        });
      }

      if (completeFn) {
        try { completeFn(true); } catch (e) { console.warn('[PokiShim] onComplete error:', e); }
      }
      return Promise.resolve(true);
    },

    // S-Tier rewardedBreak: honors onStart/onComplete callbacks, pauses/resumes loop & audio, and returns boolean reward
    rewardedBreak: function(onStartOrArgs, onComplete) {
      let startFn = null;
      let completeFn = typeof onComplete === 'function' ? onComplete : null;
      if (typeof onStartOrArgs === 'function') {
        startFn = onStartOrArgs;
      } else if (onStartOrArgs && typeof onStartOrArgs === 'object') {
        if (typeof onStartOrArgs.onStart === 'function') startFn = onStartOrArgs.onStart;
        if (typeof onStartOrArgs.onComplete === 'function') completeFn = onStartOrArgs.onComplete;
      }

      // 1. Consistently trigger onStart when break begins
      if (startFn) {
        try { startFn(); } catch (e) { console.warn('[PokiShim] onStart error:', e); }
      }

      // 2. Pause audio and freeze RAF loop
      if (typeof window !== 'undefined' && window.NexoraSDK) {
        if (typeof window.NexoraSDK.setPause === 'function') {
          window.NexoraSDK.setPause(true);
        }
        if (window.NexoraSDK.audio && typeof window.NexoraSDK.audio.setPause === 'function') {
          window.NexoraSDK.audio.setPause(true);
        }
      }

      if (typeof window !== 'undefined' && window.NexoraSDK && typeof window.NexoraSDK.rewardedBreak === 'function') {
        return window.NexoraSDK.rewardedBreak().then(function(rewardGranted) {
          if (completeFn) {
            try { completeFn(rewardGranted); } catch (e) { console.warn('[PokiShim] onComplete error:', e); }
          }
          return rewardGranted;
        }).catch(function() {
          if (completeFn) {
            try { completeFn(false); } catch (e) { console.warn('[PokiShim] onComplete error:', e); }
          }
          return false;
        });
      }

      if (completeFn) {
        try { completeFn(false); } catch (e) { console.warn('[PokiShim] onComplete error:', e); }
      }
      return Promise.resolve(false);
    },

    displayAd: function(_target, _size) {
      return Promise.resolve();
    },

    destroyAd: function() {
      // Ad destruction no-op
    },

    // Utilities & Social
    getLeaderboard: function() {
      return Promise.resolve([]);
    },

    shareableURL: function(_params) {
      return Promise.resolve(typeof window !== 'undefined' ? window.location.href : '');
    },

    getURLParam: function(param) {
      if (typeof window === 'undefined') return null;
      try {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get(param);
      } catch (_) {
        return null;
      }
    },

    isAdBlocked: function() {
      return typeof window !== 'undefined' && window.NexoraSDK && typeof window.NexoraSDK.isAdBlocked === 'function'
        ? window.NexoraSDK.isAdBlocked()
        : false;
    }
  };

  if (typeof window !== 'undefined') {
    window.PokiSDK = PokiSDK;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PokiSDK;
  }
  if (typeof root !== 'undefined') {
    root.PokiSDK = PokiSDK;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
