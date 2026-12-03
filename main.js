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

  /* Each text block and product detail gets one entrance. The HTML supplies its resting state. */
  function initSectionMotion() {
    if (!('IntersectionObserver' in window)) return;
    var targets = document.querySelectorAll(
      '#flow-animation .flow-number, #record-animation .capture-track, ' +
      '#transcribe-animation .turn-meta, #speakers-animation tbody strong, ' +
      '#find-animation mark, [data-motion-copy], [data-motion-image]'
    );
    if (!targets.length) return;

    var preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!preference.addEventListener) return;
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
        if (!entry.isIntersecting || entry.intersectionRatio < 0.1) return;
        var target = entry.target;
        observer.unobserve(target);
        target.classList.remove('motion-pending');
        var slot = target.closest('[data-anim]') || target;
        if (preference.matches || keyboardNavigation || slot.contains(document.activeElement) ||
            (anchor && (anchor.contains(slot) || slot.contains(anchor)))) return;
        target.classList.add('motion-visible');
      });
    }, { threshold: 0.1 });
    targets.forEach(function (target) {
      observer.observe(target);
      if (!preference.matches && target.matches('[data-motion-copy], [data-motion-image]')) {
        target.classList.add('motion-pending');
      }
    });

    // Clearing played effects prevents a replay when motion is enabled again.
    preference.addEventListener('change', function () {
      document.querySelectorAll('.motion-visible, .motion-pending').forEach(function (target) {
        target.classList.remove('motion-visible', 'motion-pending');
      });
    });
  }

  initSectionMotion();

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
