// Applies the saved colour theme before first paint (external file so the CSP needs no 'unsafe-inline').
(function () {
  try {
    var t = localStorage.getItem('ghcert:theme');
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
  } catch (e) { /* storage unavailable */ }
})();
