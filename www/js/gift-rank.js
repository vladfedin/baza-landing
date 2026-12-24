/*
  The line above «Принять дар» names the rank a newcomer gets today. Ranks
  change at an instant (the app's shared/types/user.ts, ARRIVAL_COHORTS), so the
  page holds both lines: `data-until` — shown before the instant, `data-from` —
  from it on. A tab left open over midnight changes too.
*/
(function () {
  'use strict';

  var lines = document.querySelectorAll('.gift-cta__lead[data-until], .gift-cta__lead[data-from]');
  if (!lines.length) return;

  function pick() {
    var now = Date.now(), next = Infinity;
    lines.forEach(function (line) {
      var from = Date.parse(line.getAttribute('data-from')), until = Date.parse(line.getAttribute('data-until'));
      line.hidden = now < from || now >= until;
      [from, until].forEach(function (at) { if (at > now) next = Math.min(next, at); });
    });
    // setTimeout holds 24.8 days at most; a farther instant waits for a reload
    if (next - now < 86400000) setTimeout(pick, next - now + 50);
  }
  pick();
})();
