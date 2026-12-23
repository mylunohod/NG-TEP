/* Runs in the browser only; the season ends automatically on January 15. */
(function () {
  'use strict';
  function refresh() {
    const date = new Date();
    const month = date.getMonth(), day = date.getDate();
    document.documentElement.classList.toggle('ng-holiday', (month === 11 && day >= 15) || (month === 0 && day <= 14));
  }
  refresh();
  window.addEventListener('pageshow', refresh);
  document.addEventListener('visibilitychange', refresh);
})();
