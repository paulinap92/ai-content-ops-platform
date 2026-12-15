document.querySelector('#open-monitor')?.addEventListener('click', () => location.assign('/site/monitor'));

if (location.pathname === '/site/monitor') {
  const tools = new Set(['events', 'noticias', 'editor', 'social', 'photos']);
  const views = {preview: 'preview', lugares: 'places', guide: 'guide', calendar: 'calendar',
    templates: 'templates', database: 'database', settings: 'home'};
  document.querySelectorAll('[data-nav-key]').forEach(button => button.addEventListener('click', () => {
    const key = button.dataset.navKey;
    location.assign(tools.has(key) ? '/?view=' + key : '/site/?view=' + (views[key] || 'home'));
  }));
}
