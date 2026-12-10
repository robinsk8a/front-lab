/* Preview width toggle on build pages. */
(function () {
  var stage = document.querySelector('.viewer__stage');
  var buttons = document.querySelectorAll('.viewer__sizes [data-size]');
  if (!stage) return;
  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      stage.style.setProperty('--frame-w', btn.dataset.size);
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
    });
  });
})();
