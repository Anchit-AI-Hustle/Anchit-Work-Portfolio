/* Shared platform detection for /get-games and /get-movies install pages. */
(function () {
  function detectPlatform() {
    var standalone =
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true;
    if (standalone) return 'installed';

    var ua = navigator.userAgent || '';
    if (/Android/i.test(ua)) return 'android';

    var isIos =
      /iPhone|iPad|iPod/i.test(ua) ||
      (/Macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1);
    if (isIos) {
      var isOther = /CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo|GSA|FBAN|FBAV|Instagram|Line/i.test(ua);
      var isSafari = /Safari/i.test(ua) && !isOther;
      return isSafari ? 'ios-safari' : 'ios-other';
    }
    return 'desktop';
  }

  function init() {
    var root = document.getElementById('installRoot');
    if (!root) return;
    var platform = detectPlatform();
    root.setAttribute('data-platform', platform);

    var installedBanner = document.getElementById('installedBanner');
    var qrCard = document.getElementById('qrCard');
    var androidCard = document.getElementById('androidCard');
    var iosCard = document.getElementById('iosCard');
    var safariHint = document.getElementById('safariHint');
    var androidBtn = document.getElementById('androidBtn');
    var iosBtn = document.getElementById('iosBtn');

    if (platform === 'installed') {
      if (installedBanner) installedBanner.hidden = false;
      if (qrCard) qrCard.hidden = true;
      return;
    }

    if (platform === 'android') {
      if (qrCard) qrCard.hidden = true;
      if (iosCard) iosCard.hidden = true;
      if (androidBtn) androidBtn.classList.add('primary');
    } else if (platform === 'ios-safari' || platform === 'ios-other') {
      if (qrCard) qrCard.hidden = true;
      if (androidCard) androidCard.hidden = true;
      if (iosBtn) iosBtn.classList.add('primary');
      if (safariHint && platform === 'ios-other') safariHint.hidden = false;
    } else {
      if (qrCard) qrCard.hidden = false;
      if (androidCard) androidCard.hidden = false;
      if (iosCard) iosCard.hidden = false;
      if (androidBtn) androidBtn.classList.add('primary');
      if (iosBtn) iosBtn.classList.add('primary');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
