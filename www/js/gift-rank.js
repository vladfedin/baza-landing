/*
  The line above «Принять дар» names the rank a newcomer gets today. Ranks
  change at an instant (the app's shared/types/user.ts, ARRIVAL_COHORTS), so the
  page holds both lines: `data-until` — shown before the instant, `data-from` —
  from it on; a line may carry both. A tab left open over midnight changes too.
*/
(function () {
  'use strict';

  var lines = document.querySelectorAll('.gift-cta__lead[data-until], .gift-cta__lead[data-from]');
  if (!lines.length) return;

  var timer;
  function pick() {
    clearTimeout(timer);
    var now = Date.now(), next = Infinity;
    lines.forEach(function (line) {
      var from = Date.parse(line.getAttribute('data-from')), until = Date.parse(line.getAttribute('data-until'));
      line.hidden = now < from || now >= until;
      [from, until].forEach(function (at) { if (at > now) next = Math.min(next, at); });
    });
    // setTimeout holds 24.8 days at most: a farther instant is reached day by day
    if (next < Infinity) timer = setTimeout(pick, Math.min(next - now + 50, 86400000));
  }
  pick();
  // a machine that slept through midnight: its timers are late, the look at the tab is not
  document.addEventListener('visibilitychange', pick);
})();
