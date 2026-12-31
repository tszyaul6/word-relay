(() => {
  const app = document.querySelector('#app');
  const brand = document.querySelector('#brand');
  const game = createGameLibrary(CARDS, LIBRARY_VERSION);
  const sessionKey = 'word-relay-' + LIBRARY_VERSION;
  const clueKey = sessionKey + '-clue';
  const landscape = window.matchMedia('(orientation: landscape)');
  const viewport = window.visualViewport;
  function fitViewport() {
    const height = viewport?.scale === 1 ? viewport.height : window.innerHeight;
    document.documentElement.style.setProperty('--viewport-height', Math.floor(height) + 'px');
    document.documentElement.classList.toggle('short-viewport', height <= 480);
  }
  fitViewport();
  window.addEventListener('resize', fitViewport);
  window.addEventListener('pageshow', fitViewport);
  viewport?.addEventListener('resize', fitViewport);
  const routes = { home: '#/', clue: '#/clue', share: '#/room', scan: '#/join', ready: '#/ready', board: '#/cards' };
  let deal = null;
  let visible = false;
  let unlocked = false;
  let revealAt = 0;
  let clueDigits = null;
  let clueVisible = true;
  let timer;
  let lastPlayTap = null;
  let lastHeaderTap = null;
  let stream;
  let frame;
  let view = '';
  let scanGeneration = 0;

  const icons = {
    create: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 7v10M7 12h10"/>',
    join: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M7 12h10"/><circle cx="12" cy="12" r="3"/>',
    clue: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 8h.01M12 12h.01M16 16h.01" stroke-width="3"/>',
    reset: '<path d="M4 11a8 8 0 1 1 2 6m-2-6V5m0 6h6"/>'
  };

  function save() {
    try {
      if (deal) sessionStorage.setItem(sessionKey, JSON.stringify({ deal, unlocked, visible, revealAt }));
      else sessionStorage.removeItem(sessionKey);
    } catch { /* Storage is optional for local files. */ }
  }

  function stopCamera() {
    scanGeneration++;
    cancelAnimationFrame(frame);
    stream?.getTracks().forEach(track => track.stop());
    stream = null;
  }

  function render(name, content) {
    stopCamera();
    clearTimeout(timer);
    lastPlayTap = null;
    lastHeaderTap = null;
    view = name;
    document.body.dataset.view = name;
    document.body.classList.toggle('playing', name === 'board' || name === 'clue');
    app.innerHTML = content;
    brand.disabled = !['home', 'clue'].includes(name);
    app.focus({ preventScroll: true });
  }

  const backButton = `<button class="control white back" id="back" type="button" lang="en" aria-label="Back">
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M5 12h14M11 6l-6 6 6 6"/>
    </svg>
  </button>`;

  const dealKey = room => room && `${room.series}:${room.round}:${room.role}`;

  function navigate(page, { replace = false, next = null } = {}) {
    const hash = routes[page];
    if (location.hash !== hash || (history.state?.next ?? null) !== next) {
      if (replace || location.hash === hash) history.replaceState({ next }, '', hash);
      else history.pushState({ next }, '', hash);
    }
    showRoute();
  }

  function showRoute() {
    switch (location.hash) {
      case routes.home: home(); return;
      case routes.clue: clue(); return;
      case routes.scan: {
        const next = history.state?.next;
        if (!next) { scanner(); return; }
        if (deal?.role === 'host' && dealKey(deal) === next && unlocked) { scanner(deal); return; }
        break;
      }
      case routes.share:
        if (deal?.role === 'host') { showHost(); return; }
        break;
      case routes.ready:
        if (deal?.role === 'joiner') { ready(); return; }
        break;
      case routes.board:
        if (deal && unlocked) { board(); return; }
        if (deal && revealAt) { countdown(); return; }
        break;
    }
    navigate(roomPage(), { replace: true });
  }

  function roomPage() {
    if (!deal) return 'home';
    if (unlocked || revealAt) return 'board';
    return deal.role === 'host' ? 'share' : 'ready';
  }

  function setDeal(next) {
    deal = next;
    unlocked = false;
    visible = false;
    revealAt = 0;
    save();
  }

  const bilingual = (zh, en) => `<span class="localized"><span>${zh}</span><span lang="en">${en}</span></span>`;

  function stableLabel(labels, active = 0) {
    const sizes = labels.map(label => `<span class="label-sizer" aria-hidden="true">${bilingual(...label)}</span>`).join('');
    return `<span class="stable-label">${bilingual(...labels[active])}${sizes}</span>`;
  }

  const action = (name, zh, en) => `
    <button class="control action" id="${name}" type="button">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">${icons[name]}</svg>
      ${bilingual(zh, en)}
      <span class="arrow" aria-hidden="true">→</span>
    </button>`;

  function home() {
    const commit = SOURCE_REVISION
      ? ` · <a href="https://github.com/tszyaul6/word-relay/commit/${SOURCE_REVISION}" target="_blank" rel="noopener">${SOURCE_REVISION.slice(0, 7)}</a>`
      : '';
    render('home', `<section class="home"><div class="home-start">
      <div class="home-heading">
        <div><h1>密語接力</h1><p class="subtitle" lang="en">Word Relay</p></div>
      </div>
      <div class="actions">
      ${action('create', '建立房間', 'Create a room')}
      ${action('join', '加入房間', 'Join a room')}
      ${action('clue', '抽取提示密碼', 'Draw clue code')}
      ${action('reset', '清除遊戲記錄', 'Reset game history')}
      </div>
      </div>
      <div class="art" aria-hidden="true">
        <span class="orbit"></span><span class="orbit"></span><span class="orbit"></span>
        <span class="spark one">✦</span><span class="spark two">✧</span>
        <div class="art-board"><div class="art-top"><span></span><i></i></div>
          <div class="art-keys"><b>1</b><b>2</b><b>3</b><b>4</b></div>
        </div>
      </div></section>
      <footer class="home-credit" lang="en">Made by <a href="https://github.com/tszyaul6" target="_blank" rel="noopener">@tszyaul6</a>${commit}</footer>`);
    app.querySelector('.home-heading').prepend(brand.querySelector('.brand-mark').cloneNode(true));
    listen('create', () => {
      const series = [...crypto.getRandomValues(new Uint8Array(8))].map(n => n.toString(16).padStart(2, '0')).join('');
      setDeal(game.create(series));
      navigate('share');
    });
    listen('join', () => navigate('scan'));
    listen('clue', () => {
      clueDigits = null;
      clueVisible = true;
      navigate('clue');
    });
    confirmButton('reset', ['確認清除？', 'Confirm reset?'], () => setDeal(null), ['已清除！', 'Cleared!']);
  }

  function listen(id, callback) { document.getElementById(id).addEventListener('click', callback); }

  function confirmButton(id, prompt, action, success) {
    const initialLabel = document.querySelector(`#${id} .localized`);
    const original = [initialLabel.firstElementChild.textContent, initialLabel.lastElementChild.textContent];
    initialLabel.outerHTML = stableLabel(success ? [original, prompt, success] : [original, prompt]);
    const label = document.querySelector(`#${id} .stable-label > .localized`);
    label.setAttribute('aria-live', 'polite');
    const setLabel = ([zh, en]) => {
      label.firstElementChild.textContent = zh;
      label.lastElementChild.textContent = en;
    };
    let deadline = 0;
    let showingSuccess = false;
    const restore = () => {
      deadline = 0;
      showingSuccess = false;
      setLabel(original);
    };
    listen(id, () => {
      if (showingSuccess) return;
      const now = Date.now();
      clearTimeout(timer);
      if (now < deadline) {
        action();
        if (success) {
          showingSuccess = true;
          setLabel(success);
          timer = setTimeout(restore, 1300);
        } else {
          restore();
        }
        return;
      }
      deadline = now + 3000;
      setLabel(prompt);
      timer = setTimeout(restore, 3000);
    });
  }

  function showClue() {
    clueDigits ??= game.clue();
    const digits = document.querySelector('#digits');
    if (clueVisible) {
      digits.removeAttribute('aria-label');
      digits.innerHTML = clueDigits.map(digit => `<strong data-slot="${digit}">${digit}</strong>`).join('');
    } else {
      digits.setAttribute('aria-label', '提示密碼已隱藏 / Clue code hidden');
      const mask = '<strong aria-hidden="true">•</strong>';
      digits.innerHTML = mask.repeat(3);
    }
    document.querySelector('#clue-visibility').innerHTML = stableLabel(
      [['隱藏密碼', 'Hide code'], ['顯示密碼', 'Reveal code']], clueVisible ? 0 : 1
    );
    try {
      sessionStorage.setItem(clueKey, JSON.stringify({ digits: clueDigits, visible: clueVisible }));
    } catch { /* Storage is optional for local files. */ }
  }

  function toggleClue() {
    clueVisible = !clueVisible;
    showClue();
  }

  function clue() {
    render('clue', `<section class="screen clue-screen">
      <div class="screen-head"><h1>${bilingual('提示密碼', 'Clue code')}</h1></div>
      <p>${bilingual('請依照畫面上的編號順序給提示。', 'Give clues for these slots in order.')}</p>
      <div id="digits" class="digits" role="status"></div>
      <div class="row split-controls clue-controls">
        <button class="control white" id="clue-visibility"></button>
        <button class="control primary" id="draw">${bilingual('再抽一次', 'Draw again')}</button>
      </div>
      ${backButton}
    </section>`);
    showClue();
    confirmButton('draw', ['確認重抽？', 'Confirm redraw?'], () => {
      clueDigits = game.clue();
      showClue();
    });
    listen('clue-visibility', toggleClue);
    listen('back', () => navigate('home'));
  }

  function showHost() {
    render('share', `<section class="screen setup-screen">
      <div class="setup-heading">
        <div class="screen-head"><h1>${bilingual('房間 QR 碼', 'Room QR')}</h1></div>
        ${deal.reset ? `<div class="setup-reshuffled">${bilingual('牌庫已重新洗牌。', 'The deck has been reshuffled.')}</div>` : ''}
      </div>
      <div class="setup-preview">
        <canvas class="qr" id="qr" role="img" aria-label="房間 QR 碼 / Room QR code"></canvas>
      </div>
      <div class="setup-side">
        <div class="setup-note">
          ${bilingual('請讓對方掃描 QR 碼，再各自點選「開始」。', 'Let the other team scan the QR, then tap Start on each phone.')}
        </div>
        <div class="row split-controls">
          <button class="control white" id="download">${bilingual('儲存 QR 碼圖片', 'Save QR image')}</button>
          <button class="control primary" id="start">${bilingual('開始', 'Start')}</button>
        </div>
      </div>
      ${backButton}
    </section>`);
    const canvas = document.querySelector('#qr');
    paintQr(canvas, deal.wire);
    listen('back', () => navigate('home'));
    listen('start', startCountdown);
    listen('download', () => {
      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = 'word-relay-room.png';
      link.click();
    });
  }

  function paintQr(canvas, wire) {
    const qr = new QRCode(-1, 0); // Medium error correction.
    qr.addData(wire);
    qr.make();
    const count = qr.getModuleCount();
    const scale = 8;
    canvas.width = canvas.height = (count + 8) * scale;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#000';
    for (let row = 0; row < count; row++) {
      for (let col = 0; col < count; col++) {
        if (qr.isDark(row, col)) ctx.fillRect((col + 4) * scale, (row + 4) * scale, scale, scale);
      }
    }
  }

  function scanner(previous = null) {
    render('scan', `<section class="screen setup-screen">
      <div class="setup-heading">
        <div class="screen-head"><h1>${bilingual('掃描房間 QR 碼', 'Scan room QR')}</h1></div>
      </div>
      <div class="setup-preview">
        <div class="camera-frame">
          <video class="camera-source" id="camera" muted playsinline autoplay aria-hidden="true"></video>
          <canvas class="camera-preview" id="camera-preview" width="640" height="640"
            role="img" aria-label="相機預覽 / Camera preview"></canvas>
        </div>
      </div>
      <div class="setup-side">
        <div class="setup-note"><div id="scan-message" class="error" role="status"></div></div>
        <div class="row split-controls">
          <label class="control secondary file-label">
            ${bilingual('從照片掃描', 'Scan from photo')} <input id="photo" class="file-input" type="file" accept="image/*">
          </label>
          <button id="scan-camera" class="control primary">${stableLabel([['開啟相機', 'Open camera'], ['重試', 'Retry']])}</button>
        </div>
      </div>
      ${backButton}
    </section>`);
    const message = document.querySelector('#scan-message');
    function announce(zh, en) {
      if (message.firstElementChild?.textContent === zh && message.lastElementChild?.textContent === en) return;
      const english = document.createElement('span');
      english.lang = 'en';
      english.textContent = en;
      const chinese = document.createElement('span');
      chinese.textContent = zh;
      message.replaceChildren(chinese, english);
    }
    function accept(wire, fromPhoto = false) {
      try {
        if (deal?.role === 'joiner' && deal.wire === wire) {
          navigate(roomPage());
          return true;
        }
        const joined = game.join(wire, previous);
        setDeal(joined);
        navigate('ready');
        return true;
      } catch (error) {
        if (fromPhoto) {
          announce(error.zh ?? '無法讀取房間 QR 碼。', error.zh ? error.message : 'Could not read the room QR.');
        }
        return false;
      }
    }
    const video = document.querySelector('#camera');
    const preview = document.querySelector('#camera-preview');
    const context = preview.getContext('2d', { willReadFrequently: true });
    const cameraButton = document.querySelector('#scan-camera');
    const cameraLabel = cameraButton.querySelector('.stable-label > .localized');
    function showRetry() {
      cameraLabel.firstElementChild.textContent = '重試';
      cameraLabel.lastElementChild.textContent = 'Retry';
    }

    function closePreview() {
      stopCamera();
      video.srcObject = null;
      context.clearRect(0, 0, preview.width, preview.height);
      cameraButton.hidden = false;
      cameraButton.disabled = false;
    }

    function retryCamera(generation) {
      if (generation !== scanGeneration) return;
      closePreview();
      showRetry();
    }

    async function startCamera() {
      if (cameraButton.disabled) return;
      message.replaceChildren();
      if (!navigator.mediaDevices?.getUserMedia) {
        showRetry();
        return;
      }
      cameraButton.disabled = true;
      const generation = scanGeneration;
      try {
        const camera = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' } } });
        if (generation !== scanGeneration) {
          camera.getTracks().forEach(track => track.stop());
          return;
        }
        stream = camera;
        video.muted = true;
        video.srcObject = stream;
        await video.play();
        if (generation !== scanGeneration) return;
        cameraButton.hidden = true;
        camera.getVideoTracks()[0]?.addEventListener('ended', () => {
          retryCamera(generation);
        }, { once: true });
      } catch {
        retryCamera(generation);
        return;
      }

      let lastRead = -Infinity;
      let reading = false;
      function scan(now) {
        if (generation !== scanGeneration) return;
        try {
          const { videoWidth: width, videoHeight: height } = video;
          if (video.readyState >= 2 && width && height) {
            const size = Math.min(width, height);
            context.drawImage(video, (width - size) / 2, (height - size) / 2, size, size,
              0, 0, preview.width, preview.height);
            if (!reading && now - lastRead >= 160) {
              lastRead = now;
              reading = true;
              // Decode the exact canvas frame shown to the player.
              const image = context.getImageData(0, 0, preview.width, preview.height);
              readQr(image)
                .then(wire => { if (generation === scanGeneration && wire) accept(wire); })
                .catch(() => retryCamera(generation))
                .finally(() => { reading = false; });
            }
          }
          frame = requestAnimationFrame(scan);
        } catch {
          retryCamera(generation);
        }
      }
      frame = requestAnimationFrame(scan);
    }

    listen('back', () => navigate(previous ? 'board' : 'home'));
    listen('scan-camera', startCamera);
    document.querySelector('#photo').addEventListener('change', async event => {
      const input = event.currentTarget;
      const file = input.files[0];
      input.value = '';
      if (!file) return;
      closePreview();
      message.replaceChildren();
      const generation = scanGeneration;
      const url = URL.createObjectURL(file);
      try {
        const image = new Image();
        image.src = url;
        await image.decode();
        if (generation !== scanGeneration) return;
        const photo = document.createElement('canvas');
        const ratio = Math.min(1, 1800 / Math.max(image.naturalWidth, image.naturalHeight));
        photo.width = Math.max(1, Math.round(image.naturalWidth * ratio));
        photo.height = Math.max(1, Math.round(image.naturalHeight * ratio));
        const photoContext = photo.getContext('2d');
        photoContext.drawImage(image, 0, 0, photo.width, photo.height);
        const wire = await readQr(photoContext.getImageData(0, 0, photo.width, photo.height));
        if (generation !== scanGeneration) return;
        if (wire) accept(wire, true);
        else announce('找不到 QR 碼，請選擇完整且清晰的 QR 碼圖片。', 'No QR found. Try a clear image of the entire code.');
      } catch {
        if (generation === scanGeneration) announce('無法讀取照片，請換一張圖片。', 'Could not read that photo. Try another image.');
      } finally {
        URL.revokeObjectURL(url);
      }
    });
    startCamera();
  }

  function board() {
    render('board', `<section class="screen wide">
      <div class="screen-head"><h1>${bilingual('隊伍卡片', 'Team cards')}</h1>
        <details class="menu">
          <summary class="control white" aria-label="房間選項 / Room options">⋯</summary>
          <div class="menu-panel">
            <button class="control primary" id="next">${bilingual('下一局', 'Next game')}</button>
            <button class="control danger" id="end">${bilingual('結束遊戲', 'End game')}</button>
          </div>
        </details>
      </div>
      <div class="board" id="words"></div>
      <div class="room-controls row">
        <button class="control white" id="visibility">${stableLabel([['隱藏卡片', 'Hide cards'], ['顯示卡片', 'Reveal cards']], visible ? 0 : 1)}</button>
      </div>
    </section>`);
    const board = document.querySelector('#words');
    deal.own.forEach((index, position) => {
      const tile = document.createElement('div');
      tile.className = 'word';
      tile.dataset.slot = position + 1;
      const slot = document.createElement('span');
      slot.className = 'slot';
      slot.textContent = position + 1;
      tile.append(slot);
      const face = document.createElement('div');
      if (visible) {
        const english = document.createElement('span');
        english.lang = 'en';
        english.textContent = CARDS[index].en;
        const tokens = english.textContent.split(/[\s-]+/);
        const longestToken = Math.max(...tokens.map(token => token.length));
        english.style.setProperty('--token-length', longestToken);
        const chinese = document.createElement('strong');
        chinese.lang = 'zh-Hant';
        chinese.textContent = CARDS[index]['zh-Hant'];
        face.append(chinese, english);
      } else {
        face.className = 'mask';
        face.setAttribute('aria-label', '卡片已隱藏 / Card hidden');
        face.textContent = '•••';
      }
      tile.append(face);
      board.append(tile);
    });

    listen('visibility', () => {
      toggleCards();
      document.querySelector('#visibility').focus({ preventScroll: true });
    });
    const advance = () => {
      if (deal.role === 'joiner') {
        setDeal(game.create(deal.series, deal));
        navigate('share');
      } else {
        navigate('scan', { next: dealKey(deal) });
      }
    };
    listen('next', advance);
    listen('end', end);
  }

  function toggleCards() {
    visible = !visible;
    save();
    board();
  }

  // Safari can still smart-zoom on a double-tap over the inactive logo.
  brand.closest('.topbar').addEventListener('touchend', event => {
    if (!brand.disabled || event.touches.length || event.changedTouches.length !== 1) {
      lastHeaderTap = null;
      return;
    }
    const { clientX: x, clientY: y } = event.changedTouches[0];
    const time = event.timeStamp;
    if (lastHeaderTap && time - lastHeaderTap.time <= 400 &&
        Math.hypot(x - lastHeaderTap.x, y - lastHeaderTap.y) <= 48) {
      event.preventDefault();
      lastHeaderTap = null;
      return;
    }
    lastHeaderTap = { time, x, y };
  }, { passive: false });

  document.addEventListener('pointerdown', event => {
    const openMenu = app.querySelector('.menu[open]');
    if (openMenu && !openMenu.contains(event.target)) openMenu.open = false;
  });

  app.addEventListener('click', event => {
    if (!landscape.matches || event.detail === 0 || (view !== 'board' && view !== 'clue')) return;
    const tap = { time: performance.now(), x: event.clientX, y: event.clientY };
    if (lastPlayTap && tap.time - lastPlayTap.time <= 400 &&
        Math.hypot(tap.x - lastPlayTap.x, tap.y - lastPlayTap.y) <= 48) {
      lastPlayTap = null;
      if (view === 'clue') toggleClue();
      else toggleCards();
      return;
    }
    lastPlayTap = tap;
  });

  landscape.addEventListener('change', () => { lastPlayTap = null; });

  function ready() {
    render('ready', `<section class="screen ready-screen">
      <div class="screen-head"><h1>${bilingual('已加入房間', 'Room joined')}</h1></div>
      <div class="panel stack">
        <p>${bilingual('點選「開始」後，請將手機轉向自己的隊伍。', 'Tap Start, then turn the phone toward your team.')}</p>
        <div class="row"><button class="control primary" id="start">${bilingual('開始', 'Start')}</button></div>
      </div>
      ${backButton}
    </section>`);
    listen('back', () => navigate('home'));
    listen('start', startCountdown);
  }

  function startCountdown() {
    if (!unlocked && !revealAt) {
      revealAt = Date.now() + 3000;
      save();
    }
    navigate('board');
  }

  function countdown() {
    render('countdown', `<section class="screen countdown-screen">
      <h1>${bilingual('準備開牌', 'Get ready')}</h1>
      <div class="countdown-dial">
        <div class="countdown-circle">
          <span id="countdown" role="status" aria-live="polite"></span>
        </div>
      </div>
      <p>${bilingual('請將手機轉向自己的隊伍。', 'Turn the phone toward your team.')}</p>
    </section>`);
    const counter = document.querySelector('#countdown');
    const elapsed = Math.max(0, 3000 - (revealAt - Date.now()));
    counter.parentElement.style.setProperty('--sweep-offset', `-${elapsed}ms`);
    const tick = () => {
      const remaining = revealAt - Date.now();
      if (remaining <= 0) {
        unlocked = true;
        visible = true;
        revealAt = 0;
        save();
        board();
        return;
      }
      const digit = Math.ceil(remaining / 1000);
      counter.textContent = digit;
      timer = setTimeout(tick, remaining - (digit - 1) * 1000);
    };
    tick();
  }

  function end() {
    setDeal(null);
    navigate('home');
  }

  brand.addEventListener('click', () => navigate('home'));
  window.addEventListener('pagehide', stopCamera);
  window.addEventListener('popstate', showRoute);
  window.addEventListener('pageshow', event => { if (event.persisted) showRoute(); });
  try {
    const saved = JSON.parse(sessionStorage.getItem(sessionKey));
    if (saved?.deal) {
      deal = saved.deal;
      unlocked = saved.unlocked;
      visible = unlocked && saved.visible === true;
      revealAt = saved.revealAt ?? 0;
    }
  } catch { /* Local file storage may be unavailable. */ }
  try {
    const savedClue = JSON.parse(sessionStorage.getItem(clueKey));
    const digits = savedClue?.digits;
    if (Array.isArray(digits) && digits.length === 3 && new Set(digits).size === 3 &&
        digits.every(digit => [1, 2, 3, 4].includes(digit))) {
      clueDigits = digits;
      clueVisible = savedClue.visible !== false;
    }
  } catch { /* Storage is optional for local files. */ }
  if (location.hash) showRoute();
  else navigate(roomPage(), { replace: true });
})();
