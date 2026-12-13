/**
 * AvaNevis landing page behaviour.
 *
 * Plain JavaScript, no dependencies. Every interaction is progressive
 * enhancement: the page is complete without this file.
 */

(function () {
  'use strict';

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

  /* Nav background on scroll via top sentinel */
  if (nav) {
    if ('IntersectionObserver' in window) {
      var sentinel = document.createElement('div');
      sentinel.setAttribute('aria-hidden', 'true');
      sentinel.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:8px;pointer-events:none;';
      document.body.insertBefore(sentinel, document.body.firstChild);
      var navObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          nav.classList.toggle('is-scrolled', !entry.isIntersecting);
        });
      });
      navObserver.observe(sentinel);
    } else {
      var onScroll = function () {
        nav.classList.toggle('is-scrolled', window.scrollY > 8);
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
  }

  /* Observe rows separately so a stacked diagram keeps its timing on mobile. */
  function initSectionMotion() {
    if (!('IntersectionObserver' in window)) return;
    var preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (preference.matches || !preference.addEventListener) return;
    var targets = document.querySelectorAll(
      '#flow-animation li, #record-animation .capture-track:last-child, #transcribe-animation .sample-turn, ' +
      '#speakers-animation tbody tr:last-child, #find-animation mark, [data-motion-copy], [data-motion-image]'
    );
    if (!targets.length) return;

    var match = document.querySelector('#find-animation mark');
    if (match) match.dataset.match = match.textContent;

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
        if (keyboardNavigation || target.contains(document.activeElement) ||
            (anchor && (anchor.contains(target) || target.contains(anchor)))) return;
        var diagram = target.closest('#record-animation, #speakers-animation');
        (diagram || target).classList.add('motion-visible');
      });
    });

    // Leave everything painted. Only the hero copy gets a light first-load entrance.
    var fresh = !window.scrollY && !location.hash;
    var belowFold = Array.from(targets).filter(function (target) {
      return target.getBoundingClientRect().top >= window.innerHeight;
    });
    belowFold.forEach(function (target) { observer.observe(target); });
    if (fresh) {
      document.querySelectorAll('#hero [data-motion-copy]').forEach(function (target) {
        if (!belowFold.includes(target)) target.classList.add('motion-visible');
      });
    }

    preference.addEventListener('change', function () {
      observer.disconnect();
      document.querySelectorAll('.motion-visible').forEach(function (target) {
        target.classList.remove('motion-visible');
      });
    }, { once: true });
  }

  /* Build the tabs from the headings so the unenhanced page reads in order. */
  document.querySelectorAll('.outputs').forEach(function (group) {
    var panels = Array.from(group.querySelectorAll('.output-panel'));
    var list = document.createElement('div');
    list.setAttribute('role', 'tablist');
    list.setAttribute('aria-label', group.getAttribute('aria-label'));

    function selectPanel(index, animate) {
      group.toggleAttribute('data-switching', !!animate);
      tabs.forEach(function (tab, i) {
        var selected = index === i;
        tab.tabIndex = selected ? 0 : -1;
        tab.setAttribute('aria-selected', String(selected));
        panels[i].hidden = !selected;
      });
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
          case 'ArrowLeft': next = (index + count - 1) % count; break;
          case 'ArrowRight': next = (index + 1) % count; break;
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
    selectPanel(0);

    /* Expose the transcript before native fragment navigation moves focus. */
    group.querySelectorAll('a[href^="#turn-"]').forEach(function (link) {
      link.addEventListener('click', function (event) {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        selectPanel(0, event.detail > 0);
      });
    });
  });

  /* Tailor the destination to the OS family. The ledger lists hardware requirements. */
  var DOWNLOADS = {
    windows: {
      label: 'Windows',
      note: 'v0.4.1 · 265 MiB installer · Windows 10 and 11, x64'
    },
    macos: {
      label: 'macOS',
      note: 'v0.4.1 · 944 MiB disk image · macOS 15+, Apple Silicon'
    },
    linux: {
      label: 'Linux',
      note: 'v0.4.1 · 380 MiB AppImage · Linux x86_64, Core Beta'
    }
  };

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
      button.textContent = 'Choose a ' + download.label + ' download';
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
        showResult('Copied', 'SHA-256 copied to clipboard.', 1600);
      };
      var onFail = function () {
        showResult('Copy failed', 'Copy failed. Select the hash next to the button.', 2200);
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

  initSectionMotion();

  function fallbackCopy(text) {
    var previousFocus = document.activeElement;
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'absolute';
    area.style.left = '-9999px';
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
