// Adapted from Snow Fall using CSS & JS by Ethan. See LICENSE.txt.
(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const particlesPerThousandPixels = 0.1;
  const fallSpeed = 1.25;
  const maxSnowflakes = 80;
  const snow = document.createElement('div');
  snow.className = 'snow-container';
  snow.setAttribute('aria-hidden', 'true');
  document.body.append(snow);

  function createSnowflake() {
    const flake = document.createElement('div');
    flake.className = 'snowflake';
    const size = Math.random() * 5 + 1;
    const duration = (Math.random() * 3 + 2) / fallSpeed;
    flake.style.width = flake.style.height = `${size}px`;
    flake.style.left = `${Math.random() * 100}%`;
    flake.style.top = `-${size}px`;
    flake.style.animationDuration = `${duration}s`;
    flake.style.animationDelay = `-${Math.random() * duration}s`;
    flake.style.setProperty('--snow-drift', Math.random() < 0.5 ? '0px' : '10vw');
    return flake;
  }

  function updateSnow() {
    snow.hidden = reducedMotion.matches || document.hidden;
    if (snow.hidden) return;

    const area = window.innerWidth * window.innerHeight;
    const count = Math.min(maxSnowflakes, Math.ceil(area * particlesPerThousandPixels / 1000));
    while (snow.childElementCount > count) snow.lastElementChild.remove();
    while (snow.childElementCount < count) snow.append(createSnowflake());
  }

  updateSnow();
  window.addEventListener('resize', updateSnow);
  document.addEventListener('visibilitychange', updateSnow);
  reducedMotion.addEventListener('change', updateSnow);
})();
