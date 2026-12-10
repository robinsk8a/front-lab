(() => {
  /* Replace with the real address before launch. */
  const DESTINATION = 'Electric Sparrow Bakery, 12 Campus Row';
  const DIRECTIONS_URL = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(DESTINATION)}`;

  /* ---- Directions CTAs: open the maps app / site. Without JS they scroll to #find. ---- */
  document.querySelectorAll('[data-directions]').forEach((link) => {
    link.href = DIRECTIONS_URL;
    link.target = '_blank';
    link.rel = 'noopener';
    const hint = document.createElement('span');
    hint.className = 'sr-only';
    hint.textContent = ' (opens maps in a new tab)';
    link.append(hint);
  });

  /* ---- Nav menu (disclosure) ---- */
  const menuBtn = document.querySelector('.menu-btn');
  const menu = document.getElementById('menu');
  const setMenu = (open, returnFocus = false) => {
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    if (!open && returnFocus) menuBtn.focus();
  };
  menuBtn.addEventListener('click', () => setMenu(menu.hidden));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) setMenu(false, true);
  });

  /* ---- Countdown to Finals Fuel Night (15 Dec 2026, local time) ---- */
  const countdown = document.getElementById('countdown');
  const eventDay = new Date(2026, 11, 15);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const days = Math.round((eventDay - today) / 86400000);
  if (days > 1) countdown.textContent = `${days} days to go. Free for students, seats are limited, carbs are not.`;
  else if (days === 1) countdown.textContent = 'Tomorrow night! Seats are going. The carbs are not.';
  else if (days === 0) countdown.textContent = 'Tonight! Doors at 6 pm, first tray at 6:05.';
  else countdown.textContent = 'Finals Fuel Night has been and gone. Join the crumb list for the next one.';

  /* ---- Registration dialog ---- */
  const dialog = document.getElementById('rsvp');
  const formWrap = document.getElementById('rsvp-form-wrap');
  const done = document.getElementById('rsvp-done');
  const form = document.getElementById('rsvp-form');
  const status = form.querySelector('.form__status');

  const openDialog = () => {
    formWrap.hidden = false; done.hidden = true; status.textContent = '';
    dialog.showModal();
    form.elements.name.focus();
  };
  document.querySelectorAll('[data-open-rsvp]').forEach((b) => b.addEventListener('click', openDialog));
  dialog.querySelectorAll('[data-close-rsvp]').forEach((b) => b.addEventListener('click', () => dialog.close()));
  // Click on the backdrop closes it
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

  const validate = (fields) => {
    let first = null;
    fields.forEach((f) => {
      const ok = f.value.trim() !== '' && f.checkValidity();
      f.setAttribute('aria-invalid', String(!ok));
      if (!ok && !first) first = f;
    });
    return first;
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    status.textContent = '';
    const bad = validate([...form.querySelectorAll('[required]')]);
    if (bad) { status.textContent = 'Name and a valid email, please. We need somewhere to send the good news.'; bad.focus(); return; }
    document.getElementById('rsvp-who').textContent = form.elements.name.value.trim().split(' ')[0];
    document.getElementById('rsvp-pass').textContent = form.elements.pass.value;
    formWrap.hidden = true; done.hidden = false;
    done.querySelector('h2').setAttribute('tabindex', '-1');
    done.querySelector('h2').focus();
    form.reset();
  });

  /* ---- Newsletter ---- */
  const news = document.getElementById('news-form');
  const newsStatus = news.querySelector('.form__status');
  news.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = news.elements.email;
    const bad = validate([input]);
    if (bad) { newsStatus.textContent = 'That email looks a bit stale. Try again?'; input.focus(); return; }
    newsStatus.textContent = 'You’re on the crumb list. Check your inbox for a warm welcome.';
    news.reset();
  });
  /* ---- Bread card game: match all 6 pairs in 12 moves or fewer to win a first-time discount ---- */
  const KINDS = [
    ['loaf', 'Loaf'], ['croissant', 'Croissant'], ['cookie', 'Cookie'],
    ['roll', 'Cinnamon roll'], ['baguette', 'Baguette'], ['muffin', 'Muffin'],
  ];
  const MAX_MOVES = 12;
  const board = document.getElementById('board');
  if (board) {
    const movesEl = document.getElementById('g-moves');
    const pairsEl = document.getElementById('g-pairs');
    const say = (msg) => { document.getElementById('g-status').textContent = msg; };
    const winPanel = document.getElementById('g-win');
    const losePanel = document.getElementById('g-lose');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let first = null, locked = false, moves = 0, pairs = 0;

    const shuffle = (list) => {
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
      return list;
    };
    const update = () => { movesEl.textContent = moves; pairsEl.textContent = pairs; };
    const label = (card, state) => card.setAttribute('aria-label', `Card ${card.dataset.i}, ${state}`);
    const setFlipped = (card, on) => {
      card.classList.toggle('is-flipped', on);
      label(card, on ? card.dataset.label : 'face down');
    };

    const deal = () => {
      first = null; locked = false; moves = 0; pairs = 0;
      winPanel.hidden = true; losePanel.hidden = true;
      update();
      const deck = shuffle(KINDS.flatMap((k) => [k, k]));
      board.innerHTML = deck.map(([kind, name], i) => `
        <button type="button" class="gcard" data-kind="${kind}" data-label="${name}" data-i="${i + 1}" aria-label="Card ${i + 1}, face down">
          <span class="gcard__inner">
            <span class="gcard__face gcard__back"><svg class="ico" aria-hidden="true"><use href="#i-bolt"/></svg></span>
            <span class="gcard__face gcard__front k-${kind}"><svg class="pi" viewBox="0 0 48 48" aria-hidden="true"><use href="#p-${kind}"/></svg><span class="gcard__name">${name}</span></span>
          </span>
        </button>`).join('');
      say('New game. Twelve cards, face down.');
    };

    const finish = () => {
      if (pairs === KINDS.length) {
        locked = true; winPanel.hidden = false;
        say(`You won in ${moves} moves. Your discount code is shown below.`);
        winPanel.querySelector('h3').focus();
      } else if (moves >= MAX_MOVES) {
        locked = true; losePanel.hidden = false;
        say('Out of moves. Play again?');
        losePanel.querySelector('h3').focus();
      }
    };

    board.addEventListener('click', (e) => {
      const card = e.target.closest('.gcard');
      if (!card || locked || card.classList.contains('is-flipped') || card.classList.contains('is-matched')) return;
      setFlipped(card, true);
      if (!first) { first = card; say(`${card.dataset.label}. Find its pair.`); return; }
      moves++;
      if (first.dataset.kind === card.dataset.kind) {
        [first, card].forEach((c) => { c.classList.add('is-matched'); c.setAttribute('aria-disabled', 'true'); label(c, `${c.dataset.label}, matched`); });
        pairs++; first = null; update();
        say(`Match! ${pairs} of ${KINDS.length} pairs.`);
        finish();
      } else {
        const a = first; first = null; locked = true; update();
        say(`${card.dataset.label}. No match.`);
        setTimeout(() => { setFlipped(a, false); setFlipped(card, false); locked = false; finish(); }, reduceMotion ? 600 : 900);
      }
    });

    document.getElementById('g-reset').addEventListener('click', () => { deal(); board.querySelector('.gcard').focus(); });
    document.getElementById('g-again').addEventListener('click', () => { deal(); board.querySelector('.gcard').focus(); });
    document.getElementById('g-copy').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      try { await navigator.clipboard.writeText(document.getElementById('g-code').textContent); btn.textContent = 'Copied!'; }
      catch { btn.textContent = 'Select and copy it'; }
      setTimeout(() => { btn.textContent = 'Copy code'; }, 2000);
    });
    deal();
  }
})();
