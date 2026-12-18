/* Portfolio GA4 event tracking (no PII, no duplicate page_view). */
(function () {
  'use strict';
  if (typeof window.gtag !== 'function') return;

  function send(name, params) {
    try { window.gtag('event', name, params || {}); } catch (e) {}
  }

  function linkText(el) {
    return (el && el.textContent ? el.textContent : '').replace(/\s+/g, ' ').trim().slice(0, 80);
  }

  /* Same-page section navigation (anchors like #about, #projects).
     Does NOT send page_view, so hash navigation never double-counts. */
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a) return;
    var href = a.getAttribute('href') || '';
    var section = href.replace(/^#/, '');
    if (!section) return;
    send('section_navigation', {
      section: section,
      link_text: linkText(a),
      navigation_type: 'same_page_anchor'
    });
  }, true);

  /* Outbound clicks on portfolio project links only (inside #projects / .proj). */
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href^="http"]') : null;
    if (!a) return;
    if (!a.closest('#projects, .proj, [data-project]')) return;
    var href = a.href || '';
    var host = '';
    try { host = new URL(href).hostname.replace(/^www\./, ''); } catch (err) { return; }
    if (!host || host === location.hostname.replace(/^www\./, '')) return;
    send('outbound_click', {
      link_category: 'portfolio_project',
      link_domain: host,
      link_url: href,
      link_text: linkText(a)
    });
  }, true);

  /* Called by the contact form only after a successful/validated submit.
     Never pass names, emails, phone numbers or message text. */
  window.portfolioTrackFormSuccess = function (formType, method) {
    send('contact_form_submit', {
      form_type: formType || 'contact_form',
      method: method || 'form'
    });
  };
})();
