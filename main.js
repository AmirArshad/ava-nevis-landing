/**
 * AvaNevis landing page behaviour.
 *
 * Plain JavaScript, no dependencies. Every interaction is progressive
 * enhancement: the page is complete without this file.
 */

(function () {
  'use strict';

  var rtl = document.documentElement.dir === 'rtl';

  /* What this file writes on the page, for each language of the site. */
  var TEXT = {
    en: {
      downloads: {
        windows: { button: 'Choose a Windows download', note: 'v0.5.6 · 197 MiB installer · Windows 10 and 11, x64' },
        macos: { button: 'Choose a macOS download', note: 'v0.5.6 · 285 MiB disk image · macOS 15+, Apple Silicon' },
        linux: { button: 'Choose a Linux download', note: 'v0.5.6 · 259 MiB AppImage · Linux x86_64 (Core Beta)' }
      },
      copied: ['Copied', 'SHA-256 copied to clipboard.'],
      notCopied: ['Copy failed', 'Copy failed. Select the hash next to the button.']
    },
    fa: {
      downloads: {
        windows: { button: 'دانلود برای ویندوز', note: 'v0.5.6 ·\u200f فایل نصب \u2066197 MiB\u2069 ·\u200f ویندوز ۱۰ و ۱۱ (x64)' },
        macos: { button: 'دانلود برای مک', note: 'v0.5.6 ·\u200f فایل نصب \u2066285 MiB\u2069 ·\u200f macOS 15 به بعد،\u200f Apple Silicon' },
        linux: { button: 'دانلود برای لینوکس', note: 'v0.5.6 ·\u200f فایل AppImage \u2066259 MiB\u2069 ·\u200f لینوکس x86_64 (Core Beta)' }
      },
      copied: ['کپی شد', 'کد SHA-256 کپی شد.'],
      notCopied: ['کپی نشد', 'کپی نشد. کد کنار دکمه را خودتان انتخاب کنید.']
    }
  };
  var text = TEXT[document.documentElement.lang] || TEXT.en;
  var nav = document.querySelector('.site-nav');
  var menuToggle = document.querySelector('.menu-toggle');
  var mobileMenu = document.getElementById('mobile-menu');

  /* Mobile navigation */
  function closeMenu(returnFocus) {
    if (!mobileMenu || !menuToggle) return;
    if (!mobileMenu.classList.contains('is-open')) return;
    mobileMenu.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    if (returnFocus) {
      menuToggle.focus();
    }
  }

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', function () {
      var open = mobileMenu.classList.toggle('is-open');
      menuToggle.setAttribute('aria-expanded', String(open));
    });
    mobileMenu.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        closeMenu(false);
      });
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && mobileMenu.classList.contains('is-open')) {
        closeMenu(true);
      }
    });
    document.addEventListener('click', function (event) {
      if (!mobileMenu.classList.contains('is-open')) return;
      if (mobileMenu.contains(event.target) || menuToggle.contains(event.target)) return;
      closeMenu(mobileMenu.contains(document.activeElement));
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth >= 1024) {
        closeMenu(false);
      }
    });
  }

  /* Language menu. The browser opens and closes it; this adds the usual ways out. */
  var languages = document.getElementById('site-language');
  if (languages) {
    languages.addEventListener('toggle', function () {
      if (languages.open) closeMenu(false);
    });
    if (menuToggle) menuToggle.addEventListener('click', function () { languages.open = false; });
    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape' || !languages.open) return;
      languages.open = false;
      languages.querySelector('summary').focus();
    });
    document.addEventListener('click', function (event) {
      if (!languages.contains(event.target)) languages.open = false;
    });
    languages.addEventListener('focusout', function (event) {
      if (event.relatedTarget && !languages.contains(event.relatedTarget)) languages.open = false;
    });
    window.addEventListener('pagehide', function () { languages.open = false; });
  }

  var preference = window.matchMedia('(prefers-reduced-motion: reduce)');

  if (nav) {
    var pending = false;
    function drawProgress() {
      pending = false;
      var distance = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      nav.classList.toggle('is-scrolled', window.scrollY > 8);
      nav.style.setProperty('--read', Math.min(1, Math.max(0, window.scrollY / distance)));
    }
    function queueProgress() {
      if (!pending) requestAnimationFrame(drawProgress);
      pending = true;
    }
    window.addEventListener('scroll', queueProgress, { passive: true });
    window.addEventListener('resize', queueProgress);
    if ('ResizeObserver' in window) new ResizeObserver(queueProgress).observe(document.body);
    drawProgress();
  }

  /* 4-view hero carousel. The active rule doubles as the clock, so pausing never loses its place. */
  document.querySelectorAll('.hero-specimen').forEach(function (hero) {
    var controls = hero.querySelector('.stage-controls');
    if (!controls) return;
    var buttons = controls.querySelectorAll('button');
    var frames = hero.querySelectorAll('[data-caption]');
    var caption = hero.querySelector('figcaption');
    var progress = document.createElement('i');
    var clock;
    var inView = !('IntersectionObserver' in window);
    var manual = false;
    var hovering = false;

    function syncPlayback() {
      if (!clock) return;
      if (!inView || hovering || hero.matches(':focus-within') || document.hidden) clock.pause();
      else clock.play();
    }

    function show(index) {
      if (clock) clock.cancel();
      clock = null;
      buttons.forEach(function (button, i) {
        button.setAttribute('aria-pressed', String(i === index));
        frames[i].setAttribute('aria-hidden', String(i !== index));
      });
      if (caption) caption.textContent = frames[index].dataset.caption;
      buttons[index].append(progress);
      if (manual || preference.matches || !progress.animate) return;
      clock = progress.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
        { duration: 5000, fill: 'both' });
      clock.onfinish = function () { show((index + 1) % buttons.length); };
      syncPlayback();
    }

    buttons.forEach(function (button, index) {
      button.addEventListener('click', function () {
        manual = true;
        show(index);
      });
    });
    hero.addEventListener('pointerenter', function (event) {
      hovering = event.pointerType === 'mouse';
      syncPlayback();
    });
    hero.addEventListener('pointerleave', function () {
      hovering = false;
      syncPlayback();
    });
    hero.addEventListener('focusin', syncPlayback);
    hero.addEventListener('focusout', function () { requestAnimationFrame(syncPlayback); });
    document.addEventListener('visibilitychange', syncPlayback);
    preference.addEventListener('change', function () {
      show(Array.from(buttons).indexOf(controls.querySelector('[aria-pressed="true"]')));
    });
    if (!inView) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        syncPlayback();
      }).observe(hero);
    }
    controls.hidden = false;
    show(0);
  });

  function initSectionMotion() {
    if (!('IntersectionObserver' in window) || preference.matches) return;
    var targets = document.querySelectorAll(
      '.flow-sequence li, [data-motion-copy], .outputs, .proof-list, .model-table, .ledger-os-head, .faq-list'
    );
    if (!targets.length) return;

    var keyboardNavigation = false;
    document.addEventListener('keydown', function (event) {
      if (['Tab', 'Enter', ' ', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(event.key)) {
        keyboardNavigation = true;
      }
    });
    function resumePointerMotion() { keyboardNavigation = false; }
    document.addEventListener('pointerdown', resumePointerMotion);
    document.addEventListener('wheel', resumePointerMotion, { passive: true });

    var observer = new IntersectionObserver(function (entries) {
      var anchor = document.querySelector(':target');
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var target = entry.target;
        observer.unobserve(target);
        target.classList.remove('motion-pending');
        if (keyboardNavigation || target.contains(document.activeElement) ||
            (anchor && (anchor.contains(target) || target.contains(anchor)))) return;
        target.classList.add('motion-visible');
      });
    });

    Array.from(targets).filter(function (target) {
      return target.getBoundingClientRect().top > window.innerHeight * 0.92;
    }).forEach(function (target) {
      target.classList.add('motion-pending');
      observer.observe(target);
    });

    preference.addEventListener('change', function () {
      observer.disconnect();
      targets.forEach(function (target) {
        target.classList.remove('motion-pending', 'motion-visible');
      });
    }, { once: true });
  }

  /* Build the tabs from the headings so the unenhanced page reads in order. */
  document.querySelectorAll('.outputs').forEach(function (group) {
    var panels = Array.from(group.querySelectorAll('.output-panel'));
    var list = document.createElement('div');
    list.setAttribute('role', 'tablist');
    list.setAttribute('aria-label', group.getAttribute('aria-label'));

    function alignIndicator() {
      var tab = list.querySelector('[aria-selected="true"]');
      if (!tab) return;
      list.style.setProperty('--tab-x', tab.offsetLeft + 'px');
      list.style.setProperty('--tab-y', (tab.offsetTop + tab.offsetHeight - 2) + 'px');
      list.style.setProperty('--tab-width', tab.offsetWidth);
    }

    function selectPanel(index, animate) {
      group.toggleAttribute('data-switching', !!animate);
      tabs.forEach(function (tab, i) {
        var selected = index === i;
        tab.tabIndex = selected ? 0 : -1;
        tab.setAttribute('aria-selected', String(selected));
        panels[i].hidden = !selected;
      });
      alignIndicator();
    }

    function revealHash(animate) {
      var id = window.location.hash.slice(1);
      if (!id) return false;
      var target = document.getElementById(id);
      if (!target || !group.contains(target)) return false;
      var panelIndex = panels.findIndex(function (panel) {
        return panel === target || panel.contains(target);
      });
      if (panelIndex === -1) return false;
      selectPanel(panelIndex, animate);
      if (target !== panels[panelIndex] && typeof target.focus === 'function') {
        target.focus({ preventScroll: true });
      }
      return true;
    }

    var tabs = panels.map(function (panel, index) {
      var heading = panel.querySelector('h3');
      var tab = document.createElement('button');
      tab.type = 'button';
      tab.id = panel.id + '-tab';
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', panel.id);
      tab.append(...heading.childNodes);
      heading.remove();
      list.append(tab);
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tab.id);
      panel.tabIndex = 0;
      tab.addEventListener('click', function (event) {
        selectPanel(index, event.detail > 0);
        tab.focus();
      });
      tab.addEventListener('keydown', function (event) {
        var count = panels.length;
        var next;
        switch (event.key) {
          case rtl ? 'ArrowRight' : 'ArrowLeft': next = (index + count - 1) % count; break;
          case rtl ? 'ArrowLeft' : 'ArrowRight': next = (index + 1) % count; break;
          case 'Home': next = 0; break;
          case 'End': next = count - 1; break;
          default: return;
        }
        event.preventDefault();
        selectPanel(next);
        tabs[next].focus();
      });
      return tab;
    });
    group.prepend(list);
    if (!revealHash(false)) {
      selectPanel(0);
    }
    if ('ResizeObserver' in window) new ResizeObserver(alignIndicator).observe(list);
    else window.addEventListener('resize', alignIndicator);

    /* Expose the transcript before native fragment navigation moves focus. */
    group.querySelectorAll('a[href^="#turn-"]').forEach(function (link) {
      link.addEventListener('click', function (event) {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        selectPanel(0, event.detail > 0);
      });
    });

    window.addEventListener('hashchange', function () {
      revealHash(true);
    });
  });

  /* Tailor the destination to the OS family. The ledger lists hardware requirements. */
  var DOWNLOADS = text.downloads;

  function detectOS() {
    var ua = navigator.userAgent || '';
    var hints = navigator.userAgentData;
    var platform = hints && hints.platform;
    if ((hints && hints.mobile) || /Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return null;
    // iPadOS can present a desktop Mac user agent.
    if (/Mac/i.test(platform || ua) && navigator.maxTouchPoints > 1) return null;
    if (platform) {
      var family = platform.toLowerCase();
      return Object.hasOwn(DOWNLOADS, family) ? family : null;
    }
    if (/\bWindows NT\b/i.test(ua)) return 'windows';
    if (/\bMacintosh\b/i.test(ua)) return 'macos';
    if (/\bLinux\b/i.test(ua) && !/\bCrOS\b/i.test(ua)) return 'linux';
    return null;
  }

  var os = detectOS();
  if (os) {
    var download = DOWNLOADS[os];
    document.querySelectorAll('[data-download-cta]').forEach(function (button) {
      button.textContent = download.button;
      button.href = '#download-' + os;
    });
    document.querySelectorAll('[data-download-note]').forEach(function (note) {
      note.textContent = download.note;
    });
  }

  /* SHA-256 copy buttons */
  var shaStatus = document.getElementById('sha-status');
  document.querySelectorAll('.sha-copy').forEach(function (button) {
    button.hidden = false;
    var original = button.textContent;
    var resetTimer = null;
    button.addEventListener('click', function () {
      var hash = button.getAttribute('data-sha');
      if (!hash) return;
      var showResult = function (label, announcement, delay) {
        if (resetTimer) clearTimeout(resetTimer);
        button.textContent = label;
        if (shaStatus) shaStatus.textContent = announcement;
        resetTimer = setTimeout(function () {
          button.textContent = original;
          resetTimer = null;
        }, delay);
      };
      var onSuccess = function () {
        showResult(text.copied[0], text.copied[1], 1600);
      };
      var onFail = function () {
        showResult(text.notCopied[0], text.notCopied[1], 2200);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(hash).then(onSuccess).catch(function () {
          if (!fallbackCopy(hash)) {
            onFail();
          } else {
            onSuccess();
          }
        });
      } else if (fallbackCopy(hash)) {
        onSuccess();
      } else {
        onFail();
      }
    });
  });

  /* A link to a collapsed section, such as the one from the app, opens it. */
  function openLinkedDetails() {
    var target = document.getElementById(window.location.hash.slice(1));
    if (target && target.tagName === 'DETAILS') target.open = true;
  }
  openLinkedDetails();
  window.addEventListener('hashchange', openLinkedDetails);
  /* Open it before the page scrolls, and again when the hash stays the same. */
  document.querySelectorAll('a[href="#inkling-2-mini-rules"]').forEach(function (link) {
    link.addEventListener('click', function () {
      document.getElementById('inkling-2-mini-rules').open = true;
    });
  });

  initSectionMotion();

  function fallbackCopy(text) {
    var previousFocus = document.activeElement;
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'absolute';
    area.style.insetInlineStart = '-9999px';
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (err) {
      ok = false;
    }
    document.body.removeChild(area);
    if (previousFocus) previousFocus.focus({ preventScroll: true });
    return ok;
  }

})();
