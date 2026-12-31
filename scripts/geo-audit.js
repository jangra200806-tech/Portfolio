#!/usr/bin/env node
/**
 * GEO / AEO / entity-SEO audit for the static portfolio.
 * Runs offline (no network, no database) and exits non-zero on hard failures.
 * Usage: node scripts/geo-audit.js
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const BASE = 'https://naina-jangra.vercel.app';
const PERSON_ID = `${BASE}/#person`;
const WEBSITE_ID = `${BASE}/#website`;
const errors = [];
const warnings = [];
const checks = [];
let passed = 0;

function check(ok, label, detail) {
  if (ok) {
    passed++;
    checks.push({ ok: true, label, detail: detail || '' });
  } else {
    errors.push(`${label}${detail ? ' — ' + detail : ''}`);
    checks.push({ ok: false, label, detail: detail || '' });
  }
}
function warn(ok, label, detail) {
  if (!ok) warnings.push(`${label}${detail ? ' — ' + detail : ''}`);
}
function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}
function stripTags(html) {
  return String(html).replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&mdash;/g, '—').replace(/&rarr;|&#8594;/g, '→')
    .replace(/\s+/g, ' ').trim();
}
function decode(s) {
  return String(s).replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}
function attrs(tag) {
  const out = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
  let m;
  while ((m = re.exec(tag))) out[m[1].toLowerCase()] = decode(m[3] ?? m[4] ?? m[5] ?? '');
  return out;
}
function metas(html) {
  const out = {};
  const re = /<meta\b[^>]*>/gi;
  let m;
  while ((m = re.exec(html))) {
    const a = attrs(m[0]);
    const key = a.property || a.name;
    if (key) out[key] = a.content || '';
  }
  return out;
}
function titleOf(html) {
  const m = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  return m ? decode(stripTags(m[1])) : '';
}
function canonicalOf(html) {
  const re = /<link\b[^>]*>/gi;
  let m;
  while ((m = re.exec(html))) {
    const a = attrs(m[0]);
    if (/\bcanonical\b/i.test(a.rel || '')) return a.href || '';
  }
  return '';
}
function jsonLdNodes(html) {
  const scripts = [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  const nodes = [];
  for (const s of scripts) {
    const parsed = JSON.parse(s[1]);
    if (Array.isArray(parsed)) nodes.push(...parsed);
    else if (parsed['@graph']) nodes.push(...parsed['@graph']);
    else nodes.push(parsed);
  }
  return { count: scripts.length, nodes };
}
function typesOf(n) {
  return Array.isArray(n && n['@type']) ? n['@type'] : [n && n['@type']];
}
function byType(nodes, type) {
  return nodes.filter(n => typesOf(n).includes(type));
}
function resolver(nodes) {
  const map = new Map();
  const walk = arr => arr.forEach(n => { if (n && n['@id']) map.set(n['@id'], n); });
  walk(nodes);
  return node => {
    let n = node;
    let guard = 0;
    while (n && n['@id'] && !typesOf(n).some(Boolean) && guard++ < 4) n = map.get(n['@id']);
    if (n && Object.keys(n).length === 1 && n['@id']) return map.get(n['@id']);
    return n;
  };
}

const PAGES = [
  { file: 'index.html', url: `${BASE}/`, pageType: 'WebPage', breadcrumb: false, faq: false },
  { file: 'about/index.html', url: `${BASE}/about`, pageType: 'ProfilePage', breadcrumb: true, faq: true },
  { file: 'services/index.html', url: `${BASE}/services`, pageType: 'WebPage', breadcrumb: true },
  { file: 'skills/index.html', url: `${BASE}/skills`, pageType: 'WebPage', breadcrumb: true },
  { file: 'journey/index.html', url: `${BASE}/journey`, pageType: 'WebPage', breadcrumb: true },
  { file: 'projects/index.html', url: `${BASE}/projects`, pageType: 'WebPage', breadcrumb: true },
  { file: 'projects/dailymate-ai/index.html', url: `${BASE}/projects/dailymate-ai`, pageType: 'WebPage', breadcrumb: true, caseStudy: { name: 'DailyMate AI', live: 'https://dailymate-ai-lilac.vercel.app', repo: 'https://github.com/jangra200806-tech/dailymate-ai' } },
  { file: 'projects/bandbuddy-ai/index.html', url: `${BASE}/projects/bandbuddy-ai`, pageType: 'WebPage', breadcrumb: true, caseStudy: { name: 'BandBuddy AI', live: 'https://band-buddy-ai.vercel.app', repo: 'https://github.com/jangra200806-tech/Band-Buddy-Ai' } },
  { file: 'projects/exotic-salon/index.html', url: `${BASE}/projects/exotic-salon`, pageType: 'WebPage', breadcrumb: true, caseStudy: { name: 'Exotic Hair & Beauty Salon', live: 'https://exotic-salon.vercel.app', repo: 'https://github.com/jangra200806-tech/exotic-salon-website' } },
  { file: 'projects/quizzy-class/index.html', url: `${BASE}/projects/quizzy-class`, pageType: 'WebPage', breadcrumb: true, caseStudy: { name: 'Quizzy Class', live: 'https://crosswordmaster.ai.studio', repo: 'https://github.com/jangra200806-tech/Quizzy-class' } },
  { file: 'projects/maa-mansa-devi-glass-works/index.html', url: `${BASE}/projects/maa-mansa-devi-glass-works`, pageType: 'WebPage', breadcrumb: true, caseStudy: { name: 'Maa Mansa Devi Glass Works', live: 'https://maa-mansa-devi-glass-works.vercel.app/', repo: 'https://github.com/jangra200806-tech/Glass-work' } },
  { file: 'contact/index.html', url: `${BASE}/contact`, pageType: 'WebPage', breadcrumb: true },
  { file: 'privacy.html', url: `${BASE}/privacy`, pageType: 'WebPage', breadcrumb: true },
  { file: 'privacy-policy.html', url: `${BASE}/privacy-policy`, pageType: 'WebPage', breadcrumb: true },
];

const EXPECTED_FAQ = [
  'Who is Naina Jangra?',
  'Is Naina Jangra also known as Naina Devi?',
  'What does Naina Jangra do?',
  "What are Naina's skills?",
  'What projects has Naina created?',
  "What is Naina's educational background?",
  'Where is Naina Jangra from?',
  "Where can I see Naina's portfolio?"
];

const EXPECTED_KNOWS_ABOUT = [
  'Artificial Intelligence', 'Generative AI', 'Prompt Engineering', 'AI Tools', 'Web Development',
  'HTML', 'CSS', 'JavaScript', 'Digital Marketing', 'Search Engine Optimization (SEO)',
  'AI Image Creation', 'AI Video Creation', 'Website Design', 'UI Design'
];

const VERIFIED_PROFILES = [
  'https://github.com/jangra200806-tech',
  'https://www.linkedin.com/in/nainajangra/',
  'https://www.instagram.com/nainajangra',
  'https://nainajangra.blogspot.com/'
];

function checkPerson(label, nodes) {
  const persons = byType(nodes, 'Person');
  check(persons.length === 1, `${label}: exactly one Person node`, `found ${persons.length}`);
  const person = persons[0];
  if (!person) return null;
  check(person['@id'] === PERSON_ID, `${label}: Person @id is portfolio/#person`, person['@id'] || '');
  check(person.name === 'Naina Jangra', `${label}: Person name = Naina Jangra`, person.name || '');
  const alt = Array.isArray(person.alternateName) ? person.alternateName : [person.alternateName];
  check(alt.includes('Naina Devi'), `${label}: Person alternateName includes Naina Devi`, JSON.stringify(person.alternateName || ''));
  check(person.url === `${BASE}/`, `${label}: Person url = official homepage`, person.url || '');
  check(/^https:\/\/naina-jangra\.vercel\.app\/assets\//.test(person.image || ''), `${label}: Person image on official domain`, person.image || '');
  check(/Naina Jangra/.test(person.description || '') && /Kaithal, Haryana/.test(person.description || '') && /MDU University/.test(person.description || ''), `${label}: Person description states primary name, location and education`, person.description || '');
  check(person.jobTitle === 'Aspiring Web Developer | AI Enthusiast | Digital Creator', `${label}: Person jobTitle uses official headline`, person.jobTitle || '');
  const addr = person.address || {};
  check(addr['@type'] === 'PostalAddress' && addr.addressLocality === 'Kaithal' && addr.addressRegion === 'Haryana' && addr.addressCountry === 'IN', `${label}: Person address is public Kaithal/Haryana/IN only`, JSON.stringify(addr));
  check(!!(person.affiliation && person.affiliation.name), `${label}: Person affiliation records MDU University`, JSON.stringify(person.affiliation || null));
  check(!person.alumniOf, `${label}: Person has no inaccurate alumniOf claim`, JSON.stringify(person.alumniOf || null));
  const knows = Array.isArray(person.knowsAbout) ? person.knowsAbout : [];
  const missingKnows = EXPECTED_KNOWS_ABOUT.filter(k => !knows.includes(k));
  check(missingKnows.length === 0, `${label}: Person knowsAbout covers all official focus areas`, missingKnows.join(', '));
  const sameAs = Array.isArray(person.sameAs) ? person.sameAs : [person.sameAs].filter(Boolean);
  check(VERIFIED_PROFILES.every(u => sameAs.includes(u)), `${label}: Person sameAs includes verified profiles`, JSON.stringify(sameAs));
  check(!sameAs.some(u => /(?:dev\.to|medium\.com|behance\.net)/i.test(u)), `${label}: Person sameAs excludes unconfirmed DEV/Medium/Behance profiles`, JSON.stringify(sameAs));
  check(sameAs.every(u => /^https:\/\//.test(u)), `${label}: all sameAs URLs use HTTPS`, JSON.stringify(sameAs));
  return person;
}

function checkWebsite(label, nodes, resolve) {
  const sites = byType(nodes, 'WebSite');
  check(sites.length === 1, `${label}: exactly one WebSite node`, `found ${sites.length}`);
  const site = sites[0];
  if (!site) return;
  check(site['@id'] === WEBSITE_ID, `${label}: WebSite @id consistent`, site['@id'] || '');
  check(site.url === `${BASE}/`, `${label}: WebSite url = official homepage`, site.url || '');
  check(/Naina Jangra/.test(site.name || ''), `${label}: WebSite name carries primary name`, site.name || '');
  const publisher = resolve(site.publisher);
  check(!!publisher && publisher.name === 'Naina Jangra', `${label}: WebSite publisher resolves to Person`, publisher ? publisher.name : '');
  check(site.inLanguage === 'en-IN', `${label}: WebSite inLanguage en-IN`, site.inLanguage || '');
}

const pageResults = [];
for (const page of PAGES) {
  const full = path.join(ROOT, page.file);
  check(fs.existsSync(full), `${page.file}: file exists`);
  if (!fs.existsSync(full)) continue;
  const html = fs.readFileSync(full, 'utf8');
  const m = metas(html);
  const title = titleOf(html);
  const desc = m.description || '';
  const canonical = canonicalOf(html);

  check(title.length >= 10 && title.length <= 60, `${page.file}: unique page title <=60 chars`, `${title.length}: ${title}`);
  check(/Naina Jangra/.test(title), `${page.file}: title includes primary name`, title);
  check(desc.length >= 70 && desc.length <= 160, `${page.file}: meta description 70-160 chars`, `${desc.length}`);
  check(desc.includes('Naina Jangra'), `${page.file}: meta description identifies Naina Jangra`, desc.slice(0, 80));
  check(m.author === 'Naina Jangra', `${page.file}: author meta consistent`, m.author || '');
  check(canonical === page.url, `${page.file}: canonical self-references official URL`, `${canonical} vs ${page.url}`);
  check(/^index,follow/.test(m.robots || ''), `${page.file}: robots meta indexable`, m.robots || '');
  check(/^https:\/\/naina-jangra\.vercel\.app\//.test(canonical), `${page.file}: canonical uses production domain, not preview`, canonical);

  const og = {
    title: m['og:title'], desc: m['og:description'], url: m['og:url'], type: m['og:type'], site: m['og:site_name'],
    image: m['og:image'], alt: m['og:image:alt']
  };
  check(og.title === title, `${page.file}: og:title matches title`, og.title || '');
  check(og.desc === desc, `${page.file}: og:description matches description`, og.desc || '');
  check(og.url === page.url, `${page.file}: og:url equals canonical`, og.url || '');
  check(og.type === 'website', `${page.file}: og:type website`, og.type || '');
  check(og.site === 'Naina Jangra Portfolio', `${page.file}: og:site_name consistent`, og.site || '');
  check(/^https:\/\/naina-jangra\.vercel\.app\//.test(og.image || ''), `${page.file}: og:image on official domain`, og.image || '');
  check((og.alt || '').length >= 10, `${page.file}: og:image:alt is descriptive`, og.alt || '');
  check(m['twitter:card'] === 'summary_large_image', `${page.file}: twitter:card summary_large_image`, m['twitter:card'] || '');
  check(m['twitter:title'] === title, `${page.file}: twitter:title matches title`, m['twitter:title'] || '');
  check(m['twitter:description'] === desc, `${page.file}: twitter:description matches description`, m['twitter:description'] || '');
  check(m['twitter:image'] === og.image, `${page.file}: twitter:image matches og:image`, m['twitter:image'] || '');
  check((m['twitter:image:alt'] || '').length >= 10, `${page.file}: twitter:image:alt is descriptive`, m['twitter:image:alt'] || '');
  check(/width=device-width,\s*initial-scale=1/i.test(m.viewport || ''), `${page.file}: responsive viewport`, m.viewport || '');
  check(/<html\b[^>]*\blang=["']en-IN["']/i.test(html), `${page.file}: html lang en-IN`);

  let ld;
  try { ld = jsonLdNodes(html); } catch (e) { ld = { count: 0, nodes: [] }; errors.push(`${page.file}: JSON-LD parse error — ${e.message}`); }
  check(ld.count === 1, `${page.file}: exactly one JSON-LD block (no duplicate schema)`, String(ld.count));
  const nodes = ld.nodes;
  const resolve = resolver(nodes);
  const person = checkPerson(page.file, nodes);
  checkWebsite(page.file, nodes, resolve);

  const webPages = byType(nodes, 'WebPage');
  const profilePages = byType(nodes, 'ProfilePage');
  const pageNode = page.pageType === 'ProfilePage' ? profilePages[0] : webPages.find(n => n.url === page.url) || webPages[0];
  check(!!pageNode, `${page.file}: ${page.pageType} node present`);
  if (pageNode) {
    const expectedId = page.pageType === 'ProfilePage' ? `${page.url}#profilepage` : `${page.url}#webpage`;
    check(pageNode['@id'] === expectedId, `${page.file}: page node @id matches URL`, pageNode['@id'] || '');
    check(pageNode.url === page.url, `${page.file}: page node url matches canonical`, pageNode.url || '');
    check(!!pageNode.mainEntity && resolve(pageNode.mainEntity)?.name === 'Naina Jangra', `${page.file}: page mainEntity resolves to Person`, JSON.stringify(pageNode.mainEntity));
    check(!!pageNode.about && resolve(pageNode.about)?.name === 'Naina Jangra', `${page.file}: page about resolves to Person`, JSON.stringify(pageNode.about));
  }

  const breadcrumbs = byType(nodes, 'BreadcrumbList');
  if (page.breadcrumb) {
    check(breadcrumbs.length === 1, `${page.file}: one BreadcrumbList`, String(breadcrumbs.length));
    const bc = breadcrumbs[0];
    if (bc) {
      const items = bc.itemListElement || [];
      check(items.length >= 2 && items[0].item === `${BASE}/`, `${page.file}: breadcrumb starts at homepage`, JSON.stringify(items.map(i => i.item)));
      check(items.length >= 2 && items[items.length - 1].item === page.url, `${page.file}: breadcrumb ends at canonical URL`, items.length ? items[items.length - 1].item : '');
      check(items.every((it, i) => it['@type'] === 'ListItem' && it.position === i + 1 && it.name), `${page.file}: breadcrumb ListItems are valid and sequential`, '');
      check(!!pageNode && !!pageNode.breadcrumb && resolve(pageNode.breadcrumb) === bc, `${page.file}: page node links to BreadcrumbList`, JSON.stringify(pageNode && pageNode.breadcrumb));
    }
  } else {
    check(breadcrumbs.length === 0, `${page.file}: no redundant breadcrumb on homepage`, String(breadcrumbs.length));
  }
  if (page.caseStudy) {
    const bc = breadcrumbs[0];
    const items = bc ? bc.itemListElement || [] : [];
    check(items.length === 3 && items[1].item === `${BASE}/projects`, `${page.file}: case-study breadcrumb goes Home > Projects > case study`, JSON.stringify(items.map(i => i.item)));
    check(html.includes(`href="${page.caseStudy.live}"`), `${page.file}: links to verified live project`, page.caseStudy.live);
    check(html.includes(`href="${page.caseStudy.repo}"`), `${page.file}: links to canonical GitHub repository`, page.caseStudy.repo);
    check(html.includes('href="/projects"'), `${page.file}: links back to /projects`, '');
  }

  const faqPages = byType(nodes, 'FAQPage');
  if (page.faq) {
    check(faqPages.length === 1, `${page.file}: exactly one FAQPage`, String(faqPages.length));
    const faq = faqPages[0];
    if (faq) {
      check(faq.url === `${page.url}#faq`, `${page.file}: FAQPage url anchors #faq`, faq.url || '');
      const qs = Array.isArray(faq.mainEntity) ? faq.mainEntity : (faq.mainEntity ? [faq.mainEntity] : []);
      check(qs.length === 8, `${page.file}: FAQPage has 8 questions`, String(qs.length));
      const names = qs.map(q => q.name);
      check(EXPECTED_FAQ.every(q => names.includes(q)), `${page.file}: FAQPage questions match required questions`, JSON.stringify(names));
      check(qs.every(q => q['@type'] === 'Question' && q.acceptedAnswer && q.acceptedAnswer['@type'] === 'Answer' && (q.acceptedAnswer.text || '').length > 40), `${page.file}: each FAQ has acceptedAnswer text`, '');
      const visible = stripTags(html);
      const missingVisible = EXPECTED_FAQ.filter(q => !visible.includes(q));
      check(missingVisible.length === 0, `${page.file}: all 8 FAQ questions are visible in page content`, missingVisible.join(' | '));
      check(/id="faq"/.test(html), `${page.file}: dedicated #faq section exists`, '');
    }
    if (person) {
      check(/id="biography"/.test(html) && /id="education"/.test(html) && /id="skills"/.test(html) && /id="projects"/.test(html) && /id="profiles"/.test(html), `${page.file}: comprehensive profile sections present (bio, education, skills, projects, profiles)`, '');
      const projectLinks = ['https://maa-mansa-devi-glass-works.vercel.app', 'https://exotic-salon.vercel.app', 'https://crosswordmaster.ai.studio'];
      check(projectLinks.every(u => html.includes(`href="${u}"`)), `${page.file}: all three verified project links present`, '');
      const projectImgs = [...html.matchAll(/<img\b[^>]*>/gi)].map(x => attrs(x[0])).filter(a => /project-maa-mansa|proj_4|proj_8/.test(a.src || ''));
      check(projectImgs.length === 3 && projectImgs.every(a => (a.alt || '').length >= 15 && Number(a.width) > 0 && Number(a.height) > 0 && a.loading === 'lazy'), `${page.file}: verified project screenshots have descriptive alt, dimensions and lazy loading`, JSON.stringify(projectImgs.map(a => a.alt)));
      check(VERIFIED_PROFILES.every(u => html.includes(`href="${u}"`)), `${page.file}: verified profile links visible`, '');
      const profileAnchors = [...html.matchAll(/<a\b[^>]*>/gi)].map(x => attrs(x[0])).filter(a => VERIFIED_PROFILES.includes(a.href));
      check(profileAnchors.length >= VERIFIED_PROFILES.length && profileAnchors.every(a => /\bme\b/.test(a.rel || '')), `${page.file}: verified profile links use rel=me`, JSON.stringify(profileAnchors.map(a => a.rel)));
    }
  } else {
    check(faqPages.length === 0, `${page.file}: FAQPage schema not duplicated here`, String(faqPages.length));
  }

  const markupOnly = html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ');
  const imgTags = [...markupOnly.matchAll(/<img\b[^>]*>/gi)].map(x => attrs(x[0]));
  const missingAlt = imgTags.filter(a => !a.alt || !a.alt.trim());
  check(missingAlt.length === 0, `${page.file}: all img tags have non-empty alt text`, `${missingAlt.length} missing of ${imgTags.length}`);
  const dimless = imgTags.filter(a => !(Number(a.width) > 0 && Number(a.height) > 0));
  warn(dimless.length === 0, `${page.file}: some images omit width/height`, `${dimless.length} images`);

  const footerMatch = /<footer\b[\s\S]*?<\/footer>/i.exec(html);
  const footerHtml = footerMatch ? footerMatch[0] : '';
  const footerAnchors = [...footerHtml.matchAll(/<a\b[^>]*>/gi)].map(x => attrs(x[0]));
  const missingFooterProfiles = VERIFIED_PROFILES.filter(u => !footerAnchors.some(a => a.href === u && /\bme\b/.test(a.rel || '') && a.target === '_blank'));
  check(footerHtml.length > 0 && missingFooterProfiles.length === 0, `${page.file}: footer links all verified profiles with rel=me`, missingFooterProfiles.join(', '));

  pageResults.push({ file: page.file, title, desc, canonical, ldNodes: nodes.length, html });
}

// Cross-page uniqueness and consistency.
const titleSet = new Set(pageResults.map(p => p.title));
const descSet = new Set(pageResults.map(p => p.desc));
check(titleSet.size === pageResults.length, 'All static page titles are unique', String(titleSet.size));
check(descSet.size === pageResults.length, 'All static page meta descriptions are unique', String(descSet.size));
check(pageResults.some(p => p.file === 'about/index.html' && /ProfilePage/.test(p.html)), 'ProfilePage implemented on About page', '');
check(pageResults.some(p => p.file === 'index.html' && /"@type":"WebPage"/.test(p.html)), 'WebPage implemented on homepage', '');

// Internal links and local assets in static pages.
const STATIC_ROUTES = new Map(PAGES.map(p => [p.url.replace(BASE, '') || '/', p.file]));
STATIC_ROUTES.set('/privacy', 'privacy.html');
STATIC_ROUTES.set('/admin', 'admin/index.html');
STATIC_ROUTES.set('/404', '404.html');
const brokenInternal = [];
const checkedRoutes = new Set();
for (const p of pageResults) {
  for (const m of p.html.matchAll(/<a\b[^>]*>/gi)) {
    const a = attrs(m[0]);
    const href = a.href || '';
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) continue;
    if (/^https?:\/\//i.test(href)) continue;
    const pathOnly = href.split('#')[0].split('?')[0] || '/';
    if (pathOnly.startsWith('/assets/')) {
      if (!fs.existsSync(path.join(ROOT, pathOnly.slice(1)))) brokenInternal.push(`${p.file} -> ${href}`);
      continue;
    }
    if (pathOnly.startsWith('/blog')) continue;
    if (!STATIC_ROUTES.has(pathOnly)) brokenInternal.push(`${p.file} -> ${href}`);
    checkedRoutes.add(pathOnly);
  }
  for (const m of p.html.matchAll(/<(?:img|script|link)\b[^>]*>/gi)) {
    const a = attrs(m[0]);
    const url = a.src || (/\bstylesheet\b/i.test(a.rel || '') ? a.href : '') || '';
    if (!url || !url.startsWith('/') || url.startsWith('//')) continue;
    const pathOnly = url.split('#')[0].split('?')[0];
    if (!fs.existsSync(path.join(ROOT, pathOnly.slice(1)))) brokenInternal.push(`${p.file} -> asset ${url}`);
  }
}
check(brokenInternal.length === 0, 'No broken internal links or assets in static pages', brokenInternal.join(' | '));

// Internal linking and legal-page discoverability.
const servicesPage = read('services/index.html');
const serviceMoreAnchors = [...servicesPage.matchAll(/<a\b[^>]*\bservice-more\b[^>]*>/g)]
  .map(m => (/href="([^"]+)"/.exec(m[0]) || [])[1]);
check(!/<span\b[^>]*\bservice-more\b/.test(servicesPage), 'services: service-more labels are not dead spans', '');
check(serviceMoreAnchors.length === 6 && serviceMoreAnchors.every(h => ['/projects', '/blog', '/contact'].includes(h)), 'services: all 6 service-more labels link to real pages', JSON.stringify(serviceMoreAnchors));
for (const file of pageResults.map(p => p.file)) {
  check(/href="\/privacy-policy"/.test(read(file)), `${file}: links to separate Blog Agent privacy policy`, '');
}

// Case-study discoverability from /projects.
const CASE_STUDY_PAGES = PAGES.filter(p => p.caseStudy);
const CASE_STUDY_ROUTES = CASE_STUDY_PAGES.map(p => p.url.replace(BASE, ''));
const projectsHtml = pageResults.find(p => p.file === 'projects/index.html')?.html || '';
check(/id="case-studies"/.test(projectsHtml), '/projects: case-studies section present', '');
const missingCaseLinks = CASE_STUDY_PAGES.filter(p => !projectsHtml.includes(`href="${p.url.replace(BASE, '')}"`));
check(missingCaseLinks.length === 0, '/projects: links to all five case-study pages', missingCaseLinks.map(p => p.url).join(', '));

// Check generated sitemap page list and API robots rules.
const sitemapSrc = read('api/sitemap.js');
const genSitemapSrc = read('scripts/generate-sitemap.js');
const sitemapChecks = [
  ["api/sitemap.js includes /about without trailing slash", /url:\s*'\/about'/.test(sitemapSrc) && !/url:\s*'\/about\/'/.test(sitemapSrc)],
  ["api/sitemap.js includes /privacy", /url:\s*'\/privacy'/.test(sitemapSrc)],
  ["api/sitemap.js uses production base", sitemapSrc.includes("https://naina-jangra.vercel.app")],
  ["api/sitemap.js has OAI-SearchBot group", /User-agent:\s*OAI-SearchBot[\s\S]*?Allow:\s*\//.test(sitemapSrc)],
  ["api/sitemap.js has separate GPTBot group", /User-agent:\s*GPTBot[\s\S]*?Allow:\s*\//.test(sitemapSrc)],
  ["api/sitemap.js allows Googlebot and Bingbot", /User-agent:\s*Googlebot[\s\S]*?Allow:\s*\//.test(sitemapSrc) && /User-agent:\s*Bingbot[\s\S]*?Allow:\s*\//.test(sitemapSrc)],
  ["scripts/generate-sitemap.js static routes match API (privacy + no trailing slashes)", /url:\s*'\/privacy'/.test(genSitemapSrc) && !/url:\s*'\/about\/'/.test(genSitemapSrc)],
  ...CASE_STUDY_ROUTES.flatMap(route => [
    [`api/sitemap.js includes case study ${route}`, sitemapSrc.includes(`url: '${route}'`)],
    [`scripts/generate-sitemap.js includes case study ${route}`, genSitemapSrc.includes(`url: '${route}'`)]
  ])
];
sitemapChecks.forEach(([label, ok]) => check(ok, label, ''));
const sitemapStaticUrls = src => [...src.matchAll(/\{\s*url:\s*'([^']+)'/g)].map(m => m[1]);
const apiStaticUrls = sitemapStaticUrls(sitemapSrc);
const genStaticUrls = sitemapStaticUrls(genSitemapSrc);
check(JSON.stringify(apiStaticUrls) === JSON.stringify(genStaticUrls), 'sitemap static page lists match between API and generator', `${apiStaticUrls.length} vs ${genStaticUrls.length}`);
check(CASE_STUDY_ROUTES.every(r => apiStaticUrls.includes(r)), 'sitemap static list includes all case-study routes', CASE_STUDY_ROUTES.join(', '));

// robots.txt parsing.
const robots = read('robots.txt');
const groups = [];
let current = null;
for (const raw of robots.split(/\r?\n/)) {
  const line = raw.replace(/#.*$/, '').trim();
  if (!line) continue;
  const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line);
  if (!m) continue;
  const key = m[1].toLowerCase();
  const val = m[2].trim();
  if (key === 'user-agent') {
    if (!current || current.agents.length && current.rules.length) { current = { agents: [], rules: [] }; groups.push(current); }
    current.agents.push(val);
  } else if (current) {
    current.rules.push({ key, val });
  }
}
function groupFor(agent) {
  return groups.find(g => g.agents.some(a => a.toLowerCase() === agent.toLowerCase()));
}
function allowsRoot(group) {
  return !!group && group.rules.some(r => r.key === 'allow' && r.val === '/') && !group.rules.some(r => r.key === 'disallow' && r.val === '/');
}
check(allowsRoot(groupFor('*')), 'robots.txt: wildcard allows public site', '');
for (const agent of ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'GPTBot']) {
  const g = groupFor(agent);
  check(allowsRoot(g), `robots.txt: ${agent} group allows /`, g ? JSON.stringify(g.rules) : 'missing group');
}
const oai = groupFor('OAI-SearchBot');
const gpt = groupFor('GPTBot');
check(!!oai && !!gpt && oai !== gpt, 'robots.txt: GPTBot settings kept separate from OAI-SearchBot', '');
check(!/\bDisallow:\s*(?:\/\*|\/assets|.*\.(?:css|js|jpg|jpeg|png|webp|svg))/i.test(robots), 'robots.txt: CSS, JS and images are not blocked', '');
check(/\bSitemap:\s*https:\/\/naina-jangra\.vercel\.app\/sitemap\.xml/i.test(robots), 'robots.txt: production sitemap declared', '');
for (const g of groups) {
  for (const r of g.rules) {
    if (r.key === 'disallow' && r.val === '/') errors.push(`robots.txt: blocks all crawling for ${g.agents.join(', ')}`);
  }
}

// Preview deployment URLs must not appear in canonical/OG/schema markup.
const allPageHtml = pageResults.map(p => p.html).join('\n');
check(!/https?:\/\/naina-portfolio-[a-z0-9-]+\.vercel\.app/i.test(allPageHtml), 'No old preview deployment URL used in pages', '');

// Proper 404 page.
const notFound = read('404.html');
const nfMeta = metas(notFound);
check(/<title>Page Not Found \| Naina Jangra<\/title>/i.test(notFound), '404: helpful branded title', titleOf(notFound));
check(/^noindex,follow$/.test(nfMeta.robots || ''), '404: noindex,follow robots directive', nfMeta.robots || '');
check((nfMeta.description || '').length >= 70, '404: meta description present', nfMeta.description || '');
check(['/', '/projects', '/blog', '/about', '/skills', '/journey', '/services', '/contact'].every(h => notFound.includes(`href="${h}"`)), '404: helpful internal recovery links', '');
check(!/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(notFound), '404: uses local fonts (no third-party font request)', '');
check(!/noindex/.test((nfMeta.robots || '').replace('noindex,follow', '')), '404: no conflicting robots directives', nfMeta.robots || '');

// Blog renderer identity / schema consistency.
const blogSrc = read('api/blog.js');
const blogChecks = [
  ["api/blog.js Person name = Naina Jangra", /name:\s*'Naina Jangra'[\s\S]{0,80}alternateName:\s*'Naina Devi'/.test(blogSrc) || (/'@type':\s*'Person'[\s\S]*?name:\s*'Naina Jangra'/.test(blogSrc) && /alternateName:\s*'Naina Devi'/.test(blogSrc))],
  ["api/blog.js Person @id reuses /#person", blogSrc.includes('const PERSON_ID = `${BASE_URL}/#person`')],
  ["api/blog.js has BlogPosting schema", blogSrc.includes("'@type': 'BlogPosting'")],
  ["api/blog.js has BreadcrumbList schema", blogSrc.includes("'@type': 'BreadcrumbList'")],
  ["api/blog.js uses en_IN locale", blogSrc.includes('content="en_IN"')],
  ["api/blog.js author box identifies Naina Jangra", /Naina Jangra is a BCA student at MDU University/.test(blogSrc) && /<h4>Naina Jangra<\/h4>/.test(blogSrc)],
  ["api/blog.js footer links /skills and /privacy-policy", /const SITE_FOOTER = `[\s\S]*?href="\/skills"[\s\S]*?href="\/privacy-policy"/.test(blogSrc)],
  ["api/blog.js includes sameAs Blogger profile", blogSrc.includes('https://nainajangra.blogspot.com/')],
  ["api/blog.js external references render with safe rel", /renderReferences[\s\S]*?noopener noreferrer/.test(blogSrc)]
];
blogChecks.forEach(([label, ok]) => check(ok, label, ''));
const siteFooterMatch = /const SITE_FOOTER = `([\s\S]*?)`;/.exec(blogSrc);
const blogFooterHtml = siteFooterMatch ? siteFooterMatch[1] : '';
const blogFooterAnchors = [...blogFooterHtml.matchAll(/<a\b[^>]*>/gi)].map(x => attrs(x[0]));
const missingBlogProfiles = VERIFIED_PROFILES.filter(u => !blogFooterAnchors.some(a => a.href === u && /\bme\b/.test(a.rel || '') && a.target === '_blank'));
check(blogFooterHtml.length > 0 && missingBlogProfiles.length === 0, 'api/blog.js SITE_FOOTER links verified profiles with rel=me', missingBlogProfiles.join(', '));

// External profile / search submission docs and optional IndexNow script.
for (const doc of ['docs/GEO_PROFILE_DESCRIPTIONS.md', 'docs/SEARCH_ENGINE_SUBMISSION.md']) {
  check(fs.existsSync(path.join(ROOT, doc)), `${doc}: present`, '');
}

const report = {
  generatedAt: new Date().toISOString(),
  baseUrl: BASE,
  passed,
  errors,
  warnings,
  pages: pageResults.map(p => ({ file: p.file, title: p.title, descLength: p.desc.length, canonical: p.canonical, jsonLdNodes: p.ldNodes })),
  robotsGroups: groups.map(g => ({ agents: g.agents, rules: g.rules }))
};

if (process.argv.includes('--json')) console.log(JSON.stringify(report, null, 2));
else {
  console.log(`GEO/AEO audit: ${passed} passed, ${errors.length} failed, ${warnings.length} warnings`);
  if (warnings.length) console.log('\nWarnings:\n- ' + warnings.join('\n- '));
  if (errors.length) console.log('\nFailures:\n- ' + errors.join('\n- '));
  if (!errors.length) console.log('\nAll checks passed for local static site, robots, sitemap config, 404 and blog renderer identity.');
}
process.exit(errors.length ? 1 : 0);
