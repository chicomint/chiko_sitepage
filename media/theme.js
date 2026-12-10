(() => {
  const storageKey = 'chiko-theme';
  let picker;

  function applyTheme(value) {
    const theme = value === 'light' || value === 'dark' ? value : 'system';
    document.documentElement.style.colorScheme = theme === 'system' ? 'light dark' : theme;
    if (picker) picker.value = theme;
  }

  function savedTheme() {
    try {
      return localStorage.getItem(storageKey);
    } catch {
      return null;
    }
  }

  applyTheme(savedTheme());

  document.addEventListener('DOMContentLoaded', () => {
    picker = document.querySelector('.theme_picker');
    if (!picker) return;

    applyTheme(savedTheme());
    picker.hidden = false;
    picker.addEventListener('change', () => {
      applyTheme(picker.value);
      try {
        localStorage.setItem(storageKey, picker.value);
      } catch {
        // The selected theme still applies when storage is unavailable.
      }
    });
  });

  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) applyTheme(savedTheme());
  });
})();
