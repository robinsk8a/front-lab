// Sign-up form: front-end only (no network). Validates, then shows a confirmation.
(() => {
  const form = document.getElementById('signup');
  if (!form) return;
  const status = form.querySelector('.signup__status');

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    status.textContent = '';

    const fields = [...form.querySelectorAll('input[required]')];
    let firstInvalid = null;
    for (const input of fields) {
      const ok = input.value.trim() !== '' && input.checkValidity();
      input.setAttribute('aria-invalid', String(!ok));
      if (!ok && !firstInvalid) firstInvalid = input;
    }

    if (firstInvalid) {
      status.textContent = 'All three fields, please. Even spies fill in forms.';
      firstInvalid.focus();
      return;
    }

    const name = form.elements.name.value.trim();
    const ref = form.elements.ref.value.trim();
    status.textContent = `Invitation requested, ${name}. ${ref} will be informed. Expect a reply within two working days.`;
    form.reset();
  });
})();
