// GitHub Pages 404 fallback: send deep links like /<repo>/gh-200/notes to the hash route /<repo>/#/gh-200/notes.
(function () {
  var meta = document.querySelector('meta[name="site-base"]');
  var base = (meta && meta.content) || '/';
  if (base.charAt(base.length - 1) !== '/') base += '/';
  var path = location.pathname;
  var rest = path.indexOf(base) === 0 ? path.slice(base.length) : path.replace(/^\//, '');
  rest = rest.replace(/\/?index\.html$/, '').replace(/\/$/, '');
  var known = /^(gh-\d{3}|about)(\/|$)/.test(rest);
  location.replace(base + (known ? '#/' + rest : ''));
})();
