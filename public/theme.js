// Apply theme before React mounts to avoid a flash of the wrong theme.
(function () {
  try {
    var stored = localStorage.getItem('theme')
    var theme =
      stored === 'light' || stored === 'dark'
        ? stored
        : window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light'
    document.documentElement.dataset.theme = theme
  } catch (_) {
    // localStorage unavailable — fall through to default light theme
  }
})()
