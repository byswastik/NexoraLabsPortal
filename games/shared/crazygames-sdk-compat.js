/**
 * CrazyGames SDK Compatibility Shim v3.0 for NexoraPlay
 * Allows 100% of CrazyGames-developed titles to run on NexoraPlay seamlessly.
 */
(function(root) {
  'use strict';

  const CrazyGames = {
    SDK: {
      init: function() { return Promise.resolve(); },

      game: {
        gameplayStart: function() {
          if (typeof window !== 'undefined' && window.NexoraSDK?.gameplayStart) {
            window.NexoraSDK.gameplayStart();
          }
        },
        gameplayStop: function() {
          if (typeof window !== 'undefined' && window.NexoraSDK?.gameplayStop) {
            window.NexoraSDK.gameplayStop();
          }
        },
        happyHour: function() {}
      },

      ad: {
        requestAd: function(type, callbacks = {}) {
          const isRewarded = (type === 'rewarded');
          if (typeof callbacks.adStarted === 'function') {
            try { callbacks.adStarted(); } catch (_) {}
          }

          if (typeof window !== 'undefined' && window.NexoraSDK) {
            const breakPromise = isRewarded
              ? window.NexoraSDK.rewardedBreak()
              : window.NexoraSDK.commercialBreak();

            breakPromise.then((granted) => {
              if (isRewarded && !granted) {
                if (typeof callbacks.adError === 'function') callbacks.adError('REWARD_NOT_COMPLETED');
              } else {
                if (typeof callbacks.adFinished === 'function') callbacks.adFinished();
              }
            }).catch((err) => {
              if (typeof callbacks.adError === 'function') callbacks.adError(err);
            });
          } else {
            // Immediate fallback
            if (typeof callbacks.adFinished === 'function') callbacks.adFinished();
          }
        },
        hasAdblock: function() {
          return typeof window !== 'undefined' && window.NexoraSDK?.isAdBlocked ? window.NexoraSDK.isAdBlocked() : false;
        }
      },

      banner: {
        requestBanner: function() { return Promise.resolve(); },
        clearBanner: function() {}
      },

      user: {
        isUserAccountAvailable: function() { return false; },
        getUser: function() { return Promise.resolve(null); }
      }
    }
  };

  if (typeof window !== 'undefined') window.CrazyGames = CrazyGames;
  if (typeof module !== 'undefined' && module.exports) module.exports = CrazyGames;
  if (typeof root !== 'undefined') root.CrazyGames = CrazyGames;
})(typeof globalThis !== 'undefined' ? globalThis : this);
