/**
 * The pages and languages of the site, in one place. Used by build-pages.mjs,
 * the other scripts and the tests.
 *
 * To add a language: an entry here, its text in main.js (TEXT), then
 * `npm run pages`. Missing pages start as copies of the English ones.
 */

export const ORIGIN = 'https://avanevis.com/';
export const PAGES = ['index.html', 'models.html', 'languages.html', 'setup.html', 'privacy.html', 'support.html',
  'compare/index.html', 'compare/otter.html', 'compare/granola.html', 'compare/fireflies.html',
  'compare/macwhisper.html', 'compare/fathom.html'];
/* Pages linked from the iPhone app never show sponsor links. */
export const NO_SPONSORS = new Set(['privacy.html', 'support.html']);

/* English first: it is the source, and the default for search engines. */
export const LANGUAGES = {
  en: {
    dir: 'ltr', locale: 'en_GB', name: 'English',
    skip: 'Skip to content', language: 'Site language', separator: ', ',
    primary: 'Primary', mobile: 'Mobile', menu: 'Menu', footer: 'Footer',
    privacy: 'Privacy', how: 'How it works', faq: 'FAQ', models: 'Models', languages: 'Languages', setup: 'Setup', help: 'Support',
    compare: 'Compare', download: 'Download', releases: 'Releases', docs: 'Docs', changelog: 'Changelog',
    sponsor: 'Sponsor', support: 'Support AvaNevis',
    licence: 'AvaNevis is free and open source under the MIT licence.', cookies: 'This site sets no cookies.',
    speakers: { yes: 'Yes', no: 'No', less: 'Less exact', change: 'Switch to TinyASR' }, mistakes: 'Expect more mistakes'
  },
  fa: {
    dir: 'rtl', locale: 'fa_IR', name: 'فارسی',
    /* Shown on English pages to a browser that prefers this language. */
    offer: 'این صفحه را به فارسی بخوانید', dismiss: 'بستن پیشنهاد زبان',
    skip: 'رفتن به محتوای اصلی', language: 'زبان سایت', separator: '، ',
    primary: 'منوی اصلی', mobile: 'منوی موبایل', menu: 'منو', footer: 'پیوندهای پایین صفحه',
    privacy: 'حریم خصوصی', how: 'روش کار', faq: 'پرسش‌ها', models: 'مدل‌ها', languages: 'زبان‌ها', setup: 'راه‌اندازی', help: 'پشتیبانی',
    compare: 'مقایسه', download: 'دانلود', releases: 'نسخه‌ها', docs: 'مستندات', changelog: 'تغییرات',
    sponsor: 'حمایت', support: 'حمایت از AvaNevis',
    licence: 'AvaNevis رایگان و متن‌باز است و با مجوز MIT منتشر می‌شود.', cookies: 'این سایت هیچ کوکی‌ای ذخیره نمی‌کند.',
    speakers: { yes: 'بله', no: 'خیر', less: 'دقت کمتر', change: 'با تغییر به TinyASR' }, mistakes: 'خطای بیشتر'
  }
};

export const TRANSLATIONS = Object.keys(LANGUAGES).slice(1);
/* The file of a page, and its address on the site, in one language. */
export const fileOf = (language, page) => (language === 'en' ? page : `${language}/${page}`);
export const pathOf = (language, page) => `/${fileOf(language, page).replace(/index\.html$/, '')}`;
