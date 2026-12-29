(function () {
  var root = document.documentElement;
  var themeBtn = document.getElementById('theme');
  var toggle = document.getElementById('toggle');
  var menu = document.getElementById('menu');

  function paintTheme() {
    var dark = root.classList.contains('dark');
    themeBtn.querySelector('use').setAttribute('href', dark ? '#i-sun' : '#i-moon');
    themeBtn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    document.querySelector('meta[name="theme-color"]').setAttribute('content', dark ? '#071715' : '#eaf4f1');
  }
  themeBtn.addEventListener('click', function () {
    var dark = root.classList.toggle('dark');
    try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch (e) { }
    paintTheme();
  });
  paintTheme();

  function setMenu(open) {
    menu.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    toggle.querySelector('use').setAttribute('href', open ? '#i-close' : '#i-menu');
  }
  toggle.addEventListener('click', function () { setMenu(!menu.classList.contains('open')); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  // Highlight the nav link for the section in view
  var links = [].slice.call(menu.querySelectorAll('a'));
  var targets = links.map(function (a) { return document.querySelector(a.getAttribute('href')); });
  function spy() {
    var mid = window.innerHeight * .4, current = -1;
    targets.forEach(function (el, i) { if (el && el.getBoundingClientRect().top <= mid) current = i; });
    links.forEach(function (a, i) {
      a.classList.toggle('on', i === current);
      if (i === current) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', spy, { passive: true });
  spy();

  document.getElementById('year').textContent = new Date().getFullYear();
})();
