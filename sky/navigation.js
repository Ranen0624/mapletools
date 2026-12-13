(() => {
  if (document.body.classList.contains("trial") && window.self !== window.top) document.documentElement.classList.add('trial-framed');
  const nav = document.getElementById('main-nav');
  const toggle = document.querySelector('.menu-toggle');
  const mobile = window.matchMedia?.('(max-width:900px)');
  function show(open) {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    if (open) nav.querySelector('a').focus({preventScroll:true});
  }
  toggle.addEventListener('click', () => show(!nav.classList.contains('is-open')));
  document.addEventListener('click', e => {
    if (nav.classList.contains('is-open') && !toggle.contains(e.target)) show(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) {
      show(false);
      toggle.focus();
    }
  });
  window.addEventListener('pageshow', () => show(false));
  mobile?.addEventListener('change', () => show(false));
})();
