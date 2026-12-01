(() => {
  const widget = document.querySelector('.new-year-countdown');
  const days = widget.querySelector('.countdown-days');
  const remainder = widget.querySelector('.countdown-remainder');
  const twoDigits = value => String(value).padStart(2, '0');

  function update() {
    const now = new Date();
    const newYear = new Date(2027, 0, 1);
    if (now >= newYear) {
      widget.setAttribute('role', 'status');
      widget.removeAttribute('aria-label');
      widget.querySelector('.countdown-face').textContent = 'happy new year :3';
      return;
    }

    const secondsLeft = Math.ceil((newYear - now) / 1000);
    const hours = Math.floor(secondsLeft / 3600) % 24;
    const minutes = Math.floor(secondsLeft / 60) % 60;
    const seconds = secondsLeft % 60;

    days.textContent = twoDigits(Math.floor(secondsLeft / 86400)) + 'd';
    remainder.textContent = twoDigits(hours) + 'h ' + twoDigits(minutes) + 'm ' + twoDigits(seconds) + 's';
    setTimeout(update, 1000 - now.getMilliseconds());
  }

  update();
  widget.hidden = false;
})();
