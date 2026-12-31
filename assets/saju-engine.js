/* eslint-disable no-var */
/**
 * manse.js — 달빛명리 만세력(사주) 계산 엔진 (브라우저용, 의존성 0)
 * ─────────────────────────────────────────────────────────────
 * · 음양력 변환: 내장 테이블(assets/tables.js — korean_lunar_calendar/KASI 기반)
 * · 절기·월주·연주·일주·시주·대운: 내장 절기 테이블 + 자체 JDN/五虎遁/五鼠遁 공식
 * · projects/saju-pdf/saju_engine.py 의 계산 규칙을 그대로 이식 (교차검증 완료)
 */
(function (global) {
  'use strict';

  var T = global.SAJU_TABLES;
  if (!T) throw new Error('SAJU_TABLES 가 로드되지 않았습니다.');

  // ─────────────── 기본 상수 ───────────────
  var STEMS = '甲乙丙丁戊己庚辛壬癸'.split('');
  var BRANCHES = '子丑寅卯辰巳午未申酉戌亥'.split('');
  var STEM_KR = { '甲': '갑', '乙': '을', '丙': '병', '丁': '정', '戊': '무', '己': '기', '庚': '경', '辛': '신', '壬': '임', '癸': '계' };
  var BRANCH_KR = { '子': '자', '丑': '축', '寅': '인', '卯': '묘', '辰': '진', '巳': '사', '午': '오', '未': '미', '申': '신', '酉': '유', '戌': '술', '亥': '해' };
  var STEM_EL = { '甲': '木', '乙': '木', '丙': '火', '丁': '火', '戊': '土', '己': '土', '庚': '金', '辛': '金', '壬': '水', '癸': '水' };
  var BRANCH_EL = { '子': '水', '丑': '土', '寅': '木', '卯': '木', '辰': '土', '巳': '火', '午': '火', '未': '土', '申': '金', '酉': '金', '戌': '土', '亥': '水' };
  var EL_ORDER = ['木', '火', '土', '金', '水'];
  var EL_KR = { '木': '목', '火': '화', '土': '토', '金': '금', '水': '수' };

  var HIDDEN_STEMS = {
    '子': ['癸'], '丑': ['己', '癸', '辛'], '寅': ['甲', '丙', '戊'], '卯': ['乙'],
    '辰': ['戊', '乙', '癸'], '巳': ['丙', '庚', '戊'], '午': ['丁', '己'], '未': ['己', '丁', '乙'],
    '申': ['庚', '壬', '戊'], '酉': ['辛'], '戌': ['戊', '辛', '丁'], '亥': ['壬', '甲']
  };
  var HIDDEN_WEIGHT = [1.0, 0.5, 0.3];

  var STAGE12_NAMES = ['長生', '沐浴', '冠帶', '臨官', '帝旺', '衰', '病', '死', '墓', '絶', '胎', '養'];
  var STAGE12_KR = { '長生': '장생', '沐浴': '목욕', '冠帶': '관대', '臨官': '임관', '帝旺': '제왕', '衰': '쇠', '病': '병', '死': '사', '墓': '묘', '絶': '절', '胎': '태', '養': '양' };
  var STAGE12_START = { '甲': ['亥', 1], '乙': ['午', -1], '丙': ['寅', 1], '丁': ['酉', -1], '戊': ['寅', 1], '己': ['酉', -1], '庚': ['巳', 1], '辛': ['子', -1], '壬': ['申', 1], '癸': ['卯', -1] };

  var TEN_GOD_KR = { '比肩': '비견', '劫財': '겁재', '食神': '식신', '傷官': '상관', '偏財': '편재', '正財': '정재', '七殺': '칠살', '正官': '정관', '偏印': '편인', '正印': '정인', '日主': '일간' };
  var TEN_GOD_GROUP = { '比肩': '비겁', '劫財': '비겁', '食神': '식상', '傷官': '식상', '偏財': '재성', '正財': '재성', '七殺': '관살', '正官': '관살', '偏印': '인성', '正印': '인성', '日主': '일간' };

  var EL_GEN = { '木': '火', '火': '土', '土': '金', '金': '水', '水': '木' };
  var EL_CTRL = { '木': '土', '火': '金', '土': '水', '金': '木', '水': '火' };

  var STEM_COMBINE = { '甲己': '甲己 合', '乙庚': '乙庚 合', '丙辛': '丙辛 合', '丁壬': '丁壬 合', '戊癸': '戊癸 合' };
  var STEM_CLASH = { '甲庚': '甲庚 沖', '乙辛': '乙辛 沖', '丙壬': '丙壬 沖', '丁癸': '丁癸 沖' };
  var BRANCH_COMBINE = { '子丑': '子丑 合', '寅亥': '寅亥 合', '卯戌': '卯戌 合', '辰酉': '辰酉 合', '巳申': '巳申 合', '午未': '午未 合' };
  var BRANCH_CLASH = { '子午': '子午 沖', '丑未': '丑未 沖', '寅申': '寅申 沖', '卯酉': '卯酉 沖', '辰戌': '辰戌 沖', '巳亥': '巳亥 沖' };
  var BRANCH_HARM = { '子未': '子未 害', '丑午': '丑午 害', '寅巳': '寅巳 害', '卯辰': '卯辰 害', '申亥': '申亥 害', '酉戌': '酉戌 害' };
  var BRANCH_BREAK = { '子酉': '子酉 破', '丑辰': '丑辰 破', '寅亥': '寅亥 破', '卯午': '卯午 破', '巳申': '巳申 破', '未戌': '未戌 破' };
  var SAMHAP = { '申子辰': '水', '亥卯未': '木', '寅午戌': '火', '巳酉丑': '金' };
  var BANHAP = {
    '申子': ['申子 半合 水', '水'], '子辰': ['子辰 半合 水', '水'], '申辰': ['申辰 半合 水', '水'],
    '亥卯': ['亥卯 半合 木', '木'], '卯未': ['卯未 半合 木', '木'], '亥未': ['亥未 半合 木', '木'],
    '寅午': ['寅午 半合 火', '火'], '午戌': ['午戌 半合 火', '火'], '寅戌': ['寅戌 半合 火', '火'],
    '巳酉': ['巳酉 半合 金', '金'], '酉丑': ['酉丑 半合 金', '金'], '巳丑': ['巳丑 半合 金', '金']
  };
  var TRIAD_XING = ['寅巳申', '丑戌未'];
  var DOHWA = { '寅午戌': '卯', '申子辰': '酉', '亥卯未': '子', '巳酉丑': '午' };
  var PILLAR_LABELS = [['year', '년주', '年柱'], ['month', '월주', '月柱'], ['day', '일주', '日柱'], ['hour', '시주', '時柱']];
  var MONTH_ZHI1 = ['', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥', '子', '丑']; // 1-indexed
  var NAYIN30 = ['海中金', '炉中火', '大林木', '路旁土', '剑锋金', '山头火', '涧下水', '城头土', '白蜡金', '杨柳木',
    '泉中水', '屋上土', '霹雳火', '松柏木', '长流水', '沙中金', '山下火', '平地木', '壁上土', '金箔金',
    '覆灯火', '天河水', '大驿土', '钗钏金', '桑柘木', '大溪水', '沙中土', '天上火', '石榴木', '大海水'];

  var SHICHEN = [
    { key: 'ja', name: '자시', hanja: '子時', range: '23:00~01:00', time: '00:30' },
    { key: 'chuk', name: '축시', hanja: '丑時', range: '01:00~03:00', time: '02:00' },
    { key: 'in', name: '인시', hanja: '寅時', range: '03:00~05:00', time: '04:00' },
    { key: 'myo', name: '묘시', hanja: '卯時', range: '05:00~07:00', time: '06:00' },
    { key: 'jin', name: '진시', hanja: '辰時', range: '07:00~09:00', time: '08:00' },
    { key: 'sa', name: '사시', hanja: '巳時', range: '09:00~11:00', time: '10:00' },
    { key: 'o', name: '오시', hanja: '午時', range: '11:00~13:00', time: '12:00' },
    { key: 'mi', name: '미시', hanja: '未時', range: '13:00~15:00', time: '14:00' },
    { key: 'sin', name: '신시', hanja: '申時', range: '15:00~17:00', time: '16:00' },
    { key: 'yu', name: '유시', hanja: '酉時', range: '17:00~19:00', time: '18:00' },
    { key: 'sul', name: '술시', hanja: '戌時', range: '19:00~21:00', time: '20:00' },
    { key: 'hae', name: '해시', hanja: '亥時', range: '21:00~23:00', time: '22:00' }
  ];

  // ─────────────── 날짜 유틸 (KST 기준 '벽시계'를 UTC 밀리초로 다룬다) ───────────────
  function dtMs(y, m, d, hh, mm) { return Date.UTC(y, m - 1, d, hh || 0, mm || 0); }
  function msToParts(ms) {
    var x = new Date(ms);
    return { y: x.getUTCFullYear(), m: x.getUTCMonth() + 1, d: x.getUTCDate(), hh: x.getUTCHours(), mm: x.getUTCMinutes() };
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function parseJieqiStr(y, s) {
    // "0105 18:35" → ms (KST)
    var mm = parseInt(s.slice(0, 2), 10), dd = parseInt(s.slice(2, 4), 10);
    var hh = parseInt(s.slice(5, 7), 10), mi = parseInt(s.slice(8, 10), 10);
    return dtMs(y, mm, dd, hh, mi);
  }

  // ─────────────── 절기 테이블 ───────────────
  var JIE_ALL = null;
  function jieAll() {
    if (JIE_ALL) return JIE_ALL;
    var list = [];
    for (var y = T.JIEQI_START; y < T.JIEQI_START + Object.keys(T.JIEQI).length; y++) {
      var row = T.JIEQI[y];
      if (!row) break;
      for (var i = 0; i < 12; i++) list.push({ ts: parseJieqiStr(y, row[i]), jieIdx: i, year: y });
    }
    JIE_ALL = list;
    return list;
  }
  function findPrevNextJie(ts) {
    var all = jieAll();
    var lo = 0, hi = all.length - 1, prev = null, next = null;
    // prev: latest with ts <= birth
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      if (all[mid].ts <= ts) { prev = all[mid]; lo = mid + 1; } else { hi = mid - 1; }
    }
    next = all[all.indexOf(prev) + 1] || null;
    return { prev: prev, next: next };
  }
  function jieText(j) {
    var p = msToParts(j.ts);
    return T.JIE_KR[j.jieIdx] + ' ' + p.y + '.' + pad2(p.m) + '.' + pad2(p.d) + ' ' + pad2(p.hh) + ':' + pad2(p.mm);
  }

  // ─────────────── 음양력 변환 ───────────────
  var LUNAR = T.LUNAR;
  var EPOCH_MS = dtMs(1940, 1, 1, 0, 0);
  function dayNum(y, m, d) { return Math.round((dtMs(y, m, d, 0, 0) - EPOCH_MS) / 86400000); }
  function dayNumToDate(n) { var p = msToParts(EPOCH_MS + n * 86400000); return { y: p.y, m: p.m, d: p.d }; }
  function lunarYearIndex(ly) {
    var i = ly - LUNAR.y0;
    if (i < 0 || i >= LUNAR.newYear.length - 1) return -1;
    return i;
  }
  function lunarMonthSeq(i) {
    // 순서: 1..12월, 윤달은 해당 월 뒤에 삽입
    var leap = LUNAR.leap[i], seq = [];
    for (var m = 1; m <= 12; m++) {
      seq.push({ month: m, leap: false });
      if (leap === m) seq.push({ month: m, leap: true });
    }
    return seq;
  }
  function lunarToSolar(ly, lm, ld, leap) {
    var i = lunarYearIndex(ly);
    if (i < 0) return null;
    var seq = lunarMonthSeq(i), mask = LUNAR.mask[i];
    var target = -1;
    for (var k = 0; k < seq.length; k++) if (seq[k].month === lm && seq[k].leap === !!leap) { target = k; break; }
    if (target < 0) return null; // 그 해에 없는 윤달
    var offset = 0;
    for (var j = 0; j < target; j++) offset += (mask & (1 << j)) ? 30 : 29;
    var daysInMonth = (mask & (1 << target)) ? 30 : 29;
    if (ld < 1 || ld > daysInMonth) return null;
    var n = LUNAR.newYear[i] + offset + (ld - 1);
    return dayNumToDate(n);
  }
  function solarToLunar(y, m, d) {
    var n = dayNum(y, m, d), i = -1;
    for (var k = 0; k < LUNAR.newYear.length - 1; k++) {
      if (LUNAR.newYear[k] <= n && n < LUNAR.newYear[k + 1]) { i = k; break; }
    }
    if (i < 0) return null;
    var rel = n - LUNAR.newYear[i], seq = lunarMonthSeq(i), mask = LUNAR.mask[i];
    for (var j = 0; j < seq.length; j++) {
      var len = (mask & (1 << j)) ? 30 : 29;
      if (rel < len) return { y: LUNAR.y0 + i, m: seq[j].month, d: rel + 1, leap: seq[j].leap };
      rel -= len;
    }
    return null;
  }

  // ─────────────── 사주 공식 ───────────────
  function tenGod(dayStem, other) {
    var dEl = STEM_EL[dayStem], oEl = STEM_EL[other];
    var dYang = STEMS.indexOf(dayStem) % 2 === 0, oYang = STEMS.indexOf(other) % 2 === 0;
    var same = dYang === oYang;
    if (dEl === oEl) return same ? '比肩' : '劫財';
    if (EL_GEN[dEl] === oEl) return same ? '食神' : '傷官';
    if (EL_CTRL[dEl] === oEl) return same ? '偏財' : '正財';
    if (EL_CTRL[oEl] === dEl) return same ? '七殺' : '正官';
    return same ? '偏印' : '正印';
  }
  function stage12(dayStem, branch) {
    var st = STAGE12_START[dayStem];
    var si = BRANCHES.indexOf(st[0]), bi = BRANCHES.indexOf(branch);
    var step = ((bi - si) * st[1] % 12 + 12) % 12;
    return STAGE12_NAMES[step];
  }
  function jdn(y, m, d) {
    var a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }
  function dayPillar(y, m, d) {
    var idx = ((jdn(y, m, d) + 49) % 60 + 60) % 60;
    return [STEMS[idx % 10], BRANCHES[idx % 12]];
  }
  function yearGanzhi(y) {
    var idx = ((y - 4) % 60 + 60) % 60;
    return [STEMS[idx % 10], BRANCHES[idx % 12]];
  }
  function idx60(stem, branch) {
    for (var i = 0; i < 60; i++) if (STEMS[i % 10] === stem && BRANCHES[i % 12] === branch) return i;
    return -1;
  }

  function pairKey(a, b) { return a < b ? a + b : b + a; }

  function pairRel(target, others, kind) {
    var out = [];
    others.forEach(function (o) {
      var label = o[0], ch = o[1];
      if (ch === target) return;
      var k = pairKey(target, ch);
      if (kind === 'stem') {
        if (STEM_COMBINE[k]) out.push({ type: '합', name: STEM_COMBINE[k], with: label, pair: [target, ch] });
        if (STEM_CLASH[k]) out.push({ type: '충', name: STEM_CLASH[k], with: label, pair: [target, ch] });
      } else {
        if (BRANCH_COMBINE[k]) out.push({ type: '합', name: BRANCH_COMBINE[k], with: label, pair: [target, ch] });
        if (BRANCH_CLASH[k]) out.push({ type: '충', name: BRANCH_CLASH[k], with: label, pair: [target, ch] });
        if (BRANCH_HARM[k]) out.push({ type: '해', name: BRANCH_HARM[k], with: label, pair: [target, ch] });
        if (BRANCH_BREAK[k] && !BRANCH_COMBINE[k]) out.push({ type: '파', name: BRANCH_BREAK[k], with: label, pair: [target, ch] });
        if (BANHAP[k]) out.push({ type: '반합', name: BANHAP[k][0], with: label, pair: [target, ch], el: BANHAP[k][1] });
      }
    });
    return out;
  }

  function branchRelations(target, natalBranches) {
    var rels = pairRel(target, natalBranches, 'branch');
    var set = {};
    natalBranches.forEach(function (nb) { set[nb[1]] = true; });
    set[target] = true;
    Object.keys(SAMHAP).forEach(function (tri) {
      var chars = tri.split('');
      if (chars.every(function (c) { return set[c]; }) && chars.indexOf(target) >= 0) {
        var el = SAMHAP[tri];
        rels.forEach(function (r) {
          if (r.type === '반합' && r.el === el && r.pair.every(function (c) { return chars.indexOf(c) >= 0; })) {
            r.type = '삼합'; r.name = tri + ' ' + el + '局';
          }
        });
      }
    });
    TRIAD_XING.forEach(function (tri) {
      var chars = tri.split('');
      if (chars.every(function (c) { return set[c]; }) && chars.indexOf(target) >= 0) {
        var involved = natalBranches.filter(function (nb) { return chars.indexOf(nb[1]) >= 0; }).map(function (nb) { return nb[0]; });
        involved.push('대상');
        rels.push({ type: '형', name: tri === '丑戌未' ? '丑戌未 三刑' : '寅巳申 三刑', with: involved.join('·'), pair: chars });
      }
    });
    return rels;
  }

  // ─────────────── 원국 계산 ───────────────
  /**
   * @param {{date:string, time:string|null, gender:string, name?:string}} input
   *   date: 양력 YYYY-MM-DD, time: 'HH:MM' 또는 null(시간 모름)
   */
  function computeChart(input) {
    var name = (input.name || '').trim() || '고객님';
    var gender = input.gender === 'female' ? 'female' : 'male';
    var dp = input.date.split('-').map(Number);
    var y = dp[0], m = dp[1], d = dp[2];
    var timeKnown = !!input.time;
    var hh = 12, mi = 0;
    if (timeKnown) { var tp = input.time.split(':').map(Number); hh = tp[0]; mi = tp[1]; }
    var birthMs = dtMs(y, m, d, hh, mi);

    var lunar = solarToLunar(y, m, d);
    if (!lunar) throw new Error('지원 범위(1940~2026년 출생)를 벗어난 날짜입니다.');

    // 절기: 직전 절(節)으로 월주·연주 결정
    var pn = findPrevNextJie(birthMs);
    var prevJie = pn.prev, nextJie = pn.next;
    if (!prevJie || !nextJie) throw new Error('절기 데이터 범위를 벗어난 날짜입니다.');

    // 연주: 그 해 입춘 이전 출생이면 전년도
    var lichunMs = parseJieqiStr(y, T.JIEQI[y][1]);
    var yearForPillar = birthMs < lichunMs ? y - 1 : y;
    var yg = yearGanzhi(yearForPillar);
    var yStemIdx = STEMS.indexOf(yg[0]);

    // 월주: 절 인덱스 → 월지 (소한→丑, 입춘→寅, ... 대설→子)
    var monthBranchIdx = (prevJie.jieIdx + 1) % 12;
    var monthOffset = (monthBranchIdx - 2 + 12) % 12; // 寅=0 ... 丑=11
    var yinStemIdx = ((yStemIdx % 5) * 2 + 2) % 10;     // 五虎遁
    var mStemIdx = (yinStemIdx + monthOffset) % 10;

    // 일주·시주
    var dg = dayPillar(y, m, d);
    var dayStemIdx = STEMS.indexOf(dg[0]);
    var hbIdx = Math.floor((hh + 1) / 2) % 12;
    var hourBranch = BRANCHES[hbIdx];
    var effDayStemIdx = (hh === 23) ? (dayStemIdx + 1) % 10 : dayStemIdx; // 晚子時: 시간(時干)은 다음날 일간으로
    var hStemIdx = ((effDayStemIdx % 5) * 2 + hbIdx) % 10;

    var raw = [
      ['year', yg[0], yg[1]],
      ['month', STEMS[mStemIdx], BRANCHES[monthBranchIdx]],
      ['day', dg[0], dg[1]],
      ['hour', STEMS[hStemIdx], hourBranch]
    ];

    var dayStem = dg[0];
    var pillars = [];
    raw.forEach(function (r, i) {
      var key = PILLAR_LABELS[i][0];
      if (key === 'hour' && !timeKnown) { pillars.push(null); return; }
      var st = r[1], br = r[2];
      var hid = HIDDEN_STEMS[br];
      pillars.push({
        key: key, label: PILLAR_LABELS[i][1], labelHanja: PILLAR_LABELS[i][2],
        stem: st, branch: br, stemKr: STEM_KR[st], branchKr: BRANCH_KR[br],
        ganzhi: st + br, ganzhiKr: STEM_KR[st] + BRANCH_KR[br],
        stemTenGod: key === 'day' ? '日主' : tenGod(dayStem, st),
        hidden: hid,
        hiddenTenGods: hid.map(function (h) { return tenGod(dayStem, h); }),
        branchMainTenGod: tenGod(dayStem, hid[0]),
        stage12: stage12(dayStem, br),
        nayin: NAYIN30[Math.floor(idx60(st, br) / 2)],
        stemEl: STEM_EL[st], branchEl: BRANCH_EL[br]
      });
    });

    // 오행 개수·가중치
    var counts = {}, weighted = {};
    EL_ORDER.forEach(function (e) { counts[e] = 0; weighted[e] = 0; });
    pillars.forEach(function (p) {
      if (!p) return;
      counts[p.stemEl] += 1; counts[p.branchEl] += 1;
      weighted[p.stemEl] += 1.0; weighted[p.branchEl] += 1.0;
      p.hidden.forEach(function (h, i) { weighted[STEM_EL[h]] += HIDDEN_WEIGHT[i] !== undefined ? HIDDEN_WEIGHT[i] : 0.3; });
    });
    var totalC = 0, totalW = 0;
    EL_ORDER.forEach(function (e) { totalC += counts[e]; totalW += weighted[e]; });
    var pctVisible = {}, pctWeighted = {};
    EL_ORDER.forEach(function (e) { pctVisible[e] = totalC ? counts[e] / totalC * 100 : 0; pctWeighted[e] = totalW ? weighted[e] / totalW * 100 : 0; });

    // 대운
    var isYangYear = yStemIdx % 2 === 0;
    var forward = (isYangYear && gender === 'male') || (!isYangYear && gender === 'female');
    var days = forward ? (nextJie.ts - birthMs) / 86400000 : (birthMs - prevJie.ts) / 86400000;
    var totalYears = days / 3;
    var dYears = Math.floor(totalYears);
    var remDays = days - dYears * 3;
    var monthsFloat = remDays * 4;
    var dMonths = Math.floor(monthsFloat);
    var dDays = Math.round((monthsFloat - dMonths) * 30);
    if (dDays >= 30) { dDays -= 30; dMonths += 1; }
    if (dMonths >= 12) { dMonths -= 12; dYears += 1; }
    var daesuRounded = Math.round(totalYears);
    var startMs = dtMs(y + dYears, m + dMonths, d + dDays, hh, mi);
    var sp = msToParts(startMs);
    var startText = dYears + '년 ' + dMonths + '개월' + (dDays ? ' ' + dDays + '일' : '');

    var monthIdx60 = idx60(STEMS[mStemIdx], BRANCHES[monthBranchIdx]);
    var dir = forward ? 1 : -1;
    var daeuns = [];
    var NOW_YEAR = 2026;
    for (var i = 1; i <= 8; i++) {
      var gi = ((monthIdx60 + dir * i) % 60 + 60) % 60;
      var stc = STEMS[gi % 10], brc = BRANCHES[gi % 12];
      var sY = sp.y + (i - 1) * 10, eY = sY + 9;
      daeuns.push({
        index: i, stem: stc, branch: brc, ganzhi: stc + brc, ganzhiKr: STEM_KR[stc] + BRANCH_KR[brc],
        startYear: sY, endYear: eY, startAge: sY - y + 1, endAge: eY - y + 1,
        stemTenGod: tenGod(dayStem, stc), branchTenGod: tenGod(dayStem, HIDDEN_STEMS[brc][0]),
        stage12: stage12(dayStem, brc),
        isCurrent: sY <= NOW_YEAR && NOW_YEAR <= eY
      });
    }
    var currentDaeun = daeuns.filter(function (x) { return x.isCurrent; })[0] || null;

    // 공망·태원·명궁
    var d60 = idx60(dg[0], dg[1]);
    var xunStart = d60 - (d60 % 10);
    var xunKong = BRANCHES[(xunStart + 10) % 12] + BRANCHES[(xunStart + 11) % 12];
    var taeyuan = STEMS[(mStemIdx + 1) % 10] + BRANCHES[(monthBranchIdx + 3) % 12];
    var minggong = null;
    if (timeKnown) {
      var monthZhi1 = monthBranchIdx === 1 ? 12 : (monthBranchIdx === 0 ? 11 : monthBranchIdx - 1); // 寅=1..丑=12
      var timeZhi1 = hbIdx === 1 ? 12 : (hbIdx === 0 ? 11 : hbIdx - 1); // 子=11, 丑=12
      var off = monthZhi1 + timeZhi1;
      off = off >= 14 ? 26 - off : 14 - off;
      var gIdx = (yStemIdx + 1) * 2 + off;
      while (gIdx > 10) gIdx -= 10;
      minggong = STEMS[gIdx - 1] + MONTH_ZHI1[off];
    }

    // 신강/신약
    var strengthScore = 0;
    var dmEl = STEM_EL[dayStem];
    var monthPillar = pillars[1];
    if (EL_GEN[monthPillar.branchEl] === dmEl || monthPillar.branchEl === dmEl) strengthScore += 3;
    else if (EL_CTRL[monthPillar.branchEl] === dmEl) strengthScore -= 2;
    if (STEM_EL[monthPillar.hidden[0]] === dmEl) strengthScore += 2;
    pillars.forEach(function (p) {
      if (!p || p.key === 'day') return;
      if (p.stemTenGod === '比肩' || p.stemTenGod === '劫財') strengthScore += 1;
      if (p.stemTenGod === '偏印' || p.stemTenGod === '正印') strengthScore += 0.5;
    });
    pillars.forEach(function (p) {
      if (!p) return;
      var el = STEM_EL[p.hidden[0]];
      if (el === dmEl) strengthScore += 1.5;
      else if (EL_GEN[el] === dmEl) strengthScore += 0.5;
      else if (EL_CTRL[el] === dmEl) strengthScore -= 1;
    });
    var strengthLabel, strengthReason;
    if (strengthScore >= 4) { strengthLabel = '신강'; strengthReason = '득령·비겁의 뿌리가 두터워 일간의 기운이 왕성합니다 (지수 ' + (strengthScore >= 0 ? '+' : '') + strengthScore.toFixed(1) + ').'; }
    else if (strengthScore >= 1) { strengthLabel = '중화 신강'; strengthReason = '일간이 월령의 도움을 받아 힘이 있습니다 (지수 +' + strengthScore.toFixed(1) + ').'; }
    else if (strengthScore > -2) { strengthLabel = '중화'; strengthReason = '일간의 힘이 균형을 이룹니다 (지수 ' + strengthScore.toFixed(1) + ').'; }
    else { strengthLabel = '신약'; strengthReason = '일간을 돕는 기운이 적어 밖의 기운에 의지하는 편입니다 (지수 ' + strengthScore.toFixed(1) + ').'; }

    // 십성 개수 (천간 + 지지 본기, 일간 제외)
    var tgs = { '비겁': 0, '식상': 0, '재성': 0, '관살': 0, '인성': 0 };
    pillars.forEach(function (p) {
      if (!p) return;
      if (p.key !== 'day') tgs[TEN_GOD_GROUP[p.stemTenGod]] += 1;
      tgs[TEN_GOD_GROUP[p.branchMainTenGod]] += 1;
    });

    // 음력 텍스트
    var lunarText = '음력 ' + lunar.y + '년 ' + lunar.m + '월 ' + lunar.d + '일 ' + (lunar.leap ? '윤달' : '평달');

    var chart = {
      name: name, gender: gender,
      solar: { y: y, m: m, d: d, hh: hh, mm: mi },
      solarText: y + '년 ' + m + '월 ' + d + '일',
      weekday: '일월화수목금토'.charAt(new Date(Date.UTC(y, m - 1, d)).getUTCDay()),
      timeKnown: timeKnown,
      timeText: timeKnown ? (pad2(hh) + ':' + pad2(mi)) : '시간 모름',
      lunar: lunar, lunarText: lunarText,
      pillars: pillars,
      year: pillars[0], month: pillars[1], day: pillars[2], hour: pillars[3],
      dayMaster: dayStem, dayMasterEl: dmEl, dayMasterKr: STEM_KR[dayStem] + ' ' + EL_KR[dmEl],
      elementCounts: counts, elementWeighted: weighted, pctVisible: pctVisible, pctWeighted: pctWeighted,
      strengthLabel: strengthLabel, strengthReason: strengthReason, strengthScore: strengthScore,
      tenGodCounts: tgs,
      daeunDirection: forward ? '순행' : '역행',
      daeunStartYears: daesuRounded, daeunStartText: startText,
      daeunStartDate: { y: sp.y, m: sp.m, d: sp.d },
      daeuns: daeuns, currentDaeun: currentDaeun,
      jieqi: {
        prev: { name: T.JIE_KR[prevJie.jieIdx], text: jieText(prevJie), ts: prevJie.ts },
        next: { name: T.JIE_KR[nextJie.jieIdx], text: jieText(nextJie), ts: nextJie.ts }
      },
      xunKong: xunKong, taeyuan: taeyuan, minggong: minggong,
      birthHourBranch: timeKnown ? hourBranch : null
    };
    return chart;
  }

  // ─────────────── 관계 분석 ───────────────
  function natalBranches(chart) {
    return chart.pillars.filter(Boolean).map(function (p) { return [p.label, p.branch]; });
  }
  function natalStems(chart) {
    return chart.pillars.filter(Boolean).map(function (p) { return [p.label, p.stem]; });
  }
  function natalRelations(chart) {
    var brs = natalBranches(chart), sts = natalStems(chart);
    var branchRels = [], stemRels = [];
    for (var i = 0; i < brs.length; i++) for (var j = i + 1; j < brs.length; j++) {
      var a = brs[i][1], b = brs[j][1], k = pairKey(a, b), w = brs[i][0] + '·' + brs[j][0];
      if (BRANCH_COMBINE[k]) branchRels.push({ type: '합', name: BRANCH_COMBINE[k], with: w, pair: [a, b] });
      if (BRANCH_CLASH[k]) branchRels.push({ type: '충', name: BRANCH_CLASH[k], with: w, pair: [a, b] });
      if (BRANCH_HARM[k]) branchRels.push({ type: '해', name: BRANCH_HARM[k], with: w, pair: [a, b] });
      if (BRANCH_BREAK[k] && !BRANCH_COMBINE[k] && !BRANCH_HARM[k]) branchRels.push({ type: '파', name: BRANCH_BREAK[k], with: w, pair: [a, b] });
      if (BANHAP[k]) branchRels.push({ type: '반합', name: BANHAP[k][0], with: w, pair: [a, b], el: BANHAP[k][1] });
    }
    var chars = brs.map(function (x) { return x[1]; });
    Object.keys(SAMHAP).forEach(function (tri) {
      var tc = tri.split('');
      if (tc.every(function (c) { return chars.indexOf(c) >= 0; })) {
        var nm = tri + ' ' + SAMHAP[tri] + '局';
        if (!branchRels.some(function (r) { return r.name === nm; })) branchRels.push({ type: '삼합', name: nm, with: '원국 삼합', pair: tc, el: SAMHAP[tri] });
      }
    });
    TRIAD_XING.forEach(function (tri) {
      var tc = tri.split('');
      if (tc.every(function (c) { return chars.indexOf(c) >= 0; })) {
        branchRels.push({ type: '형', name: tri === '丑戌未' ? '丑戌未 三刑' : '寅巳申 三刑', with: '원국', pair: tc });
      }
    });
    for (var i2 = 0; i2 < sts.length; i2++) for (var j2 = i2 + 1; j2 < sts.length; j2++) {
      var sa = sts[i2][1], sb = sts[j2][1], sk = pairKey(sa, sb), sw = sts[i2][0] + '·' + sts[j2][0];
      if (STEM_COMBINE[sk]) stemRels.push({ type: '합', name: STEM_COMBINE[sk], with: sw, pair: [sa, sb] });
      if (STEM_CLASH[sk]) stemRels.push({ type: '충', name: STEM_CLASH[sk], with: sw, pair: [sa, sb] });
    }
    var dohwa = [];
    [['년지', chart.year.branch], ['일지', chart.day.branch]].forEach(function (pair) {
      Object.keys(DOHWA).forEach(function (tri) {
        if (tri.indexOf(pair[1]) >= 0) {
          var dw = DOHWA[tri];
          dohwa.push({ base: pair[0], branch: dw, stars: chart.pillars.filter(function (p) { return p && p.branch === dw; }).map(function (p) { return p.label; }) });
        }
      });
    });
    return { branch: branchRels, stem: stemRels, dohwa: dohwa };
  }

  function seunAnalysis(chart, year) {
    var yg = yearGanzhi(year), st = yg[0], br = yg[1];
    var brs = natalBranches(chart), sts = natalStems(chart);
    var bRels = branchRelations(br, brs);
    var sRels = pairRel(st, sts, 'stem');
    var extra = [];
    chart.pillars.forEach(function (p) {
      if (!p) return;
      p.hidden.forEach(function (h) {
        var k = pairKey(st, h);
        if (STEM_COMBINE[k]) extra.push({ type: '합', name: st + h + ' 合(지장간 ' + p.label + ' ' + h + ')', with: p.label, pair: [st, h] });
        if (STEM_CLASH[k]) extra.push({ type: '충', name: st + h + ' 沖(지장간 ' + p.label + ' ' + h + ')', with: p.label, pair: [st, h] });
      });
    });
    var dohwaHit = natalRelations(chart).dohwa.filter(function (dw) { return dw.branch === br; }).map(function (dw) { return dw.base; });
    return {
      year: year, stem: st, branch: br, ganzhi: st + br, ganzhiKr: STEM_KR[st] + BRANCH_KR[br],
      stemTenGod: tenGod(chart.dayMaster, st), branchTenGod: tenGod(chart.dayMaster, HIDDEN_STEMS[br][0]),
      branchHiddenTenGods: HIDDEN_STEMS[br].map(function (h) { return tenGod(chart.dayMaster, h); }),
      stage12: stage12(chart.dayMaster, br),
      branchRels: bRels, stemRels: sRels, hiddenStemRels: extra, dohwaHit: dohwaHit,
      stemEl: STEM_EL[st], branchEl: BRANCH_EL[br]
    };
  }

  function daeunRelations(chart, de) {
    if (!de) return { branchRels: [], stemRels: [], dohwaHit: [] };
    var brs = natalBranches(chart), sts = natalStems(chart), hiddenRels = [];
    chart.pillars.forEach(function (p) {
      if (!p) return;
      p.hidden.forEach(function (h) {
        var k = pairKey(de.stem, h);
        if (STEM_COMBINE[k]) hiddenRels.push({ type: '합', name: de.stem + h + ' 合(지장간 ' + p.label + ' ' + h + ')', with: p.label, pair: [de.stem, h] });
        if (STEM_CLASH[k]) hiddenRels.push({ type: '충', name: de.stem + h + ' 沖(지장간 ' + p.label + ' ' + h + ')', with: p.label, pair: [de.stem, h] });
      });
    });
    return {
      branchRels: branchRelations(de.branch, brs),
      stemRels: pairRel(de.stem, sts, 'stem').concat(hiddenRels),
      dohwaHit: natalRelations(chart).dohwa.filter(function (dw) { return dw.branch === de.branch; }).map(function (dw) { return dw.base; })
    };
  }

  function monthGanzhiList(year) {
    var yStem = STEMS[((year - 4) % 10 + 10) % 10];
    var yinStem = ((STEMS.indexOf(yStem) % 5) * 2 + 2) % 10;
    var out = [];
    for (var i = 0; i < 12; i++) out.push(STEMS[(yinStem + i) % 10] + BRANCHES[(2 + i) % 12]);
    return out;
  }

  global.SajuEngine = {
    STEMS: STEMS, BRANCHES: BRANCHES, STEM_KR: STEM_KR, BRANCH_KR: BRANCH_KR,
    STEM_EL: STEM_EL, BRANCH_EL: BRANCH_EL, EL_ORDER: EL_ORDER, EL_KR: EL_KR,
    HIDDEN_STEMS: HIDDEN_STEMS, STAGE12_KR: STAGE12_KR, TEN_GOD_KR: TEN_GOD_KR, TEN_GOD_GROUP: TEN_GOD_GROUP,
    EL_GEN: EL_GEN, EL_CTRL: EL_CTRL, SHICHEN: SHICHEN,
    computeChart: computeChart, lunarToSolar: lunarToSolar, solarToLunar: solarToLunar,
    tenGod: tenGod, stage12: stage12, yearGanzhi: yearGanzhi, monthGanzhiList: monthGanzhiList,
    natalRelations: natalRelations, seunAnalysis: seunAnalysis, daeunRelations: daeunRelations,
    findPrevNextJie: findPrevNextJie, jieText: jieText, dtMs: dtMs
  };
})(typeof window !== 'undefined' ? window : globalThis);
