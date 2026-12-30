(() => {
  const app = document.querySelector('#app');
  const brand = document.querySelector('#brand');
  const game = createGameLibrary(CARDS, LIBRARY_VERSION);
  const sessionKey = 'word-relay-' + LIBRARY_VERSION;
  let deal = null;
  let visible = false;
  let unlocked = false;
  let timer;
  let stream;
  let frame;
  let view = '';
  let scanGeneration = 0;

  const icons = {
    create: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 7v10M7 12h10"/>',
    join: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M7 12h10"/><circle cx="12" cy="12" r="3"/>',
    clue: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 8h.01M12 12h.01M16 16h.01" stroke-width="3"/>'
  };

  function save() {
    try { sessionStorage.setItem(sessionKey, JSON.stringify({ deal, unlocked })); } catch { /* Storage is optional for local files. */ }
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
    view = name;
    app.innerHTML = content;
    brand.disabled = Boolean(deal);
    app.focus({ preventScroll: true });
  }

  const action = (name, label, translation) => `
    <button class="action" id="${name}" type="button">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">${icons[name]}</svg>
      <span><b>${label}</b><small lang="zh-Hant">${translation}</small></span>
      <span class="arrow" aria-hidden="true">→</span>
    </button>`;

  function home() {
    render('home', `<section class="home"><div>
      <h1>Word<br>Relay.</h1><p class="subtitle" lang="zh-Hant">密語接力</p>
      <div class="actions">
      ${action('create', 'Create a room', '建立房間')}
      ${action('join', 'Join a room', '加入房間')}
      ${action('clue', 'Draw clue code', '抽取提示密碼')}
      </div></div>
      <div class="art" aria-hidden="true">
        <span class="orbit"></span><span class="orbit"></span><span class="orbit"></span>
        <span class="spark one">✦</span><span class="spark two">✧</span>
        <div class="art-board"><div class="art-top"><span></span><i></i></div>
          <div class="art-keys"><b>1</b><b>2</b><b>3</b><b>4</b></div>
        </div>
      </div></section>`);
    listen('create', () => {
      const series = [...crypto.getRandomValues(new Uint8Array(8))].map(n => n.toString(16).padStart(2, '0')).join('');
      showHost(game.create(series));
    });
    listen('join', () => scanner());
    listen('clue', clue);
  }

  function listen(id, callback) { document.getElementById(id).addEventListener('click', callback); }

  function clue() {
    render('clue', `<section class="screen">
      <button class="back" id="back">← Home</button>
      <div class="screen-head"><h1>Clue code</h1></div>
      <p>Give clues for these slots in order.</p>
      <div id="digits" class="digits" aria-live="polite"></div>
      <button class="primary" id="draw">Draw again</button>
    </section>`);
    const draw = () => {
      document.querySelector('#digits').innerHTML = game.clue().map(digit => `<strong>${digit}</strong>`).join('');
    };
    draw();
    listen('draw', draw);
    listen('back', home);
  }

  function showHost(next, restore = false) {
    deal = next;
    visible = false;
    unlocked = false;
    save();
    render('share', `<section class="screen">
      <div class="screen-head"><h1>Room QR</h1></div>
      <div class="panel stack">
        <p>Let the other team scan this QR, then tap Start on each phone.</p>
        ${next.reset ? '<p>The card library has been refreshed.</p>' : ''}
        <canvas class="qr" id="qr" role="img" aria-label="Room QR code"></canvas>
        <div class="row">
          <button class="primary" id="start">Start</button>
          <button class="secondary" id="download">Save QR image</button>
        </div>
      </div>
    </section>`);
    const canvas = document.querySelector('#qr');
    paintQr(canvas, next.wire);
    listen('start', () => { board(); startCountdown(); });
    listen('download', () => {
      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = 'word-relay-room.png';
      link.click();
    });
    if (!restore) document.querySelector('#start').focus({ preventScroll: true });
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
    render('scan', `<section class="screen">
      <button class="back" id="back">← ${previous ? 'Back to cards' : 'Home'}</button>
      <div class="screen-head"><h1>Scan room QR</h1></div>
      <div class="panel stack">
        <video id="camera" class="camera" muted playsinline hidden></video>
        <div class="row">
          <button id="scan-camera" class="primary">Open camera</button>
          <label class="secondary file-label">
            Scan from photo <input id="photo" class="file-input" type="file" accept="image/*">
          </label>
        </div>
        <div id="scan-message" class="error" role="status"></div>
      </div>
    </section>`);
    const message = document.querySelector('#scan-message');
    function accept(wire) {
      try {
        const joined = game.join(wire, previous);
        if (joined !== deal) unlocked = false;
        deal = joined;
        visible = false;
        save();
        board();
        return true;
      } catch (error) {
        message.textContent = error.message;
        return false;
      }
    }
    const video = document.querySelector('#camera');
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', { willReadFrequently: true });

    async function readImage(image, width, height, limit) {
      const ratio = Math.min(1, limit / Math.max(width, height));
      canvas.width = Math.max(1, Math.round(width * ratio));
      canvas.height = Math.max(1, Math.round(height * ratio));
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      return readQr(context.getImageData(0, 0, canvas.width, canvas.height));
    }

    listen('back', () => previous ? board() : home());
    listen('scan-camera', async event => {
      if (!navigator.mediaDevices?.getUserMedia) {
        message.textContent = 'Camera access is unavailable here. Use Scan from photo.';
        return;
      }
      const button = event.currentTarget;
      button.disabled = true;
      const generation = scanGeneration;
      try {
        const camera = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' } } });
        if (generation !== scanGeneration) {
          camera.getTracks().forEach(track => track.stop());
          return;
        }
        stream = camera;
        video.srcObject = stream;
        video.hidden = false;
        await video.play();
        if (generation !== scanGeneration) return;
        let last = 0;
        async function scan(now) {
          if (generation !== scanGeneration) return;
          try {
            if (video.videoWidth && now - last >= 160) {
              last = now;
              const wire = await readImage(video, video.videoWidth, video.videoHeight, 850);
              if (generation !== scanGeneration) return;
              if (wire && accept(wire)) return;
            }
            frame = requestAnimationFrame(scan);
          } catch {
            if (generation !== scanGeneration) return;
            stopCamera();
            video.hidden = true;
            button.disabled = false;
            message.textContent = 'The camera could not read the QR. Try Scan from photo.';
          }
        }
        frame = requestAnimationFrame(scan);
      } catch {
        if (generation !== scanGeneration) return;
        stopCamera();
        video.hidden = true;
        button.disabled = false;
        message.textContent = 'Camera access is unavailable. Use Scan from photo.';
      }
    });

    document.querySelector('#photo').addEventListener('change', async event => {
      const input = event.currentTarget;
      const file = input.files[0];
      input.value = '';
      if (!file) return;
      stopCamera();
      video.hidden = true;
      document.querySelector('#scan-camera').disabled = false;
      const generation = scanGeneration;
      const url = URL.createObjectURL(file);
      try {
        const image = new Image();
        image.src = url;
        await image.decode();
        const wire = await readImage(image, image.naturalWidth, image.naturalHeight, 1800);
        if (generation !== scanGeneration || view !== 'scan') return;
        if (wire) accept(wire);
        else message.textContent = 'No QR found. Try a clear image of the entire code.';
      } catch {
        if (generation === scanGeneration) message.textContent = 'Could not read that photo. Try another image.';
      } finally {
        URL.revokeObjectURL(url);
      }
    });
  }

  function board() {
    render('board', `<section class="screen wide">
      <div class="screen-head"><h1>Team cards</h1>
        <details class="menu">
          <summary aria-label="Room options">⋯</summary>
          <div class="menu-panel">
            <button id="next">Next Game</button>
            <button id="redeal">Redeal Cards</button>
          </div>
        </details>
      </div>
      <div class="board" id="words"></div>
      <div class="room-controls row">
        <button class="primary" id="visibility">${unlocked ? (visible ? 'Hide cards' : 'Reveal cards') : 'Start'}</button>
        <span class="countdown" id="countdown" role="status" aria-live="polite"></span>
      </div>
    </section>`);
    const board = document.querySelector('#words');
    deal.own.forEach((index, position) => {
      const tile = document.createElement('div');
      tile.className = 'word';
      const slot = document.createElement('span');
      slot.className = 'slot';
      slot.textContent = position + 1;
      tile.append(slot);
      const face = document.createElement('div');
      if (visible) {
        const english = document.createElement('strong');
        english.textContent = CARDS[index].en;
        const chinese = document.createElement('span');
        chinese.lang = 'zh-Hant';
        chinese.textContent = CARDS[index]['zh-Hant'];
        face.append(english, chinese);
      } else {
        face.className = 'mask';
        face.setAttribute('aria-label', 'Card hidden');
        face.textContent = '•••';
      }
      tile.append(face);
      board.append(tile);
    });

    listen('visibility', () => {
      if (!unlocked) { startCountdown(); return; }
      visible = !visible;
      boardView();
    });
    const advance = () => {
      visible = false;
      if (deal.role === 'joiner') showHost(game.create(deal.series, deal));
      else scanner(deal);
    };
    listen('next', advance);
    listen('redeal', advance);
  }

  function boardView() {
    board();
    document.querySelector('#visibility').focus({ preventScroll: true });
  }

  function startCountdown() {
    const button = document.querySelector('#visibility');
    const counter = document.querySelector('#countdown');
    button.disabled = true;
    let remaining = 3;
    const tick = () => {
      if (remaining === 0) {
        unlocked = true;
        save();
        boardView();
        return;
      }
      counter.textContent = remaining--;
      timer = setTimeout(tick, 1000);
    };
    tick();
  }

  brand.addEventListener('click', () => { if (!deal) home(); });
  window.addEventListener('pagehide', stopCamera);
  try {
    const saved = JSON.parse(sessionStorage.getItem(sessionKey));
    if (saved?.deal) {
      deal = saved.deal;
      unlocked = saved.unlocked;
    }
  } catch { /* Local file storage may be unavailable. */ }
  if (deal && deal.role === 'host' && !unlocked) showHost(deal, true);
  else if (deal) board();
  else home();
})();
