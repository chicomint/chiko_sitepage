(() => {
  const button = document.getElementById('character-voice');
  const switchButton = document.getElementById('switch-character');
  const bread = document.getElementById('teto-bread');
  const intro = button.closest('.hello_there');
  const image = button.querySelector('img');
  const player = new Audio();
  const clips = {
    miku: ['hmm-hatsune-miku.mp3', 'miku-oh-thank-you.mp3'],
    teto: ['bread-teto.mp3', 'cute-teto.mp3', 'no-more-nice-teto.mp3', 'teto-no.mp3', 'teto-wav.mp3', 'teto-yes.mp3']
  };
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const balls = createMikuBalls(document.getElementById('miku-balls'), reducedMotion);
  let character = 'miku';
  let bounce;
  let drag;

  function releaseBread() {
    if (!drag) return;
    if (bread.hasPointerCapture(drag.id)) bread.releasePointerCapture(drag.id);
    bread.style.translate = '';
    drag = null;
  }

  function feedTeto() {
    if (character !== 'teto' || intro.classList.contains('teto-fed')) return;
    image.src = 'media/event/fat_teto.png';
    image.alt = 'Teto after eating the bread';
    intro.classList.add('teto-fed');
    button.focus({ preventScroll: true });
  }

  bread.addEventListener('pointerdown', event => {
    if (drag || event.button !== 0 || !event.isPrimary) return;
    drag = { id: event.pointerId, x: event.pageX, y: event.pageY };
    bread.setPointerCapture(drag.id);
  });
  bread.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    bread.style.translate = `${event.pageX - drag.x}px ${event.pageY - drag.y}px`;
  });
  bread.addEventListener('pointerup', event => {
    if (drag?.id !== event.pointerId) return;
    const { left, right, top, bottom } = button.getBoundingClientRect();
    releaseBread();
    if (event.clientX >= left && event.clientX <= right && event.clientY >= top && event.clientY <= bottom) feedTeto();
  });
  bread.addEventListener('lostpointercapture', event => {
    if (drag?.id === event.pointerId) releaseBread();
  });
  bread.addEventListener('click', event => {
    // Keyboard and assistive technology can give the bread directly.
    if (event.detail === 0) feedTeto();
  });

  function liftImage() {
    bounce?.cancel();
    if (!reducedMotion.matches) {
      bounce = image.animate(
        [{ translate: '0 0' }, { translate: '0 -7px', offset: 0.4 }, { translate: '0 0' }],
        { duration: 220, easing: 'ease-out' }
      );
    }
  }

  switchButton.addEventListener('click', () => {
    player.pause();
    balls.clear();
    releaseBread();
    intro.classList.remove('teto-fed');
    const showTeto = character === 'miku';
    bread.hidden = !showTeto;
    character = showTeto ? 'teto' : 'miku';
    image.src = showTeto ? 'media/event/poteto_teto.jpg' : 'media/miku.gif';
    image.alt = showTeto ? 'Teto' : 'Hm?';
    button.setAttribute('aria-label', showTeto ? 'Play a random Teto voice clip' : 'Play a random Miku voice clip');
    switchButton.textContent = showTeto ? 'Show me miku!' : 'Show me teto!';
    liftImage();
  });

  button.addEventListener('click', () => {
    const voices = clips[character];
    const clip = voices[Math.floor(Math.random() * voices.length)];
    player.src = 'media/event/voice/' + character + '/' + clip;
    player.play().catch(error => {
      if (error.name !== 'AbortError') console.warn('Voice playback failed', error);
    });
    if (character === 'miku') balls.toss(image);
    liftImage();
  });
})();
