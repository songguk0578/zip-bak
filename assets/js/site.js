(function () {
  'use strict';
  var API_URL = 'https://script.google.com/macros/s/AKfycbyrSL3cN8PMVebN8paafzKXWWZg42FQQxeIIgEBWs3bP4fMPu5j7VAAv1YvH83-7imu/exec';
  var RE_PHONE = /^01[016789]-?\d{3,4}-?\d{4}$/;
  var RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  var FALLBACK = {
    ok: true,
    settings: {
      accepting: true, zep: 'https://zep.us/play/8L1vOd', zepGuide: 'https://songguk.tistory.com/2130',
      band: 'https://band.us/n/afa3bcr6jbn60', bandIntro: '모임 소식과 온라인으로 함께 만나는 집 밖의 숲 밴드로 오세요',
      phone: '051-747-0578', replyNote: '담당자가 영업일 기준 3일 안에 읽고 연락드려요. 밤이나 주말에 남긴 내용은 다음 근무일에 읽어요.',
      days: 3, targetName: '청년', minAge: 19, maxAge: 39, region: '부산',
      outside1: '해운대구청 복지정책과 희망복지팀 051-749-5757', outside2: '보건복지상담센터 129',
      consentVersion: 'v1'
    },
    events: [{
      id: 'E2026-11-07', series: '온라인에서 만나요', title: '법률로 배우는 직장 매너와 에티켓',
      date: '2026-11-07', start: '17:00', end: '18:00', place: 'ZEP', placeDetail: 'ZEP 「만나 봐요, 집 밖의 숲」 공간',
      host: 'PK법무법인 대표 변준석 변호사', intro: '일하는 곳에서 알아 두면 좋은 매너와 에티켓을 법률 이야기로 쉽게 들어요.',
      bring: '휴대폰이나 컴퓨터', companion: '해당 없음', open: true, capacity: 18, joined: 0, waitCap: 5, waiting: 0, planner: ''
    }],
    records: [{ date: '2026-09-10', title: '「만나 봐요, 집 밖의 숲」 META 모델을 소개합니다', summary: '3년의 경험을 정리한 메타버스 기반 지원 모델', url: 'https://songguk.tistory.com/2143' }],
    partners: [
      { name: '해운대구청', kind: '공동 운영', intro: '', url: '' },
      { name: '해운대구정신건강복지센터', kind: '협력 네트워크', intro: '', url: '' },
      { name: '해운대구드림스타트', kind: '협력 네트워크', intro: '', url: '' },
      { name: '해운대구청소년상담복지센터', kind: '협력 네트워크', intro: '', url: '' }
    ]
  };

  var DATA = FALLBACK;

  function smooth() { return !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ? 'smooth' : 'auto'; }
  function qs(sel, el) { return (el || document).querySelector(sel); }
  function qsa(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
  function escapeHtml(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fromParam() { try { return new URLSearchParams(location.search).get('from') || ''; } catch (e) { return ''; } }
  function targetLine(s) { return '만 ' + s.minAge + '~' + s.maxAge + '세 ' + s.region + ' ' + s.targetName; }
  function val(form, name) { var el = form.elements[name]; return el ? String(el.value || '').trim() : ''; }
  function checked(form, name) { var el = form.elements[name]; return el ? !!el.checked : false; }

  function setErr(form, name, msg) { var e = form.querySelector('[data-err="' + name + '"]'); if (e) e.textContent = msg || ''; }
  function clearErrs(form) {
    qsa('[data-err]', form).forEach(function (e) { e.textContent = ''; });
    var n = form.querySelector('.netnote'); if (n) n.remove();
    var m = form.querySelector('.msgnote'); if (m) m.remove();
  }
  function wireFieldErrors(form) {
    qsa('[data-err]', form).forEach(function (span) {
      var name = span.getAttribute('data-err');
      var el = form.elements[name];
      if (!el) return;
      var id = el.id ? (el.id + 'Err') : (form.id + '-' + name + '-err');
      span.id = id;
      el.setAttribute('aria-describedby', id);
    });
  }
  function focusFirstInvalid(form) {
    var bad = qsa('[data-err]', form).filter(function (s) { return s.textContent; })[0];
    var el = bad && form.elements[bad.getAttribute('data-err')];
    if (el && el.focus) el.focus();
  }
  qsa('form.form').forEach(wireFieldErrors);
  function wireContactBlur(form, methodKindFn) {
    var el = form.elements['contact'];
    if (!el) return;
    el.addEventListener('blur', function () {
      var value = val(form, 'contact');
      if (!value) { setErr(form, 'contact', ''); return; }
      var kind = methodKindFn(form);
      if (!kind) { setErr(form, 'contact', ''); return; }
      if (checkContactField(form, kind, value)) setErr(form, 'contact', '');
    });
  }
  function wireContactKeyboard(form) {
    var methodEl = form.elements['method'];
    var contactEl = form.elements['contact'];
    if (!methodEl || !contactEl) return;
    function sync() {
      var isEmail = methodEl.value === '이메일';
      contactEl.type = isEmail ? 'email' : 'tel';
      contactEl.setAttribute('inputmode', isEmail ? 'email' : 'tel');
      contactEl.setAttribute('autocomplete', isEmail ? 'email' : 'tel');
    }
    methodEl.addEventListener('change', sync);
    sync();
  }
  function checkContactField(form, methodKind, value) {
    if (!value) { setErr(form, 'contact', '연락처를 적어 주세요.'); return false; }
    if (methodKind === '이메일') { if (!RE_EMAIL.test(value)) { setErr(form, 'contact', '이메일 주소를 다시 확인해 주세요.'); return false; } }
    else { if (!RE_PHONE.test(value.replace(/\s/g, ''))) { setErr(form, 'contact', '휴대폰 번호는 010-0000-0000처럼 적어 주세요.'); return false; } }
    return true;
  }
  function setSubmitting(form, state) {
    var btn = form.querySelector('button[type=submit]');
    if (!btn) return;
    if (!btn.dataset.label) btn.dataset.label = btn.textContent;
    btn.disabled = state;
    btn.textContent = state ? '보내고 있어요…' : btn.dataset.label;
  }
  function showMessage(form, title, body) {
    var note = form.querySelector('.msgnote');
    if (!note) { note = document.createElement('div'); note.className = 'msgnote'; note.setAttribute('role', 'alert'); form.appendChild(note); }
    note.innerHTML = '<b>' + escapeHtml(title) + '</b><p>' + escapeHtml(body || '') + '</p>';
  }
  function showNetworkError(form) {
    var note = form.querySelector('.netnote');
    if (!note) { note = document.createElement('div'); note.className = 'netnote'; note.setAttribute('role', 'alert'); form.appendChild(note); }
    note.innerHTML = '<b>보내지 못했어요</b><p>인터넷 연결이 잠깐 끊긴 것 같아요. 적은 내용은 그대로 있으니 다시 보내 주세요. 계속 안 되면 ' + escapeHtml(DATA.settings.phone || '') + '로 연락해 주세요.</p>';
  }
  function applyFieldErrors(form, fields) {
    var map = { nickname: '별명을 적어 주세요.', contact: '연락처를 적어 주세요.', method: '연락 방법을 선택해 주세요.', personName: '당사자 이름을 적어 주세요.', applicantName: '신청하는 분 이름을 적어 주세요.', relation: '당사자와의 관계를 선택해 주세요.', eligible: '대상 확인에 체크해 주세요.', counselWay: '상담 방식을 선택해 주세요.', time: '편한 시간을 선택해 주세요.', story: '이야기를 적어 주세요.' };
    Object.keys(fields || {}).forEach(function (k) {
      var code = fields[k]; var msg = map[k] || '다시 확인해 주세요.';
      if (k === 'contact' && code === 'phone') msg = '휴대폰 번호는 010-0000-0000처럼 적어 주세요.';
      if (k === 'contact' && code === 'email') msg = '이메일 주소를 다시 확인해 주세요.';
      setErr(form, k, msg);
    });
  }
  function handleErrorCode(form, data) {
    switch (data.code) {
      case 'invalid': applyFieldErrors(form, data.fields || {}); break;
      case 'consent': setErr(form, 'agree', '동의해야 보낼 수 있어요.'); break;
      case 'closed': showMessage(form, '지금은 신청을 받지 않아요', '다음 모임이 열리면 이곳에서 알려드릴게요. 궁금한 점은 이야기 남기기를 이용해 주세요.'); break;
      case 'event': showMessage(form, '이 모임은 지금 신청을 받지 않아요', '다른 모임을 확인해 주세요.'); break;
      case 'full': showMessage(form, '이 모임은 자리가 다 찼어요', '대기도 다 찼어요. 다음 모임을 확인해 주세요.'); break;
      case 'waitNeedsContact': setErr(form, 'contact', '대기 신청은 연락처가 필요해요. 문자 또는 이메일을 선택하고 연락처를 적어 주세요.'); break;
      default: showMessage(form, '보내지 못했어요', '시스템에 문제가 있어요. 계속 안 되면 ' + (DATA.settings.phone || '') + '로 연락해 주세요.');
    }
  }
  function showResult(form, title, body, opts) {
    opts = opts || {};
    form.hidden = true;
    var panel = form.parentElement.querySelector('.result');
    if (!panel) return;
    panel.hidden = false;
    panel.innerHTML = '';
    var h = document.createElement('h3'); h.textContent = title; panel.appendChild(h);
    var p = document.createElement('p'); p.textContent = body; panel.appendChild(p);
    if (opts.extra) { var ew = document.createElement('div'); ew.innerHTML = opts.extra; panel.appendChild(ew); }
    if (opts.receipt) { var rp = document.createElement('p'); rp.className = 'receipt'; rp.textContent = '접수번호 ' + opts.receipt; panel.appendChild(rp); }
    var cp = document.createElement('p'); cp.className = 'crisisline'; cp.innerHTML = '지금 바로 이야기할 사람이 필요하면 <b>자살예방상담 109 · 정신건강위기상담 1577-0199</b> (24시간)'; panel.appendChild(cp);
    var pp = document.createElement('p'); pp.className = 'phoneline'; pp.textContent = '문의 ' + (DATA.settings.phone || ''); panel.appendChild(pp);
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'btn out sm'; btn.textContent = '처음으로';
    btn.addEventListener('click', function () {
      panel.hidden = true; form.hidden = false; form.reset(); clearErrs(form);
    });
    panel.appendChild(btn);
    h.tabIndex = -1;
    panel.scrollIntoView({ behavior: smooth(), block: 'center' });
    try { h.focus({ preventScroll: true }); } catch (e) {}
  }
  function trackOnce(name) {
    trackOnce._sent = trackOnce._sent || {};
    if (trackOnce._sent[name]) return;
    trackOnce._sent[name] = true;
    try { fetch(API_URL, { method: 'POST', body: JSON.stringify({ type: 'track', name: name }) }).catch(function () {}); } catch (e) {}
  }

  /* ---------- render (존재하지 않는 페이지에서는 각 함수가 조용히 건너뜀) ---------- */
  function renderSettingsText(s) {
    qsa('[data-bind="phone"]').forEach(function (n) { n.textContent = s.phone || ''; });
    qsa('[data-bind="replyNote"]').forEach(function (n) { n.textContent = s.replyNote || ''; });
    qsa('[data-bind="targetLine"]').forEach(function (n) { n.textContent = targetLine(s); });
    qsa('[data-bind="outside1"]').forEach(function (n) { n.textContent = s.outside1 || ''; });
    qsa('[data-bind="outside2"]').forEach(function (n) { n.textContent = s.outside2 || ''; });
    qsa('[data-bind="bandIntro"]').forEach(function (n) { n.textContent = s.bandIntro || ''; });
    var bandLink = document.getElementById('bandLink'); if (bandLink && s.band) bandLink.href = s.band;
    var zepGuideLink = document.getElementById('zepGuideLink'); if (zepGuideLink && s.zepGuide) zepGuideLink.href = s.zepGuide;
  }
  /* 스크롤 리빌: 화면에 들어올 때 살짝 떠오름. 정적 요소와, 나중에 fetch로 채워지는 목록 둘 다에서 호출 */
  var revealIO = null;
  function revealNew(root) {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) return;
    if (!revealIO) {
      revealIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) { entry.target.classList.add('inview'); revealIO.unobserve(entry.target); }
        });
      }, { threshold: 0.15 });
    }
    var els = root.querySelectorAll('.hd, .nums > div, .hubCard, .door, .path, .partner, .ev, .res, .rec');
    els.forEach(function (el, i) {
      if (el.classList.contains('reveal')) return;
      el.classList.add('reveal');
      el.style.transitionDelay = (Math.min(i % 6, 5) * 60) + 'ms';
      revealIO.observe(el);
    });
  }
  function renderEvents(events) {
    var wrap = document.getElementById('scheduleList');
    if (!wrap) return;
    wrap.setAttribute('aria-busy', 'false');
    updateBadge(events);
    var accepting = DATA.settings.accepting !== false;
    if (!events || !events.length) { wrap.innerHTML = '<p class="empty">다음 모임을 준비하고 있어요. 이야기를 남겨 주시면 열릴 때 알려드릴게요.</p>'; return; }
    var bySeries = {}, order = [];
    events.forEach(function (ev) {
      var k = ev.series || '모임';
      if (!bySeries[k]) { bySeries[k] = []; order.push(k); }
      bySeries[k].push(ev);
    });
    var html = '';
    order.forEach(function (series) {
      html += '<div class="ser"><div class="sh"><b>' + escapeHtml(series) + '</b></div>';
      bySeries[series].forEach(function (ev) {
        var seats = Math.max(0, (ev.capacity || 0) - (ev.joined || 0));
        var full = (ev.joined || 0) >= (ev.capacity || 0);
        var waitFull = (ev.waiting || 0) >= (ev.waitCap || 0);
        var seatLabel = full ? (waitFull ? '마감' : '마감 · 대기 신청 가능') : ('남은 자리 ' + seats + ' / ' + ev.capacity);
        var pct = Math.min(100, Math.round(((ev.joined || 0) / Math.max(1, ev.capacity || 1)) * 100));
        var place = ev.place === 'ZEP' ? (ev.placeDetail || 'ZEP') : (ev.placeDetail || ev.place || '');
        var summary = (ev.title || '') + ' · ' + (ev.date || '') + ' ' + (ev.start || '') + '~' + (ev.end || '') + ' · ' + place;
        var applyBtn;
        if (!ev.open) {
          applyBtn = '<span class="closedNote">지금은 신청을 받지 않아요</span>';
        } else if (!accepting) {
          applyBtn = '<span class="closedNote">지금은 신청을 받지 않아요</span>';
        } else if (full && waitFull) {
          applyBtn = '<span class="closedNote">마감</span>';
        } else {
          applyBtn = '<button type="button" class="btn pri sm" data-apply data-event-id="' + escapeHtml(ev.id) + '" data-event-summary="' + escapeHtml(summary) + '">' + (full ? '대기 신청' : '참여 신청') + '</button>';
        }
        html += '<div class="ev">'
          + '<span class="date">' + escapeHtml(ev.date || '') + ' · ' + escapeHtml(ev.start || '') + '~' + escapeHtml(ev.end || '') + '</span>'
          + '<h3>' + escapeHtml(ev.title || '') + '</h3>'
          + '<span class="m">' + escapeHtml(place) + ' · 무료</span>'
          + (ev.intro ? ('<p class="intro">' + escapeHtml(ev.intro) + '</p>') : '')
          + (ev.bring ? ('<p class="meta">준비물: ' + escapeHtml(ev.bring) + '</p>') : '')
          + (ev.companion && ev.companion !== '해당 없음' ? ('<p class="meta">동행 가능: ' + escapeHtml(ev.companion) + '</p>') : '')
          + '<div class="row"><span class="seat"><span class="bar"><i style="width:' + pct + '%"></i></span>' + escapeHtml(seatLabel) + '</span>' + applyBtn + '</div>'
          + (ev.host ? ('<span class="by">진행 ' + escapeHtml(ev.host) + '</span>') : '')
          + '</div>';
      });
      html += '</div>';
    });
    wrap.innerHTML = html;
    revealNew(wrap);
  }
  function updateBadge(events) {
    var t = document.getElementById('heroBadgeText'), b = document.getElementById('heroBadge');
    if (!t || !b) return;
    var next = (events || []).filter(function (e) { return e.open; })[0];
    var accepting = DATA.settings.accepting !== false;
    if (next && accepting) {
      var d = String(next.date || '').split('-');
      var md = d.length === 3 ? (Number(d[1]) + '/' + Number(d[2])) : (next.date || '');
      t.textContent = md + ' ' + (next.start || '') + ' ' + (next.title || '') + ' 신청 중';
      b.querySelector('em').textContent = '모집';
    } else {
      t.textContent = '다음 모임을 준비하고 있어요';
      b.querySelector('em').textContent = '안내';
    }
  }
  function renderRecords(records) {
    var wrap = document.getElementById('recordsList');
    if (!wrap) return;
    if (!records || !records.length) { wrap.innerHTML = '<p class="empty">곧 소식을 올릴게요.</p>'; return; }
    wrap.innerHTML = records.map(function (r) {
      return '<a class="rec" href="' + escapeHtml(r.url || '#') + '" target="_blank" rel="noopener"><span class="date">' + escapeHtml(r.date || '') + '</span><b>' + escapeHtml(r.title || '') + '</b><span class="sum">' + escapeHtml(r.summary || '') + '</span></a>';
    }).join('');
    revealNew(wrap);
  }
  function renderPartners(partners) {
    var wrap = document.getElementById('partnersList');
    if (!wrap) return;
    if (!partners || !partners.length) { wrap.innerHTML = ''; return; }
    wrap.innerHTML = partners.map(function (p) {
      return '<div class="partner"><b>' + escapeHtml(p.name || '') + '</b><span class="kind">' + escapeHtml(p.kind || '') + '</span>'
        + (p.intro ? ('<p>' + escapeHtml(p.intro) + '</p>') : '')
        + (p.url ? ('<a href="' + escapeHtml(p.url) + '" target="_blank" rel="noopener">자세히 보기</a>') : '')
        + '</div>';
    }).join('');
    revealNew(wrap);
  }
  function applyAccepting(accepting) {
    [['openB', 'closedB'], ['openC', 'closedC']].forEach(function (pair) {
      var b = document.getElementById(pair[0]), n = document.getElementById(pair[1]);
      if (!b || !n) return;
      b.hidden = !accepting; n.hidden = accepting;
    });
  }
  /* 지난 모임은 화면에서 뺀다: 모임 날짜가 오늘(방문자 기준)보다 이전이면 숨김 */
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function upcoming(events) {
    var t = todayStr();
    return (events || []).filter(function (e) { return !e.date || String(e.date).slice(0, 10) >= t; });
  }
  function render(data) {
    DATA = data;
    renderSettingsText(data.settings);
    renderEvents(upcoming(data.events));
    renderRecords(data.records);
    renderPartners(data.partners);
    applyAccepting(data.settings ? data.settings.accepting !== false : true);
  }

  function loadContent() {
    var from = fromParam();
    var url = API_URL + '?hit=1' + (from ? ('&from=' + encodeURIComponent(from)) : '');
    fetch(url).then(function (res) { return res.json(); }).then(function (data) {
      if (data && data.ok) render(data); else render(FALLBACK);
    }).catch(function () { render(FALLBACK); });
  }

  /* ---------- A form (schedule.html) ---------- */
  function openAForm(id, summary) {
    var wrap = document.getElementById('aFormWrap');
    var form = document.getElementById('formA');
    wrap.hidden = false; form.hidden = false;
    document.getElementById('aResult').hidden = true;
    form.elements['eventId'].value = id;
    document.getElementById('aEventSummary').textContent = summary;
    wrap.scrollIntoView({ behavior: smooth(), block: 'start' });
    var nick = document.getElementById('aNick'); if (nick) nick.focus();
    trackOnce('open_A');
  }
  (function () {
    var scheduleList = document.getElementById('scheduleList');
    var formA = document.getElementById('formA');
    if (!scheduleList || !formA) return;
    scheduleList.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-apply]') : null;
      if (!b) return;
      openAForm(b.getAttribute('data-event-id'), b.getAttribute('data-event-summary'));
    });
    wireContactBlur(formA, function (f) { var m = val(f, 'method'); return m === '없음' ? '' : m; });
    wireContactKeyboard(formA);
    formA.addEventListener('submit', function (ev) {
      ev.preventDefault();
      clearErrs(formA);
      var nickname = val(formA, 'nickname');
      var method = val(formA, 'method') || '없음';
      var contact = val(formA, 'contact');
      var ok = true;
      if (!nickname) { setErr(formA, 'nickname', '별명을 적어 주세요.'); ok = false; }
      if (method !== '없음') { if (!checkContactField(formA, method, contact)) ok = false; }
      if (!checked(formA, 'agree')) { setErr(formA, 'agree', '동의해야 보낼 수 있어요.'); ok = false; }
      if (!ok) { focusFirstInvalid(formA); return; }
      var payload = { type: 'A', from: fromParam(), website: val(formA, 'website'), nickname: nickname, eventId: val(formA, 'eventId'), method: method, contact: contact, message: val(formA, 'message'), agree: checked(formA, 'agree'), health: false };
      setSubmitting(formA, true);
      fetch(API_URL, { method: 'POST', body: JSON.stringify(payload) }).then(function (r) { return r.json(); }).then(function (data) {
        setSubmitting(formA, false);
        if (!data.ok) { handleErrorCode(formA, data); return; }
        if (data.duplicate) { showResult(formA, '이미 신청하셨어요', '같은 연락처로 조금 전에 신청이 들어왔어요. 담당자가 확인할게요.', { receipt: data.receipt }); return; }
        if (data.kind === '대기') {
          showResult(formA, '대기 ' + data.order + '번으로 접수됐어요', '자리가 나면 남겨 주신 연락처로 알려드릴게요.', { receipt: data.receipt });
        } else {
          var evinfo = data.event || {};
          var extra = data.zep ? ('<p class="zep">ZEP 주소: <a href="' + escapeHtml(data.zep) + '" target="_blank" rel="noopener">' + escapeHtml(data.zep) + '</a></p>') : '';
          showResult(formA, nickname + '님, 숲에서 기다릴게요', (evinfo.date || '') + ' ' + (evinfo.start || '') + '에 아래 주소로 들어오면 돼요. 마음이 바뀌면 그냥 오지 않아도 괜찮아요.', { receipt: data.receipt, extra: extra });
        }
      }).catch(function () { setSubmitting(formA, false); showNetworkError(formA); });
    });
  })();

  /* ---------- B / C forms (start.html) ---------- */
  function bindFamilyToggle(form) {
    var sel = form.elements['applicant'];
    var block = form.querySelector('.familyOnly');
    function sync() { block.hidden = (sel.value !== '가족·지인'); }
    sel.addEventListener('change', sync); sync();
  }
  function bindApplicationForm(form, type) {
    if (!form) return;
    bindFamilyToggle(form);
    wireContactBlur(form, function (f) { var m = val(f, 'method'); return m ? (m === '이메일' ? '이메일' : '문자') : ''; });
    wireContactKeyboard(form);
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      clearErrs(form);
      var who = val(form, 'applicant') || '본인';
      var personName = val(form, 'personName');
      var method = val(form, 'method');
      var contact = val(form, 'contact');
      var applicantName = val(form, 'applicantName');
      var relation = val(form, 'relation');
      var aware = val(form, 'aware') || '아직 모름';
      var time = val(form, 'time');
      var counselWay = val(form, 'counselWay');
      var eligible = checked(form, 'eligible');
      var message = val(form, 'message');
      var health = checked(form, 'health');
      var agree = checked(form, 'agree');

      var ok = true;
      if (!personName) { setErr(form, 'personName', '당사자 이름을 적어 주세요.'); ok = false; }
      if (type === 'B' && !eligible) { setErr(form, 'eligible', '대상 확인에 체크해 주세요.'); ok = false; }
      if (who === '가족·지인') {
        if (!applicantName) { setErr(form, 'applicantName', '신청하는 분 이름을 적어 주세요.'); ok = false; }
        if (!relation) { setErr(form, 'relation', '당사자와의 관계를 선택해 주세요.'); ok = false; }
      }
      if (!method) { setErr(form, 'method', '연락 방법을 선택해 주세요.'); ok = false; }
      else if (!checkContactField(form, method === '이메일' ? '이메일' : '문자', contact)) ok = false;
      if (type === 'C') {
        if (!counselWay) { setErr(form, 'counselWay', '상담 방식을 선택해 주세요.'); ok = false; }
        if (!time) { setErr(form, 'time', '편한 시간을 선택해 주세요.'); ok = false; }
      }
      if (!agree) { setErr(form, 'agree', '동의해야 보낼 수 있어요.'); ok = false; }
      if (!ok) { focusFirstInvalid(form); return; }

      var payload = { type: type, from: fromParam(), website: val(form, 'website'), applicant: who, personName: personName, eligible: eligible, applicantName: applicantName, relation: relation, aware: aware, method: method, contact: contact, time: time, counselWay: counselWay, message: message, agree: agree, health: health };
      setSubmitting(form, true);
      fetch(API_URL, { method: 'POST', body: JSON.stringify(payload) }).then(function (r) { return r.json(); }).then(function (data) {
        setSubmitting(form, false);
        if (!data.ok) { handleErrorCode(form, data); return; }
        if (data.duplicate) { showResult(form, '이미 신청하셨어요', '같은 연락처로 조금 전에 신청이 들어왔어요. 담당자가 확인할게요.', { receipt: data.receipt }); return; }
        if (data.familyOnly) { showResult(form, '가족 상담으로 접수됐어요', '영업일 기준 3일 안에 신청하신 분께 먼저 연락드려요. 당사자에게는 직접 연락하지 않아요.', { receipt: data.receipt }); return; }
        if (type === 'C') { showResult(form, '상담 신청이 접수됐어요', '영업일 기준 3일 안에 상담 일정을 정하러 연락드려요. 평일 오전 9시~오후 4시에 연락해요.', { receipt: data.receipt }); }
        else { showResult(form, '신청이 접수됐어요', '영업일 기준 3일 안에 담당자가 남겨 주신 연락처로 먼저 연락드려요. 기다리는 동안 온라인 모임에 먼저 와 봐도 좋아요.', { receipt: data.receipt }); }
      }).catch(function () { setSubmitting(form, false); showNetworkError(form); });
    });
  }
  bindApplicationForm(document.getElementById('formB'), 'B');
  bindApplicationForm(document.getElementById('formC'), 'C');

  function openWrap(btnId, wrapId, focusId, trackName) {
    var btn = document.getElementById(btnId), wrap = document.getElementById(wrapId);
    if (!btn || !wrap) return;
    function open() {
      wrap.hidden = false; btn.setAttribute('aria-expanded', 'true');
      wrap.scrollIntoView({ behavior: smooth(), block: 'start' });
      var f = document.getElementById(focusId); if (f) f.focus();
      trackOnce(trackName);
    }
    btn.addEventListener('click', open);
    return open;
  }
  var openBFn = openWrap('openB', 'wrapB', 'bPerson', 'open_B');
  var openCFn = openWrap('openC', 'wrapC', 'cPerson', 'open_C');
  /* 체크 페이지에서 "?open=b" 또는 "?open=c"로 넘어오면 해당 신청 폼을 바로 펼침 */
  (function () {
    var open = '';
    try { open = new URLSearchParams(location.search).get('open') || ''; } catch (e) { return; }
    if (open === 'b' && openBFn) openBFn();
    else if (open === 'c' && openCFn) openCFn();
  })();

  /* ---------- D form (story.html) ---------- */
  (function () {
    var form = document.getElementById('formD');
    if (!form) return;
    wireContactBlur(form, function (f) { var v = val(f, 'contact'); return v.indexOf('@') >= 0 ? '이메일' : '문자'; });
    form.addEventListener('focusin', function () { trackOnce('open_D'); }, { once: true });
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      clearErrs(form);
      var name = val(form, 'name');
      var story = val(form, 'story');
      var contact = val(form, 'contact');
      var health = checked(form, 'health');
      var agree = checked(form, 'agree');
      var ok = true;
      if (!story) { setErr(form, 'story', '이야기를 적어 주세요.'); ok = false; }
      if (contact) {
        var kind = contact.indexOf('@') >= 0 ? '이메일' : '문자';
        if (!checkContactField(form, kind, contact)) ok = false;
      }
      if (!agree) { setErr(form, 'agree', '동의해야 보낼 수 있어요.'); ok = false; }
      if (!ok) { focusFirstInvalid(form); return; }
      var payload = { type: 'D', from: fromParam(), website: val(form, 'website'), name: name, story: story, contact: contact, agree: agree, health: health };
      setSubmitting(form, true);
      fetch(API_URL, { method: 'POST', body: JSON.stringify(payload) }).then(function (r) { return r.json(); }).then(function (data) {
        setSubmitting(form, false);
        if (!data.ok) { handleErrorCode(form, data); return; }
        showResult(form, '이야기가 잘 도착했어요', '담당자가 영업일 기준 3일 안에 읽어요. 답장을 원하셨다면 남겨 주신 연락처로 연락드려요.', { receipt: data.receipt });
      }).catch(function () { setSubmitting(form, false); showNetworkError(form); });
    });
  })();

  document.addEventListener('DOMContentLoaded', loadContent);
  if (document.readyState !== 'loading') loadContent();

  /* 정적 요소(히어로 섹션 제목, 허브 카드 등)는 페이지 로드 시점에 바로 관찰 시작 */
  revealNew(document);
})();

