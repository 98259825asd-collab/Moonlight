/* ══════════════════════════════════════════════════════════════════════════
   Moonlight Saju — landing page interactions
   · Free Instant 2027 Mini Saju Reading (client-side, no network, no storage)
       – uses the verified manse engine (assets/saju-engine.js + saju-tables.js)
       – English narrative from assets/saju-content.js (built from ms_en_content.py)
   · Sample-report lightbox
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var GUMROAD_URL = 'https://9332638383031.gumroad.com/l/2027-korean-saju';
  var MIN_DATE = '1940-01-01';
  var MAX_NAME = 40;

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var ELEMENT_EN = { '木': 'Wood', '火': 'Fire', '土': 'Earth', '金': 'Metal', '水': 'Water' };
  var ELEMENT_ORDER = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'];

  var ICON_ARROW = '<svg class="icon" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_WATCH = '<svg class="year-card__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3.6 2.4 20.2h19.2L12 3.6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 9.4v5.2M12 17.1v.3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  var ICON_OPEN = '<svg class="year-card__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2c.7 5.4 4.6 9.3 10 10-5.4.7-9.3 4.6-10 10-.7-5.4-4.6-9.3-10-10 5.4-.7 9.3-4.6 10-10z" fill="currentColor"/></svg>';

  /* ─────────────── tiny helpers ─────────────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function txt(v, fallback) {
    return (typeof v === 'string' && v.trim()) ? v.trim() : (fallback || '');
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function joinAnd(list) {
    if (list.length <= 1) return list.join('');
    if (list.length === 2) return list[0] + ' and ' + list[1];
    return list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1];
  }
  function todayIso() {
    var n = new Date();
    return n.getFullYear() + '-' + pad2(n.getMonth() + 1) + '-' + pad2(n.getDate());
  }

  /* ─────────────── date validation ─────────────── */
  function validateDate(value) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || '').trim());
    if (!m) return { error: 'Please enter your birth date as YYYY-MM-DD.' };
    var y = +m[1], mo = +m[2], d = +m[3];
    var dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
      return { error: 'That calendar date does not exist — please check the day and month.' };
    }
    var iso = m[1] + '-' + m[2] + '-' + m[3];
    if (iso < MIN_DATE) return { error: 'The free mini reading covers birth dates from 1 January 1940 onward.' };
    if (iso > todayIso()) return { error: 'Please enter a birth date that has already happened.' };
    return { iso: iso, y: y, mo: mo, d: d };
  }

  /* ─────────────── the mini reading (HTML string) ─────────────── */
  function buildReading(chart, parts, name) {
    var C = window.MOONLIGHT_CONTENT || {};
    var stems = C.stems || {};
    var branches = C.branches || {};
    var dms = C.dayMasters || {};
    var y27 = C.year2027 || {};
    var els = C.elements || {};

    var year = chart.year, month = chart.month, day = chart.day;
    if (!year || !month || !day || !year.stem || !year.branch || !day.stem) return '';

    var dmStem = day.stem;
    var dmInfo = stems[dmStem] || {};
    var dmElHanja = chart.dayMasterEl || day.stemEl;
    var dmEl = ELEMENT_EN[dmElHanja] || txt(dmInfo.element, 'Water');
    var dmPortrait = dms[dmStem] || {};
    var dmYear = y27[dmStem] || {};
    var elInfo = els[dmEl] || {};

    var wd = WEEKDAYS[new Date(Date.UTC(parts.y, parts.mo - 1, parts.d)).getUTCDay()];
    var prettyDate = parts.d + ' ' + MONTHS[parts.mo - 1] + ' ' + parts.y;

    // ── pillars ──
    function pillarCard(p, label, extraClass) {
      var si = stems[p.stem] || {}, bi = branches[p.branch] || {};
      return '' +
        '<li class="pillar ' + (extraClass || '') + '">' +
          '<span class="pillar__label">' + esc(label) + '</span>' +
          '<span class="pillar__chars"><span class="pillar__stem">' + esc(p.stem) + '</span>' +
          '<span class="pillar__branch">' + esc(p.branch) + '</span></span>' +
          '<span class="pillar__pinyin">' + esc(txt(si.pinyin, '?') + ' ' + txt(bi.pinyin, '?')) + '</span>' +
          '<span class="pillar__el">' + esc(txt(si.element, '') + ' ' + txt(bi.animal, '')) + '</span>' +
        '</li>';
    }
    var pillarsHtml = '' +
      pillarCard(year, 'Year', '') +
      pillarCard(month, 'Month', '') +
      pillarCard(day, 'Day · You', 'pillar--day') +
      '<li class="pillar pillar--hour">' +
        '<span class="pillar__label">Hour</span>' +
        '<span class="pillar__chars"><span class="pillar__q">?</span><span class="pillar__q">?</span></span>' +
        '<span class="pillar__pinyin">Not entered</span>' +
        '<span class="pillar__el">in the full reading</span>' +
      '</li>';

    // ── day master ──
    var strengths = Array.isArray(dmPortrait.strengths) ? dmPortrait.strengths : [];
    var strengthsHtml = strengths.length
      ? '<ul class="strength-list">' + strengths.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>'
      : '<p class="dm-sub">' + esc(txt(dmPortrait.sub, 'A Day Master of quiet strength.')) + '</p>';
    var dmTitle = txt(dmInfo.pinyin, '') + ' · ' + txt(dmInfo.polarity, '') + ' ' + txt(dmInfo.element, dmEl);

    // ── birth-year zodiac ──
    var ySi = stems[year.stem] || {}, yBi = branches[year.branch] || {};
    var yearGzNow = window.SajuEngine.yearGanzhi(parts.y).join('');
    var beforeSolarNewYear = chart.year.ganzhi !== yearGzNow;
    var sajuYear = beforeSolarNewYear ? parts.y - 1 : parts.y;
    var yearAnimal = txt(yBi.animal, '');
    var zodiacName = txt(ySi.element, '') + ' ' + yearAnimal;
    var zodiacNote = esc(txt(ySi.pinyin, '') + ' ' + txt(yBi.pinyin, '') + ' · the year of the ' + zodiacName + ' (' + sajuYear + ').');
    if (beforeSolarNewYear) {
      zodiacNote += ' Born before 立春 in ' + parts.y + ', so in the Saju calendar you belong to ' + sajuYear + ', the ' + esc(yearAnimal) + '.';
    }

    // ── five elements (three visible pillars: 6 characters) ──
    var rawCounts = chart.elementCounts || {};
    var counts = {};
    ELEMENT_ORDER.forEach(function (el) { counts[el] = 0; });
    Object.keys(rawCounts).forEach(function (k) {
      var en = ELEMENT_EN[k];
      if (en) counts[en] = Number(rawCounts[k]) || 0;
    });
    var total = 0;
    ELEMENT_ORDER.forEach(function (el) { total += counts[el]; });
    if (!total) total = 1;
    var maxCount = 0;
    ELEMENT_ORDER.forEach(function (el) { if (counts[el] > maxCount) maxCount = counts[el]; });
    var strongest = ELEMENT_ORDER.filter(function (el) { return counts[el] === maxCount && maxCount > 0; });
    var missing = ELEMENT_ORDER.filter(function (el) { return counts[el] === 0; });

    var barsHtml = '<ul class="el-bars" aria-label="Five element counts across your three visible pillars">' + ELEMENT_ORDER.map(function (el) {
      var c = counts[el];
      var pct = Math.round(c / total * 1000) / 10;
      var cls = 'el-bar el-bar--' + el.toLowerCase() + (c === 0 ? ' is-missing' : '') + (strongest.indexOf(el) >= 0 ? ' is-strongest' : '');
      var hanja = (els[el] && els[el].hanja) || '';
      return '' +
        '<li class="' + cls + '">' +
          '<span class="el-bar__name">' + esc(el) + ' <span class="el-bar__hanja">' + esc(hanja) + '</span></span>' +
          '<span class="el-bar__track" aria-hidden="true"><span class="el-bar__fill" data-w="' + pct + '%"></span></span>' +
          '<span class="el-bar__num">' + c + '</span>' +
        '</li>';
    }).join('') + '</ul>';

    var elSummary = 'Strongest here: <b>' + esc(joinAnd(strongest)) + '</b>. ' +
      (missing.length
        ? 'Not yet visible: ' + esc(joinAnd(missing)) + '.'
        : 'All five elements are present.') +
      ' Your Hour pillar can shift the balance — the full reading adds it.';

    var elTip = txt(elInfo.essence)
      ? '<p class="el-tip"><b>Your Day Master element — ' + esc(dmEl) + ':</b> ' + esc(elInfo.essence) + '. ' +
        (txt(elInfo.invite) ? 'Invite it: ' + esc(elInfo.invite) : '') + '</p>'
      : '';

    // ── 2027 preview ──
    var headline = txt(dmYear.headline, 'A new chapter opens in 2027.');
    var gift = txt(dmYear.gift, 'An opening that rewards patience and craft.');
    var watch = txt(dmYear.watch, 'Doing too much at once.');
    var action = txt(dmYear.action, '');

    var greeting = name
      ? '<em>' + esc(name) + '</em>, here is your 2027 mini reading.'
      : 'Here is your 2027 mini reading.';

    return '' +
      '<header class="result-head">' +
        '<p class="eyebrow">Your free mini reading</p>' +
        '<h3 class="result-title">' + greeting + '</h3>' +
        '<p class="result-sub">' + esc(prettyDate) + ' · ' + esc(wd) + ' · cast from your solar birth date</p>' +
      '</header>' +

      '<ol class="pillars" aria-label="Your three visible pillars">' + pillarsHtml + '</ol>' +
      '<p class="pillars-note">Year, month and day pillars from your solar birth date. The Hour pillar — the fourth pillar — is added in the full 24-page reading.</p>' +

      '<div class="reading-grid">' +

        '<article class="reading-block reading-block--dm">' +
          '<p class="block-kicker">Day Master · You</p>' +
          '<div class="dm-head">' +
            '<span class="dm-hanja" aria-hidden="true">' + esc(dmStem) + '</span>' +
            '<div>' +
              '<p class="dm-title">' + esc(dmTitle) + '</p>' +
              '<p class="dm-archetype">' + esc(txt(dmPortrait.title, txt(dmInfo.archetype, 'Your Day Master'))) + '</p>' +
            '</div>' +
          '</div>' +
          '<p class="dm-sub">' + esc(txt(dmPortrait.sub, '')) + '</p>' +
          '<p class="dm-label">Classical strength</p>' +
          strengthsHtml +
          (txt(dmPortrait.shadow) ? '<p class="dm-shadow"><span>Shadow to watch</span>' + esc(dmPortrait.shadow) + '</p>' : '') +
        '</article>' +

        '<article class="reading-block reading-block--side">' +
          '<p class="block-kicker">Birth-year zodiac</p>' +
          '<p class="zodiac-line"><span class="zodiac-hanja" aria-hidden="true">' + esc(year.ganzhi) + '</span>' +
            '<span class="zodiac-name">' + esc(zodiacName) + '</span></p>' +
          '<p class="zodiac-note">' + zodiacNote + '</p>' +
          '<div class="side-divider" role="presentation"></div>' +
          '<p class="block-kicker">Five elements · three visible pillars</p>' +
          barsHtml +
          '<p class="el-summary">' + elSummary + '</p>' +
          elTip +
        '</article>' +

        '<article class="reading-block reading-block--year">' +
          '<p class="block-kicker">2027 preview · <span class="nowrap">丁未</span> Year of the Fire Goat</p>' +
          '<h4 class="year-headline">' + esc(headline) + '</h4>' +
          '<p class="year-sub">What the Fire Goat asks of your ' + esc(txt(dmInfo.pinyin, '') + ' · ' + dmEl) + ' Day Master</p>' +
          '<div class="year-cards">' +
            '<div class="year-card year-card--watch">' +
              '<p class="year-card__label">' + ICON_WATCH + ' Caution</p>' +
              '<p class="year-card__text">' + esc(watch) + '</p>' +
            '</div>' +
            '<div class="year-card year-card--open">' +
              '<p class="year-card__label">' + ICON_OPEN + ' Opportunity</p>' +
              '<p class="year-card__text">' + esc(gift) + '</p>' +
            '</div>' +
          '</div>' +
          (action ? '<p class="year-action"><span>One move for 2027</span>' + esc(action) + '</p>' : '') +
        '</article>' +

      '</div>' +

      '<div class="bridge">' +
        '<p class="bridge__q">Want your full 4 pillars, 12-month 2027 calendar, career, wealth &amp; love forecast?</p>' +
        '<a class="btn btn--gold btn--large" href="' + GUMROAD_URL + '" target="_blank" rel="noopener" data-gumroad>Unlock Full 24-Page PDF ($7) ' + ICON_ARROW + '</a>' +
        '<p class="bridge__note">Instant 10-page Fire Goat guide included · personalized PDF emailed within 24 hours</p>' +
      '</div>';
  }

  /* ─────────────── wiring ─────────────── */
  function init() {
    var form = document.getElementById('mini-form');
    var dateInput = document.getElementById('birth-date');
    var nameInput = document.getElementById('birth-name');
    var errorBox = document.getElementById('mini-error');
    var result = document.getElementById('mini-result');
    if (!form || !dateInput || !errorBox || !result) return;

    // the latest acceptable birth date is today
    try { dateInput.max = todayIso(); } catch (e) { /* noop */ }

    function showError(msg) {
      errorBox.textContent = msg;
      errorBox.hidden = false;
    }
    function clearError() {
      errorBox.hidden = true;
      errorBox.textContent = '';
    }

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      clearError();

      var parts = validateDate(dateInput.value);
      if (parts.error) {
        showError(parts.error);
        dateInput.focus();
        return;
      }
      if (!window.SajuEngine || !window.MOONLIGHT_CONTENT) {
        showError('The reading engine did not load. Please refresh the page and try again.');
        return;
      }

      var chart = null;
      try {
        chart = window.SajuEngine.computeChart({ date: parts.iso, time: null, gender: 'unspecified' });
      } catch (err) {
        chart = null;
      }
      if (!chart) {
        showError('Sorry — we could not cast that date. Please try another birth date.');
        return;
      }

      var name = String(nameInput.value || '').trim().slice(0, MAX_NAME);
      var html = buildReading(chart, parts, name);
      if (!html) {
        showError('Sorry — something went wrong casting that date. Please try again.');
        return;
      }

      result.innerHTML = html;
      result.hidden = false;
      result.classList.remove('is-in');
      // restart the reveal animation
      void result.offsetWidth;
      result.classList.add('is-in');

      // grow the five-element bars from zero
      var fills = result.querySelectorAll('.el-bar__fill');
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () {
          for (var i = 0; i < fills.length; i++) {
            fills[i].style.width = fills[i].getAttribute('data-w') || '0%';
          }
        });
      });

      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      try { result.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); } catch (e2) { result.scrollIntoView(); }
      try { result.focus({ preventScroll: true }); } catch (e3) { /* older browsers */ }
    });

    // clear the error as soon as the user edits the date
    dateInput.addEventListener('input', clearError);

    /* ── sample-report lightbox ── */
    var dlg = document.getElementById('lightbox');
    if (dlg && typeof dlg.showModal === 'function') {
      var dlgImg = dlg.querySelector('.lightbox__img');
      var dlgCap = dlg.querySelector('.lightbox__cap');
      var closeBtn = dlg.querySelector('.lightbox__close');
      var triggers = document.querySelectorAll('[data-lightbox]');
      for (var t = 0; t < triggers.length; t++) {
        (function (btn) {
          btn.addEventListener('click', function () {
            var src = btn.getAttribute('data-lightbox');
            var inner = btn.querySelector('img');
            if (dlgImg) {
              dlgImg.src = src;
              dlgImg.alt = inner ? (inner.getAttribute('alt') || '') : '';
            }
            if (dlgCap) dlgCap.textContent = btn.getAttribute('data-caption') || '';
            dlg.showModal();
          });
        })(triggers[t]);
      }
      if (closeBtn) closeBtn.addEventListener('click', function () { dlg.close(); });
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    }
  }

  // small hook for automated tests (not used by the page itself)
  window.MoonlightSaju = { buildReading: buildReading, validateDate: validateDate };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
