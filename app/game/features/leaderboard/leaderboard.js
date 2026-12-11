(function () {
  'use strict';

  var SUPABASE_URL = 'YOUR_SUPABASE_URL';
  var SUPABASE_KEY = 'YOUR_SUPABASE_KEY';

  var NAME_RE = /^[A-Za-z0-9]{1,10}$/;
  var LS_NAME = 'jeketi.lb.name';
  var LS_SESSION = 'jeketi.lb.session';
  var LS_MINE = 'jeketi.lb.mine.';
  var API = SUPABASE_URL.replace(/\/+$/, '');
  var configured = SUPABASE_URL.indexOf('YOUR') === -1 && SUPABASE_KEY.indexOf('YOUR') === -1;

  var HEAD = { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json' };

  function req(url, opts) {
    return fetch(url, opts).then(function (r) {
      return r.text().then(function (t) {
        var j = null;
        try { j = t ? JSON.parse(t) : null; } catch (e) {  }
        if (!r.ok) {
          var err = new Error((j && (j.message || j.msg || j.error_description)) || ('HTTP ' + r.status));
          err.status = r.status;
          throw err;
        }
        return j;
      });
    });
  }

  function loadSession() { try { return JSON.parse(localStorage.getItem(LS_SESSION) || 'null'); } catch (e) { return null; } }
  function saveSession(s) {
    try {
      localStorage.setItem(LS_SESSION, JSON.stringify({
        access_token: s.access_token,
        refresh_token: s.refresh_token,
        expires_at: s.expires_at || (Math.floor(Date.now() / 1000) + (s.expires_in || 3600))
      }));
    } catch (e) {  }
  }

  function signInAnon() {
    return req(API + '/auth/v1/signup', { method: 'POST', headers: HEAD, body: JSON.stringify({ data: {} }) })
      .then(function (s) { saveSession(s); return s.access_token; });
  }

  function getToken() {
    var s = loadSession();
    var now = Math.floor(Date.now() / 1000);
    if (s && s.access_token && s.expires_at - 60 > now) return Promise.resolve(s.access_token);
    if (s && s.refresh_token) {
      return req(API + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: HEAD, body: JSON.stringify({ refresh_token: s.refresh_token }) })
        .then(function (n) { saveSession(n); return n.access_token; })
        .catch(function (e) {
          if (e.status === 400 || e.status === 401 || e.status === 403 || e.status === 422) return signInAnon();
          throw e;
        });
    }
    return signInAnon();
  }

  function submitScore(songId, name, score, accPct) {
    function attempt(retried) {
      return getToken().then(function (token) {
        var h = { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token };
        return req(API + '/rest/v1/rpc/submit_score', {
          method: 'POST', headers: h,
          body: JSON.stringify({ p_song_id: songId, p_name: name, p_score: score, p_accuracy: accPct })
        });
      }).catch(function (e) {
        if (!retried && (e.status === 401 || e.status === 403)) {
          try { localStorage.removeItem(LS_SESSION); } catch (x) {}
          return attempt(true);
        }
        throw e;
      });
    }
    return attempt(false);
  }

  function fetchBoard(songId) {
    var url = API + '/rest/v1/leaderboard_public?select=player_name,score,accuracy&song_id=eq.' + encodeURIComponent(songId) +
      '&order=score.desc,created_at.asc&limit=10';
    return req(url, { headers: { 'apikey': SUPABASE_KEY } });
  }

  function checkOpen() {
    return req(API + '/rest/v1/lb_config?select=open&id=eq.1', {
      headers: { 'apikey': SUPABASE_KEY }, cache: 'no-store'
    }).then(function (r) {
      return !(r && r[0] && r[0].open === false);
    }).catch(function () { return true; });
  }

  // Gaya leaderboard ada di app/styles/leaderboard/leaderboard.css

  function el(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }

  var lbPop = el('div', 'lb-ov');
  lbPop.id = 'lb-pop';
  lbPop.innerHTML =
    '<div class="lb-box">' +
      '<div class="lb-title">LEADERBOARD</div>' +
      '<div class="lb-song"></div>' +
      '<div class="lb-extra"></div>' +
      '<div class="lb-list"></div>' +
      '<div class="lb-hint">tap anywhere to close</div>' +
    '</div>';
  document.body.appendChild(lbPop);
  var lbSongEl = lbPop.querySelector('.lb-song');
  var lbExtraEl = lbPop.querySelector('.lb-extra');
  var lbListEl = lbPop.querySelector('.lb-list');
  var lbToken = 0;

  function showMsg(text) {
    lbListEl.textContent = '';
    var m = el('div', 'lb-msg');
    m.textContent = text;
    lbListEl.appendChild(m);
  }

  function renderBoard(rows, songId) {
    lbListEl.textContent = '';
    if (!rows || !rows.length) { showMsg('No scores yet.\nBe the first!'); return; }
    var mine = null;
    try { mine = JSON.parse(localStorage.getItem(LS_MINE + songId) || 'null'); } catch (e) {  }
    var markedMine = false;
    rows.forEach(function (r, i) {
      var row = el('div', 'lb-row');
      if (mine && !markedMine && r.player_name === mine.name && r.score === mine.score) { row.className += ' me'; markedMine = true; }
      var rank = el('div', 'lb-rank'); rank.textContent = String(i + 1);
      var nm = el('div', 'lb-pname'); nm.textContent = r.player_name;
      var sc = el('div', 'lb-pscore'); sc.textContent = Number(r.score).toLocaleString('en-US');
      var ac = el('div', 'lb-pacc'); ac.textContent = (r.accuracy == null ? '' : Number(r.accuracy).toFixed(1) + '%');
      row.appendChild(rank); row.appendChild(nm); row.appendChild(sc); row.appendChild(ac);
      lbListEl.appendChild(row);
    });
  }

  function openBoard(song, extra) {
    lbSongEl.textContent = song.title || song.id || '';
    lbExtraEl.textContent = extra || '';
    lbPop.classList.add('show');
    if (!configured) { showMsg('Leaderboard is not set up yet.'); return; }
    showMsg('Loading…');
    var tok = ++lbToken;
    checkOpen().then(function (open) {
      if (tok !== lbToken) return;
      if (!open) { showMsg('The leaderboard is closed for now.\nCheck back soon!'); return; }
      return fetchBoard(song.id).then(function (rows) {
        if (tok === lbToken) renderBoard(rows, song.id);
      });
    }).catch(function () {
      if (tok === lbToken) showMsg("Couldn't load the leaderboard.\nCheck your connection.");
    });
  }
  function closeBoard() { lbToken++; lbPop.classList.remove('show'); }
  lbPop.addEventListener('click', closeBoard);

  var run = null;
  var busy = false;

  var namePop = el('div', 'lb-ov');
  namePop.id = 'lb-name';
  namePop.innerHTML =
    '<div class="lb-box lb-narrow">' +
      '<div class="lb-title">SUBMIT SCORE</div>' +
      '<div class="lb-song"></div>' +
      '<div class="lb-score"></div>' +
      '<input class="lb-input" type="text" maxlength="10" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="YOUR NAME">' +
      '<div class="lb-note">1-10 letters or numbers</div>' +
      '<div class="lb-err"></div>' +
      '<div class="lb-btns"><button type="button" class="lb-btn lb-go">SUBMIT</button><button type="button" class="lb-btn lb-cancel">CANCEL</button></div>' +
    '</div>';
  document.body.appendChild(namePop);
  var nSong = namePop.querySelector('.lb-song'), nScore = namePop.querySelector('.lb-score');
  var nInput = namePop.querySelector('.lb-input'), nErr = namePop.querySelector('.lb-err');
  var nGo = namePop.querySelector('.lb-go'), nCancel = namePop.querySelector('.lb-cancel');

  nInput.addEventListener('input', function () {
    nInput.value = nInput.value.replace(/[^A-Za-z0-9]/g, '').slice(0, 10);
    nErr.textContent = '';
  });
  function closeName() { namePop.classList.remove('show'); nInput.blur(); }
  nCancel.addEventListener('click', closeName);

  function doSubmit() {
    if (busy || !run) return;
    var name = nInput.value;
    if (!NAME_RE.test(name)) { nErr.textContent = 'Use 1-10 letters or numbers.'; return; }
    busy = true;
    nGo.disabled = true; nGo.textContent = 'SENDING…'; nErr.textContent = '';
    var r = run;
    submitScore(r.song.id, name, r.score, r.acc).then(function (updated) {
      busy = false; nGo.disabled = false; nGo.textContent = 'SUBMIT';
      try { localStorage.setItem(LS_NAME, name); } catch (e) {  }
      if (updated) { try { localStorage.setItem(LS_MINE + r.song.id, JSON.stringify({ name: name, score: r.score })); } catch (e) {  } }
      r.sent = true;
      if (run === r) { submitBtn.innerHTML = 'SUBMITTED ' + Icon.svg('check'); submitBtn.disabled = true; }
      closeName();
      openBoard(r.song, updated ? '' : 'Your higher score from this device is already on the board.');
    }).catch(function (e) {
      busy = false; nGo.disabled = false; nGo.textContent = 'SUBMIT';
      nErr.textContent = (e && e.status)
        ? "Couldn't send (" + e.status + "): " + String(e.message).slice(0, 60)
        : "Couldn't send. Check your connection and try again.";
    });
  }
  nGo.addEventListener('click', doSubmit);
  nInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); doSubmit(); } });

  function openName() {
    if (!run || run.sent) return;
    if (!configured) { openBoard(run.song); return; }
    nSong.textContent = run.song.title || run.song.id || '';
    nScore.textContent = run.score.toLocaleString('en-US');
    var saved = '';
    try { saved = localStorage.getItem(LS_NAME) || ''; } catch (e) {  }
    nInput.value = NAME_RE.test(saved) ? saved : '';
    nErr.textContent = '';
    namePop.classList.add('show');
    setTimeout(function () { try { nInput.focus(); nInput.select(); } catch (e) {  } }, 60);
  }

  var submitBtn = el('button', '');
  submitBtn.id = 'lb-submit';
  submitBtn.type = 'button';
  submitBtn.innerHTML = 'SUBMIT TO<br>LEADERBOARD';
  submitBtn.addEventListener('click', function (e) { e.stopPropagation(); openName(); });
  var resultsEl = document.getElementById('results');
  var gradeRow = resultsEl && resultsEl.querySelector('.rl-grade-row');
  if (gradeRow && gradeRow.parentNode) gradeRow.parentNode.insertBefore(submitBtn, gradeRow.nextSibling);
  else if (resultsEl) resultsEl.appendChild(submitBtn);

  function addConfirmButton() {
    var box = document.querySelector('#confirm-play .cp-box');
    if (!box) return false;
    if (box.querySelector('.cp-lb')) return true;
    var b = el('button', 'cp-hs cp-lb');
    b.type = 'button';
    b.textContent = 'LEADERBOARD';
    var hs = box.querySelector('.cp-hs');
    if (hs && hs.parentNode) hs.parentNode.insertBefore(b, hs.nextSibling); else box.appendChild(b);
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      var s = (typeof confirmSong !== 'undefined') ? confirmSong : null;
      if (s) openBoard(s);
    });
    return true;
  }
  if (!addConfirmButton()) document.addEventListener('DOMContentLoaded', addConfirmButton);

  document.addEventListener('keydown', function (e) {
    var inName = namePop.classList.contains('show'), inBoard = lbPop.classList.contains('show');
    if (!inName && !inBoard) return;
    e.stopPropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      if (inBoard) closeBoard(); else closeName();
    }
  }, true);

  function claimGifts() {
    if (!configured || !loadSession()) return Promise.resolve({ points: 0, messages: [] });
    return getToken().then(function (token) {
      var h = { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token };
      return req(API + '/rest/v1/rpc/claim_gifts', { method: 'POST', headers: h, body: '{}' });
    }).then(function (r) {
      if (typeof r === 'number') return { points: r, messages: [] };
      if (r && typeof r.points === 'number') return { points: r.points, messages: r.messages || [] };
      return { points: 0, messages: [] };
    }).catch(function () { return { points: 0, messages: [] }; });
  }

  window.Leaderboard = {
    claimGifts: claimGifts,
    onResults: function (song, score, acc) {
      var ok = !!(song && song.id && score > 0);
      run = ok ? { song: song, score: Math.round(score), acc: Math.round((acc || 0) * 10000) / 100, sent: false } : null;
      submitBtn.innerHTML = 'SUBMIT TO<br>LEADERBOARD';
      submitBtn.disabled = false;
      submitBtn.classList.remove('on');
      if (ok) checkOpen().then(function (open) {
        if (open && run && run.song === song) submitBtn.classList.add('on');
      });
    }
  };
})();