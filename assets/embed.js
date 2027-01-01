/* Playable embeds. Nothing loads until someone presses play.
   <div class="embed" id="play" data-src="https://…/" data-title="Name">
     <img …><a class="embed-go" href="https://…/"><span>Tap to play</span></a>
   </div>
   Any other link with data-play starts the page's embed too. Without JavaScript every link opens the app itself.
   data-only="#id" shows just that element of the app's page; data-pad adds touch buttons (both need the same origin). */
(function () {
  const box = document.querySelector('.embed');
  if (!box) return;
  const go = box.querySelector('.embed-go');
  const small = matchMedia('(max-width:760px), (hover:none) and (pointer:coarse)');
  const root = document.documentElement;
  let frame = null, opener = null, pushed = false;

  const button = (text, onclick) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = text; b.onclick = onclick;
    return b;
  };
  const fullBtn = button('Full screen', () => setFull(!box.classList.contains('full')));
  const bar = document.createElement('div');
  bar.className = 'embed-bar';
  const name = document.createElement('b');
  name.textContent = box.dataset.title;
  const tab = document.createElement('a');
  tab.href = box.dataset.src; tab.target = '_blank'; tab.rel = 'noopener'; tab.textContent = 'New tab';
  bar.append(name, tab, fullBtn, button('Close', close));

  function setFull(on) {
    box.classList.toggle('full', on);
    root.classList.toggle('embed-lock', on);
    fullBtn.textContent = on ? 'Exit full screen' : 'Full screen';
    focusApp();
  }

  function focusApp() {
    if (!frame) return;
    frame.focus();
    try { frame.contentWindow.focus(); } catch (e) { /* another origin */ }
  }

  function open(from) {
    if (frame) { focusApp(); return; }
    opener = from;
    frame = document.createElement('iframe');
    frame.title = box.dataset.title;
    frame.allow = 'autoplay; fullscreen; gamepad; clipboard-write';
    frame.src = box.dataset.src;
    frame.addEventListener('load', () => { trim(); box.classList.remove('loading'); focusApp(); });
    box.classList.add('on', 'loading');
    box.append(bar, frame);
    if (box.dataset.pad !== undefined && matchMedia('(any-pointer:coarse)').matches) box.append(pad());
    if (small.matches) {
      setFull(true);
      try { history.pushState({ embed: 1 }, ''); pushed = true; } catch (e) { /* Back just leaves the page */ }
    } else box.scrollIntoView({ block: 'center' });
  }

  function close() {
    if (!frame) return;
    frame.remove(); frame = null;
    bar.remove();
    box.querySelector('.embed-pad')?.remove();
    setFull(false);
    box.classList.remove('on', 'loading');
    if (pushed) { pushed = false; history.back(); }
    if (opener) opener.focus({ preventScroll: true });
  }
  // Android's Back button closes the game, not the page
  addEventListener('popstate', () => { if (pushed) { pushed = false; close(); } });

  function trim() {
    if (!box.dataset.only) return;
    try {
      const doc = frame.contentDocument, keep = doc.querySelector(box.dataset.only);
      if (!keep) return;
      const css = doc.createElement('style');
      css.textContent = 'html,body{height:100%;overflow:hidden!important;background:#08080b!important}' +
        '.embed-keep{position:fixed!important;inset:0;z-index:9;max-width:none!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;background:#08080b!important}' +
        '.embed-keep canvas{max-width:min(100vw,133.33vh)!important;border-radius:0!important}';
      doc.head.append(css);
      keep.classList.add('embed-keep');
    } catch (e) { /* another origin: the app's whole page shows instead */ }
  }

  function pad() {
    const p = document.createElement('div');
    p.className = 'embed-pad';
    const keys = [['L1', 'KeyQ', 'q', 81, 'l1'], ['L2 rec', 'ShiftLeft', 'Shift', 16, 'l2'], ['R2 fx', 'Space', ' ', 32, 'r2'], ['R1', 'KeyE', 'e', 69, 'r1'],
      ['▲', 'KeyW', 'w', 87, 'up', 'Up'], ['◀', 'KeyA', 'a', 65, 'left', 'Left'], ['▶', 'KeyD', 'd', 68, 'right', 'Right'], ['▼', 'KeyS', 's', 83, 'down', 'Down'],
      ['X', 'KeyI', 'i', 73, 'x'], ['Y', 'KeyU', 'u', 85, 'y'], ['A', 'KeyK', 'k', 75, 'a'], ['B', 'KeyJ', 'j', 74, 'b'],
      ['Select', 'Tab', 'Tab', 9, 'sel'], ['Start', 'Enter', 'Enter', 13, 'start']];
    for (const [text, code, key, keyCode, area, label] of keys) {
      const b = button(text);
      b.style.gridArea = area;
      if (label) b.setAttribute('aria-label', label);
      const send = (type) => {
        try {
          const w = frame.contentWindow;
          w.dispatchEvent(new w.KeyboardEvent(type, { code, key, keyCode, which: keyCode, location: code === 'ShiftLeft' ? 1 : 0, bubbles: true, cancelable: true }));
        } catch (e) { /* closed, or another origin */ }
      };
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('down'); send('keydown'); });
      const up = () => { if (b.classList.contains('down')) { b.classList.remove('down'); send('keyup'); } };
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
      p.append(b);
    }
    return p;
  }

  for (const a of [go, ...document.querySelectorAll('a[data-play]')]) {
    if (!a) continue;
    a.addEventListener('click', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      open(a);
    });
  }
})();
