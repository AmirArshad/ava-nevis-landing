/**
 * Language choice. English pages load it before <main>, so that the suggestion
 * is there before the page is drawn; the others, which suggest nothing, defer it.
 * Never redirects: the address decides the language.
 *
 * SUGGESTION comes from scripts/site.mjs, written by `npm run pages`.
 */

(function () {
  'use strict';

  var SUGGESTION = {
    "fa": {"text":"این صفحه را به فارسی بخوانید","close":"بستن پیشنهاد زبان","dir":"rtl"}
  };
  var KEY = 'avanevis.language';
  var menu = document.getElementById('site-language');
  if (!menu) return;

  function save(value) {
    try {
      localStorage.setItem(KEY, value);
    } catch (err) {
      /* Storage is blocked. The links work without it. */
    }
  }

  /* Keep the choice, and the place on the page: both languages share their ids. */
  document.addEventListener('click', function (event) {
    var link = event.target.closest && event.target.closest('a[hreflang]');
    if (!link) return;
    save(link.hreflang);
    link.hash = window.location.hash;
  });

  /* Suggest only on the default language. Who opens a translated page asked for it,
     and many people read one language in a browser set to another. */
  var current = document.documentElement.lang;
  if (current !== 'en' || window.location.hash) return;
  if (document.referrer.indexOf(window.location.origin + '/') === 0) return;
  try {
    if (localStorage.getItem(KEY)) return;
  } catch (err) {
    return;
  }

  /* The first language of the browser that this site has decides. A region counts
     when the site has that one; otherwise any region of the language will do. */
  var codes = Object.keys(SUGGESTION);
  function codeFor(tag, exact) {
    return codes.find(function (code) {
      return exact ? code.toLowerCase() === tag : code.toLowerCase().split('-')[0] === tag.split('-')[0];
    });
  }
  var wanted = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
  var link = null;
  for (var i = 0; i < wanted.length && !link; i++) {
    var tag = wanted[i].toLowerCase();
    if (tag.split('-')[0] === current) return;
    var code = codeFor(tag, true) || codeFor(tag, false);
    if (code) link = menu.querySelector('a[hreflang="' + code + '"]');
  }
  if (!link) return;

  var words = SUGGESTION[link.hreflang];
  var hint = document.createElement('div');
  var row = document.createElement('div');
  var offer = document.createElement('a');
  var close = document.createElement('button');
  hint.className = 'lang-hint';
  hint.lang = link.hreflang;
  hint.dir = words.dir;
  row.className = 'wrap';
  offer.href = link.href;
  offer.hreflang = link.hreflang;
  offer.textContent = words.text;
  close.type = 'button';
  close.textContent = '×';
  close.setAttribute('aria-label', words.close);
  close.addEventListener('click', function () {
    save('dismissed');
    hint.remove();
    menu.querySelector('summary').focus({ preventScroll: true });
  });
  row.append(offer, close);
  hint.append(row);
  document.currentScript.after(hint);

  /* Back can show this page as it was left, with an offer that was taken since. */
  window.addEventListener('pageshow', function (event) {
    try {
      if (event.persisted && localStorage.getItem(KEY)) hint.remove();
    } catch (err) {
      /* Storage is blocked. */
    }
  });
})();
