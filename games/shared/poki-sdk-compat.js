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
    commercialBreak: function() {
      if (typeof window !== 'undefined' && window.NexoraSDK && typeof window.NexoraSDK.commercialBreak === 'function') {
        return window.NexoraSDK.commercialBreak();
      }
      return Promise.resolve(true);
    },

    rewardedBreak: function() {
      if (typeof window !== 'undefined' && window.NexoraSDK && typeof window.NexoraSDK.rewardedBreak === 'function') {
        return window.NexoraSDK.rewardedBreak();
      }
      return Promise.resolve(true);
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
      return false;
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
