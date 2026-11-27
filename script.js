// ---------------------------------------------------------------
// Contact form backend (Google Apps Script web app).
// Paste the Web app URL (ends in /exec) between the quotes after you deploy
// _blueprint/apps-script/Code.gs. Until then the form falls back to opening
// the visitor's email app with the message pre-filled.
// ---------------------------------------------------------------
var ENDPOINT = 'https://script.google.com/macros/s/AKfycbzWraBa3Uohs0BjVcGZ2ic63QlV5WlAkuOVe0N6MFQXhud26jWgZnb5eD2DHqd05SExtw/exec';
var FALLBACK_EMAIL = 'gridplexdigital@gmail.com';

// Footer year
var yearEl = document.getElementById('year');
if (yearEl) { yearEl.textContent = new Date().getFullYear(); }

// Mobile nav toggle
var navToggle = document.getElementById('navToggle');
var siteNav = document.getElementById('siteNav');
if (navToggle && siteNav) {
  navToggle.addEventListener('click', function () {
    var isOpen = siteNav.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  });
  siteNav.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', function () {
      siteNav.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });
}

// Scroll reveal (content is visible without JS; see .js .reveal in style.css)
var revealEls = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && revealEls.length) {
  var revealObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealEls.forEach(function (el) { revealObserver.observe(el); });
} else {
  revealEls.forEach(function (el) { el.classList.add('in-view'); });
}

// Scroll-spy: highlight the nav link for the section in view
(function () {
  if (!('IntersectionObserver' in window) || !siteNav) return;
  var navFor = {
    'work': 'work', 'about': 'about', 'approach': 'approach',
    'offerings': 'offerings', 'ladder': 'offerings', 'trust': 'offerings', 'when': 'offerings',
    'who-we-serve': 'who-we-serve', 'glossary': 'who-we-serve',
    'faq': 'faq', 'contact': 'contact'
  };
  var links = {};
  siteNav.querySelectorAll('a[href^="#"]').forEach(function (a) {
    links[a.getAttribute('href').slice(1)] = a;
  });
  var spy = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var key = navFor[entry.target.id];
      Object.keys(links).forEach(function (id) {
        links[id].classList.toggle('active', id === key);
      });
    });
  }, { rootMargin: '-40% 0px -55% 0px' });
  Object.keys(navFor).forEach(function (id) {
    var el = document.getElementById(id);
    if (el) spy.observe(el);
  });
})();

// Interactive domain graph (hero)
(function () {
  var fig = document.getElementById('domainGraph');
  var caption = document.getElementById('dgCaption');
  if (!fig || !caption) return;
  var nodes = fig.querySelectorAll('.dg-node');
  var edges = fig.querySelectorAll('.dg-edge');

  function activate(node) {
    var id = node.getAttribute('data-node');
    nodes.forEach(function (n) { n.classList.toggle('is-active', n === node); });
    edges.forEach(function (e) {
      var ends = e.getAttribute('data-nodes').split(' ');
      e.classList.toggle('is-active', ends.indexOf(id) !== -1);
    });
    caption.textContent = node.getAttribute('data-caption');
  }

  nodes.forEach(function (node) {
    node.addEventListener('mouseenter', function () { activate(node); });
    node.addEventListener('focus', function () { activate(node); });
    node.addEventListener('click', function () { activate(node); });
    node.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(node); }
    });
  });
})();

// Contact form
(function () {
  var form = document.getElementById('briefForm');
  var statusEl = document.getElementById('formStatus');
  if (!form || !statusEl) return;

  var loadedAt = Date.now();

  // Buttons and links with data-interest pre-select the dropdown
  document.querySelectorAll('[data-interest]').forEach(function (el) {
    el.addEventListener('click', function () {
      var wanted = el.getAttribute('data-interest');
      Array.prototype.forEach.call(form.interest.options, function (opt) {
        if (opt.value === wanted) { form.interest.value = wanted; }
      });
    });
  });

  function setStatus(html) { statusEl.innerHTML = html; }

  function mailtoFallback(data) {
    var subject = 'Gridplex brief: ' + (data.name || '');
    var body =
      'Name: ' + data.name + '\n' +
      'Organization: ' + data.org + '\n' +
      'Interested in: ' + data.interest + '\n\n' +
      data.message;
    window.location.href = 'mailto:' + FALLBACK_EMAIL +
      '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(body);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    // Anti-spam: honeypot and a minimum fill time
    if (form.website.value) { return; }
    if (Date.now() - loadedAt < 3000) {
      setStatus('One moment, then try again.');
      return;
    }

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    form.page.value = window.location.href;
    var data = {
      name: form.name.value.trim(),
      org: form.org.value.trim(),
      interest: form.interest.value,
      message: form.message.value.trim()
    };

    // Not configured yet: open the visitor's email app instead
    if (!ENDPOINT) {
      setStatus('Opening your email app. If nothing opens, write to <a href="mailto:' + FALLBACK_EMAIL + '">' + FALLBACK_EMAIL + '</a>.');
      mailtoFallback(data);
      return;
    }

    var btn = form.querySelector('button[type=submit]');
    btn.disabled = true;
    setStatus('Sending…');

    fetch(ENDPOINT, { method: 'POST', body: new URLSearchParams(new FormData(form)) })
      .then(function (res) { return res.json(); })
      .then(function (out) {
        if (!out || !out.ok) { throw new Error((out && out.error) || 'failed'); }
        form.reset();
        setStatus('Thank you. I will reply personally.');
        btn.disabled = false;
      })
      .catch(function () {
        setStatus('That did not go through. Please email <a href="mailto:' + FALLBACK_EMAIL + '">' + FALLBACK_EMAIL + '</a>.');
        btn.disabled = false;
      });
  });
})();
