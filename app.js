/* CHAmp-Lite, part 2: the screen switcher.
 * Small helpers every screen uses: switch screens, show a short message, escape text.
 * Each screen lives in its own part (home.js, and later cows.js, records.js, ...) and registers
 * itself here by name. */
(function(){
  'use strict';
  var root = document.getElementById('app');
  var toastEl = null, toastTimer = null;

  Lite.screens = {};
  Lite.register = function(name, fn){ Lite.screens[name] = fn; };
  var showCount = 0;   // goes up on every screen change, so a slow extra never pops up after you've moved on
  // the screen name under "Farnan Cattle Company" (CHAmp's style)
  Lite.setSubtitle = function(text){
    var el = document.getElementById('liteSubtitle');
    if(el){ el.textContent = text || ''; el.style.display = text ? 'block' : 'none'; }
  };
  // ---------- wide screen (a computer): home stays on the left, every other screen opens on the right, like CHAmp ----------
  var WIDE_QUERY = 'screen and (min-width:1100px) and (hover:hover) and (pointer:fine)';
  Lite.isWide = function(){ return !!(window.matchMedia && window.matchMedia(WIDE_QUERY).matches); };
  var left = null, pane = null;
  var PLACEHOLDER = '<p style="text-align:center;font:16px Arial,sans-serif;color:#44627F;margin:46px 0 0;">Pick a tile or enter a cow number on the left.</p>';
  function ensureWide(){
    if(left && left.isConnected) return;
    root.innerHTML = '';
    left = document.createElement('div'); left.id = 'liteLeft';
    pane = document.createElement('div'); pane.id = 'litePane';
    root.appendChild(left); root.appendChild(pane);
  }
  // Utilities and Farm Operations are menus: on a computer their buttons take over the left side, and what you pick opens on the right
  var MENUS = { utilities: true, farmOps: true };
  var menuBox = null;
  function closeMenu(){
    if(menuBox){ menuBox.remove(); menuBox = null; }
    var h = left && left.querySelector('#liteHome'); if(h) h.style.display = '';
    document.body.classList.remove('lite-menu-open');
  }

  // ---------- Home / Close buttons at the top AND bottom of every screen and pop-up, all the same blue button as the one in Settings ----------
  var NAVCLS = 'btn btn-profile-nav btn-full btn-navbar';
  function navLabel(b){ return (b.textContent || '').replace(/[^A-Za-z]/g, '').toLowerCase(); }
  function navStyle(b){ b.className = NAVCLS; ['background','color','border-color'].forEach(function(p){ b.style.removeProperty(p); }); }
  function navModal(m){
    var closes = Array.prototype.filter.call(m.querySelectorAll('button'), function(b){ return navLabel(b) === 'close' && !b.getAttribute('data-navtop'); });
    if(!closes.length) return;
    closes.forEach(navStyle);
    var bottom = closes[closes.length - 1];
    var top = document.createElement('button');
    top.type = 'button'; top.className = NAVCLS; top.setAttribute('data-navtop', '1');
    top.style.marginBottom = '12px'; top.textContent = 'Close';
    top.addEventListener('click', function(){ bottom.click(); });
    m.insertBefore(top, m.firstChild);
    // a window whose title is a solid banner (wide Mac layout): the top Close goes just under the banner, not on top of it.
    // Checked a moment later, once the window is on the page and its colors can be read.
    setTimeout(function(){
      var tt = m.querySelector('.modal-title');
      if(!tt || tt.parentNode !== m || !m.contains(top) || !document.body.contains(m)) return;
      var bg = getComputedStyle(tt).backgroundColor;
      if(bg && bg !== 'transparent' && bg !== 'rgba(0, 0, 0, 0)'){ top.style.margin = '12px 0'; m.insertBefore(top, tt.nextSibling); }
    }, 0);
  }
  function navScreen(into){
    var btns = Array.prototype.slice.call(into.querySelectorAll('button'));
    var old = into.querySelector('[data-navbottom]');
    var homes = btns.filter(function(b){ return navLabel(b) === 'home' && !b.getAttribute('data-navbottom') && !b.querySelector('.sq-ic'); });
    var top = homes[0];
    if(!top || !top.offsetParent){ if(old) old.remove(); return; }
    if(top.className.indexOf('btn-navbar') < 0){ navStyle(top); }
    // the old square Home tile at the bottom of Utilities is replaced by the standard bottom button
    btns.forEach(function(b){ if(b.querySelector('.sq-ic') && navLabel(b) === 'home') b.style.setProperty('display', 'none', 'important'); });
    var parent = top.closest('.view') || top.parentNode;
    if(!old){
      old = document.createElement('button');
      old.type = 'button'; old.className = NAVCLS; old.setAttribute('data-navbottom', '1');
      old.style.marginTop = '16px'; old.textContent = top.textContent;
      old.addEventListener('click', function(){ top.click(); });
    }
    if(old.parentNode !== parent || parent.lastElementChild !== old) parent.appendChild(old);
  }
  function watchNav(into){
    if(into._navObs) return;
    var busy = false, pending = false;
    function run(){ pending = false; busy = true; try{ navScreen(into); }catch(e){} setTimeout(function(){ busy = false; }, 0); }
    into._navObs = new MutationObserver(function(){ if(busy || pending) return; pending = true; (window.requestAnimationFrame || setTimeout)(run); });
    into._navObs.observe(into, { childList: true, subtree: true });
  }
  function renderInto(name, args, into){
    var fn = Lite.screens[name];
    var extra = fn ? null : extraFor(name);
    if(!fn && !extra){ Lite.toast('That screen is not built yet'); return; }
    var mine = ++showCount;
    into.innerHTML = '';
    watchNav(into);
    Lite.setSubtitle('');
    window.scrollTo(0, 0);
    if(fn){ fn(into, args || {}); return; }
    waiting('Loading…', false, null, null, into);
    Lite.loadExtra(extra).then(function(){
      if(mine === showCount && Lite.screens[name]) Lite.show(name, args);
    }).catch(function(){
      if(mine === showCount) waiting('This part is not on your phone yet, and it could not be loaded. Check your signal.', true, name, args, into);
    });
  }
  Lite.show = function(name, args){
    var wide = Lite.isWide();
    document.body.classList.toggle('lite-wide', wide);
    document.body.classList.toggle('lite-white', !wide);
    if(!wide){
      if(left){ left = pane = menuBox = null; root.innerHTML = ''; document.body.classList.remove('lite-menu-open'); }
      return renderInto(name, args, root);
    }
    ensureWide();
    if(!left.querySelector('#liteHome') && Lite.screens.home) renderInto('home', {}, left);
    else if(Lite.homeRefresh) Lite.homeRefresh();
    if(MENUS[name]){
      closeMenu();
      var h = left.querySelector('#liteHome'); if(h) h.style.display = 'none';
      menuBox = document.createElement('div'); menuBox.id = 'liteMenu';
      left.appendChild(menuBox);
      document.body.classList.add('lite-menu-open');
      pane.innerHTML = '<p style="text-align:center;font:16px Arial,sans-serif;color:#44627F;margin:46px 0 0;">Pick a button on the left.</p>';
      left.scrollTop = 0;
      return renderInto(name, args, menuBox);
    }
    if(name === 'home') closeMenu();
    if(name === 'home'){ showCount++; pane.innerHTML = PLACEHOLDER; Lite.setSubtitle(''); window.scrollTo(0, 0); return; }
    renderInto(name, args, pane);
  };
  if(window.matchMedia){
    var mq = window.matchMedia(WIDE_QUERY);
    var onMode = function(){ if(Lite.screens.home) Lite.show('home'); };
    if(mq.addEventListener) mq.addEventListener('change', onMode); else if(mq.addListener) mq.addListener(onMode);
  }
  document.body.classList.toggle('lite-wide', Lite.isWide());
  // on a computer, clicking the left side closes any pop-up that is open on the right
  root.addEventListener('click', function(e){
    if(!left || !left.contains(e.target)) return;
    while(document.querySelector('.modal-backdrop')) Lite.closeModal();
  }, true);
  // on a computer (wide or narrow window), the keyboard drives the keypad (digits, Enter = Go, Backspace; Esc closes the pop-up or goes back to the pick-a-tile screen)
  document.addEventListener('keydown', function(e){
    if(e.ctrlKey || e.metaKey || e.altKey) return;
    var a = document.activeElement, tag = a && a.tagName;
    if(tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (a && a.isContentEditable)) return;
    if(e.key === 'Escape'){
      if(document.querySelector('.modal-backdrop')) Lite.closeModal(); else if(left) Lite.show('home');
      return;
    }
    if(document.querySelector('.modal-backdrop') || document.querySelector('.vlt, #cbOverlay')) return;
    // digits and Backspace work from anywhere (a button you just clicked on the right keeps focus); Enter stays with the keypad only when focus is on the page or the left side, so it never steals Enter from a focused button
    var focusOnPad = !(a && a !== document.body && !(left && left.contains(a)));
    var pad = document.getElementById('litePad');
    if(!pad || !pad.offsetParent) return;
    var btn = null;
    if(/^[0-9]$/.test(e.key)) btn = pad.querySelector('.lite-digit[data-digit="' + e.key + '"]');
    else if(e.key === 'Enter' && focusOnPad) btn = document.getElementById('liteGo');
    else if(e.key === 'Backspace') btn = document.getElementById('liteBack');
    if(btn){ e.preventDefault(); btn.click(); }
  });
  function waiting(message, retry, name, args, into){
    into = into || root;
    var box = 'display:block;width:100%;box-sizing:border-box;background:#fff;border:2px solid #2E88C4;border-radius:10px;padding:13px;margin-bottom:14px;font:700 14px Arial,sans-serif;text-transform:uppercase;color:#2B2620;cursor:pointer;';
    into.innerHTML = '<button type="button" id="liteWaitHome" style="' + box + '">\ud83c\udfe0 Home</button>' +
      '<p style="text-align:center;font-size:15px;color:#2B2620;">' + Lite.escapeHtml(message) + '</p>' +
      (retry ? '<button type="button" id="liteWaitRetry" style="' + box + '">Try Again</button>' : '');
    document.getElementById('liteWaitHome').addEventListener('click', function(){ Lite.show('home'); });
    if(retry) document.getElementById('liteWaitRetry').addEventListener('click', function(){ Lite.show(name, args); });
  }

  // ---------- extras: parts that load only when needed (the list is in index.html) ----------
  var EXTRA_WAIT_MS = 20000;
  var extraLoads = {};
  function extras(){ return window.LITE_EXTRAS || {}; }
  function extraFor(screen){
    return Object.keys(extras()).filter(function(k){ return extras()[k].screens.indexOf(screen) !== -1; })[0] || null;
  }
  Lite.loadExtra = function(key){
    if(extraLoads[key]) return extraLoads[key];
    extraLoads[key] = new Promise(function(resolve, reject){
      var tag = document.createElement('script');
      var done = false;
      function fail(){
        if(done) return; done = true;
        clearTimeout(timer); tag.remove(); delete extraLoads[key]; reject(new Error('could not load ' + key));
      }
      var timer = setTimeout(fail, EXTRA_WAIT_MS);
      tag.src = extras()[key].file;
      tag.onload = function(){ if(done) return; done = true; clearTimeout(timer); resolve(); };
      tag.onerror = fail;
      document.body.appendChild(tag);
    });
    return extraLoads[key];
  };
  // After the home screen is up: quietly save each extra on the phone, one at a time, without running it,
  // so it opens with no signal. Its list of data is refreshed too. Same saved-parts store as sw.js.
  var savingStarted = false;
  Lite.saveExtras = async function(){
    if(savingStarted) return;
    savingStarted = true;
    var keys = Object.keys(extras());
    for(var i = 0; i < keys.length; i++){
      var extra = extras()[keys[i]];
      // a computer-only part (the Register) is not downloaded in the background on a phone
      if(extra.wideOnly && !(window.innerWidth >= 1000 && window.matchMedia && window.matchMedia('(hover:hover) and (pointer:fine)').matches)) continue;
      try{
        if(window.caches){
          var store = await caches.open('champlite-parts-v1');
          if(!(await store.match(extra.file))) await store.add(extra.file);
        }
        if(extra.data) await Lite.load(extra.data);
      }catch(e){ savingStarted = false; }   // no signal: try again next time the home screen loads
    }
  };

  Lite.escapeHtml = function(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(ch){
      return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch];
    });
  };

  // Same cow-number order as CHAmp: by first character, then ascending (369, 3001, 3102).
  Lite.cowNumCmp = function(a, b){
    var x = String(a == null ? '' : a).toUpperCase(), y = String(b == null ? '' : b).toUpperCase();
    var fx = x.charAt(0), fy = y.charAt(0);
    if(fx !== fy) return fx < fy ? -1 : 1;
    return x.localeCompare(y, undefined, { numeric: true });
  };

  Lite.toast = function(msg){
    if(!toastEl){
      toastEl = document.createElement('div');
      toastEl.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);max-width:86%;background:#0C5A8E;color:#fff;border:2px solid #fff;border-radius:12px;padding:10px 16px;font-family:Arial,sans-serif;font-size:14px;text-align:center;z-index:50;display:none;';
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.style.display = 'block';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ toastEl.style.display = 'none'; }, 2600);
  };

  // Pop-up box used by the forms (same look as CHAmp's pop-ups; the style rules come with cows.js).
  // Pop-ups stack like CHAmp's: a form opened from the Calf Record sits on top of it, and closing it shows the Calf Record again.
  var modalStack = [];
  Lite.closeModal = function(){ var top = modalStack.pop(); if(top) top.remove(); if(Lite.homeRefresh) Lite.homeRefresh(); };
  Lite.openModal = function(html){
    var backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = '<div class="modal">' + html + '</div>';
    backdrop.addEventListener('click', function(e){ if(e.target === backdrop && modalStack[modalStack.length - 1] === backdrop) Lite.closeModal(); });
    document.body.appendChild(backdrop);
    modalStack.push(backdrop);
    navModal(backdrop.querySelector('.modal'));
    return backdrop.querySelector('.modal');
  };

  // Coming back to the app after leaving it (swipe away, another app, locked phone): start fresh at Home
  // with new numbers, like the old CHAmp did, instead of the phone handing back the old screen.
  var leftAt = 0;
  document.addEventListener('visibilitychange', function(){
    if(document.visibilityState === 'hidden'){ leftAt = Date.now(); return; }
    if(leftAt && Date.now() - leftAt > 1500){ leftAt = 0; location.reload(); }
    else leftAt = 0;
  });
})();
