(function () {
  try {
    var stored = localStorage.getItem('homelab-theme');
    var theme = stored === 'light' || stored === 'dark' ? stored : 'dark';
    document.documentElement.dataset.theme = theme;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#000000' : '#f1f1f0');
  } catch (_) {
    document.documentElement.dataset.theme = 'dark';
  }
})();
