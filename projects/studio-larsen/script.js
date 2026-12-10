(() => {
  /* ---- 1 · Open / closed status (shop time, Europe/Copenhagen) ---- */
  const HOURS = { 0: [11, 17], 1: [10, 19], 2: [10, 19], 3: [10, 19], 4: [10, 19], 5: [10, 19], 6: [10, 19] };
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const pad = (n) => String(n).padStart(2, '0');

  function shopNow() {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Copenhagen', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false,
    }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t).value;
    const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
    return { day, minutes: (Number(get('hour')) % 24) * 60 + Number(get('minute')) };
  }

  function updateStatus() {
    const title = document.getElementById('open-status');
    const sub = document.getElementById('open-sub');
    if (!title || !sub) return;
    const { day, minutes } = shopNow();
    const [open, close] = HOURS[day];
    if (minutes >= open * 60 && minutes < close * 60) {
      title.textContent = `Open now until ${pad(close)}:00`;
      sub.textContent = 'Come in. The kettle is on.';
    } else {
      const next = minutes < open * 60 ? day : (day + 1) % 7;
      const when = next === day ? 'today' : 'tomorrow';
      title.textContent = `Closed. Back ${when} at ${pad(HOURS[next][0])}:00`;
      sub.textContent = `${DAYS[next]}: ${pad(HOURS[next][0])}–${pad(HOURS[next][1])}. Our shipping never closes.`;
    }
  }
  updateStatus();

  /* ---- 3 · Gallery: buttons swap the featured shelf (Tab, Enter and Space all work) ---- */
  const featured = document.querySelector('.gallery__featured');
  const caption = document.getElementById('gal-caption');
  const thumbs = [...document.querySelectorAll('.thumb')];
  thumbs.forEach((thumb) => {
    thumb.addEventListener('click', () => {
      thumbs.forEach((t) => t.setAttribute('aria-pressed', String(t === thumb)));
      const art = thumb.querySelector('svg').cloneNode(true);
      art.removeAttribute('aria-hidden');
      art.setAttribute('role', 'img');
      art.setAttribute('aria-label', `Illustration of ${thumb.dataset.title}`);
      featured.querySelector('svg').replaceWith(art);
      caption.replaceChildren();
      const strong = document.createElement('strong');
      strong.textContent = thumb.dataset.title;
      caption.append(strong, ' ', thumb.dataset.text);
      // Announce the change to screen readers without moving focus
      featured.setAttribute('aria-live', 'polite');
    });
  });

  /* ---- 7 · Contact form: front-end only ---- */
  const form = document.getElementById('contact-form');
  if (!form) return;
  const status = form.querySelector('.form__status');
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    status.textContent = '';
    const fields = [...form.querySelectorAll('[required]')];
    let firstInvalid = null;
    fields.forEach((field) => {
      const ok = field.value.trim() !== '' && field.checkValidity();
      field.setAttribute('aria-invalid', String(!ok));
      if (!ok && !firstInvalid) firstInvalid = field;
    });
    if (firstInvalid) {
      status.textContent = 'Could you fill in all three? We want to answer properly.';
      firstInvalid.focus();
      return;
    }
    const name = form.elements.name.value.trim();
    status.textContent = `Thank you, ${name}. A real person will write back within the hour.`;
    form.reset();
  });
})();