(function () {
  'use strict';
  /* 탭 (키보드: ←→ Home End) */
  Array.prototype.forEach.call(document.querySelectorAll('[data-tabs]'), function (root) {
    var tabs = Array.prototype.slice.call(root.querySelectorAll('[role="tab"]'));
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        var p = document.getElementById(t.getAttribute('aria-controls'));
        if (p) p.hidden = !on;
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t, false); });
      t.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
        else if (e.key === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (e.key === 'Home') n = tabs[0];
        else if (e.key === 'End') n = tabs[tabs.length - 1];
        if (n) { e.preventDefault(); select(n, true); }
      });
    });
  });

  /* 휴대폰 메뉴 */
  var btn = document.getElementById('menuBtn'), panel = document.getElementById('mnav');
  if (btn && panel) {
    function setMenu(open, refocus) {
      panel.hidden = !open;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.querySelector('use').setAttribute('href', open ? '#i-close' : '#i-menu');
      btn.querySelector('span').textContent = open ? '닫기' : '메뉴';
      if (!open && refocus) btn.focus();
    }
    btn.addEventListener('click', function () { setMenu(panel.hidden, false); if (!panel.hidden) { var a = panel.querySelector('a'); if (a) a.focus(); } });
    panel.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a')) setMenu(false, false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) setMenu(false, true); });
    document.addEventListener('click', function (e) { if (!panel.hidden && !e.target.closest('#top')) setMenu(false, false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 960 && !panel.hidden) setMenu(false, false); });
  }

  /* 상단 테두리, 맨 위로 */
  var top = document.getElementById('top'), toTop = document.getElementById('toTop');
  if (top && toTop) {
    function onScroll() {
      var y = window.scrollY || 0;
      top.classList.toggle('scrolled', y > 8);
      toTop.hidden = y < 900;
    }
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    toTop.addEventListener('click', function () {
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      var main = document.querySelector('main'); if (main) main.focus({ preventScroll: true });
    });
  }

  /* ---------- 요즘 나의 일상 체크 (HQ-25 한국어판, 제세령 외 2022 · CC BY-NC 4.0) — check.html, 단계별 진행 ---------- */
  (function () {
    var form = document.getElementById('hqForm');
    if (!form) return;

    var ITEMS = [
      '사람과 거리를 둔다.',
      '하루 종일 거의 집에서 보낸다.',
      '중요한 일에 대해 의논할 사람이 정말로 아무도 없다.',
      '모르는 사람과 만나는 것을 아주 좋아한다.',
      '나의 방에 틀어 박혀 있다.',
      '사람이 귀찮다.',
      '나의 생활에 있어서 나를 이해해 주려고 하는 사람들이 있다.',
      '누군가와 함께 있는 것이 불편하게 느껴진다.',
      '하루 종일 거의 혼자서 지낸다.',
      '몇몇 사람들에게 개인적인 생각을 털어놓을 수 있다.',
      '사람들에게 보여지는 것이 싫다.',
      '사람과 직접 만나는 것이 거의 없다.',
      '집단에 들어가는 것이 서투르다.',
      '중요한 문제에 대해서 의논할 사람이 별로 없다.',
      '사람과의 교류는 즐겁다.',
      '사회의 규칙과 가치관에 맞춰서 살고 있지 않다.',
      '자신의 인생에 있어서 소중한 사람이 정말로 아무도 없다.',
      '사람과 이야기하는 것을 피한다.',
      '누군가와 연락을 하는 일은 별로 없다. (말하기, 글쓰기 등)',
      '누군가와 함께 있는 것 보다 혼자 있는 것이 훨씬 좋다.',
      '자신이 안고 있는 문제에 대해서 안심하고 상담할 수 있는 사람이 있다.',
      '혼자서 시간을 보내는 것은 거의 없다.',
      '사람을 사귀는 것은 즐겁지 않다.',
      '사람과 교류하는 것이 거의 없다.',
      '혼자 있는 것 보다도 누군가와 함께 있는 편이 훨씬 좋다.'
    ];
    var REVERSE = [4, 7, 10, 15, 21, 22, 25];
    var CUTOFF = 41;
    var LABELS = ['해당되지 않는다', '별로 해당되지 않는다', '어느 쪽도 아니다', '조금 해당된다', '해당된다'];
    var PER_STEP = 5;
    var STEP_COUNT = Math.ceil(ITEMS.length / PER_STEP);

    var stepsWrap = document.getElementById('hqSteps');
    var progFill = document.getElementById('hqProgFill');
    var progText = document.getElementById('hqProgText');
    var errBox = document.getElementById('hqErr');
    var backBtn = document.getElementById('hqBack');
    var nextBtn = document.getElementById('hqNext');
    var startBtn = document.getElementById('hqStartBtn');
    var introBox = document.getElementById('hqIntro');
    var area = document.getElementById('hqArea');
    if (startBtn && introBox && area) {
      startBtn.addEventListener('click', function () {
        introBox.hidden = true;
        area.hidden = false;
        area.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    var steps = [];
    for (var s = 0; s < STEP_COUNT; s++) {
      var stepDiv = document.createElement('div');
      stepDiv.className = 'hqStep';
      stepDiv.hidden = s !== 0;
      for (var i = s * PER_STEP; i < Math.min(ITEMS.length, (s + 1) * PER_STEP); i++) {
        var n = i + 1;
        var fs = document.createElement('fieldset');
        fs.className = 'hqq';
        var legend = document.createElement('legend');
        legend.textContent = n + '. ' + ITEMS[i];
        fs.appendChild(legend);
        var scale = document.createElement('div');
        scale.className = 'scale5';
        LABELS.forEach(function (label, v) {
          var lab = document.createElement('label');
          var inp = document.createElement('input');
          inp.type = 'radio'; inp.name = 'q' + n; inp.value = String(v);
          var span = document.createElement('span'); span.textContent = label;
          lab.appendChild(inp); lab.appendChild(span);
          scale.appendChild(lab);
        });
        fs.appendChild(scale);
        stepDiv.appendChild(fs);
      }
      stepsWrap.appendChild(stepDiv);
      steps.push(stepDiv);
    }

    var cur = 0;
    function renderProgress() {
      progFill.style.width = Math.round(((cur + 1) / STEP_COUNT) * 100) + '%';
      progText.textContent = (cur + 1) + ' / ' + STEP_COUNT + ' 단계';
    }
    function showStep(i) {
      steps.forEach(function (st, idx) { st.hidden = idx !== i; });
      cur = i;
      renderProgress();
      backBtn.hidden = i === 0;
      nextBtn.textContent = i === STEP_COUNT - 1 ? '결과 보기' : '다음';
      errBox.textContent = '';
      var firstLegend = steps[i].querySelector('legend');
      if (firstLegend) { firstLegend.tabIndex = -1; try { firstLegend.focus({ preventScroll: false }); } catch (e) {} }
      steps[i].scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    function stepAnswered(i) {
      return Array.prototype.every.call(steps[i].querySelectorAll('fieldset'), function (fs) {
        return !!fs.querySelector('input:checked');
      });
    }
    backBtn.addEventListener('click', function () { if (cur > 0) showStep(cur - 1); });
    nextBtn.addEventListener('click', function () {
      if (!stepAnswered(cur)) { errBox.textContent = '모든 문장에 하나씩 골라 주세요.'; return; }
      if (cur < STEP_COUNT - 1) { showStep(cur + 1); return; }
      form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit', { cancelable: true }));
    });
    renderProgress();

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!stepAnswered(cur)) { errBox.textContent = '모든 문장에 하나씩 골라 주세요.'; return; }
      var total = 0;
      for (var n = 1; n <= ITEMS.length; n++) {
        var picked = form.querySelector('input[name="q' + n + '"]:checked');
        var raw = Number(picked.value);
        total += REVERSE.indexOf(n) !== -1 ? (4 - raw) : raw;
      }
      var box = document.getElementById('hqResult');
      var over = total >= CUTOFF;
      var msg = over
        ? '요즘 많이 혼자서 지내고 계신 것 같아요. 혼자 끌어안지 않아도 괜찮아요.'
        : '지금은 비교적 사람들과 닿아 있는 편이에요. 그래도 마음이 힘들다면 언제든 이야기해도 괜찮아요.';
      var suggest = over
        ? '<div class="suggest"><b>먼저 상담부터 받아보는 건 어떨까요?</b><p>송국클럽하우스 첫 상담을 신청하면, 영업일 기준 3일 안에 담당자가 먼저 연락드려요.</p><a class="btn pri" href="start.html?open=c">상담부터 받아보기</a></div>'
        : '<div class="suggest"><b>가볍게 모임부터 와 보는 건 어떨까요?</b><p>별명만으로 참여할 수 있는 온라인 모임이 있어요. 듣기만 하다 나가도 괜찮아요.</p><a class="btn pri" href="schedule.html">모임 일정 보기</a></div>';
      form.hidden = true;
      document.getElementById('hqProgressWrap').hidden = true;
      box.hidden = false;
      box.innerHTML =
        '<h3 tabindex="-1">' + total + '점 / 100점</h3>' +
        '<p>' + msg + '</p>' +
        suggest +
        '<p class="s">이 결과는 진단이 아니에요. 참고용 자가 점검이고, 답은 어디에도 저장되지 않았어요.</p>' +
        '<p class="crisisline">지금 바로 이야기할 사람이 필요하다면 — 자살예방상담 109 · 정신건강위기상담 1577-0199 (24시간)</p>' +
        '<p class="phoneline">문의 051-747-0578</p>' +
        '<div class="hqSubmitRow"><a class="btn out" href="start.html">시작하기의 다른 방법도 보기</a><button class="btn out" type="button" id="hqRetry">다시 하기</button></div>';
      box.scrollIntoView({ behavior: 'smooth', block: 'start' });
      var h3 = box.querySelector('h3'); try { h3.focus({ preventScroll: true }); } catch (err) {}
      document.getElementById('hqRetry').addEventListener('click', function () {
        qsa('input[type=radio]', form).forEach(function (r) { r.checked = false; });
        form.hidden = false; document.getElementById('hqProgressWrap').hidden = false; box.hidden = true; box.innerHTML = '';
        showStep(0);
      });
    });
  })();
})();
