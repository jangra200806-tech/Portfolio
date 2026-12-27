#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..', '..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const write = (rel, content) => fs.writeFileSync(path.join(ROOT, rel), content, 'utf8');

function eolOf(html) {
  return html.includes('\r\n') ? '\r\n' : '\n';
}
function withEol(value, html) {
  return value.replace(/\n/g, eolOf(html));
}

function replaceExact(rel, html, from, to, expectedCount = 1) {
  const source = withEol(from, html);
  const target = withEol(to, html);
  const count = html.split(source).length - 1;
  if (count !== expectedCount) {
    throw new Error(`${rel}: expected ${expectedCount} occurrence(s), found ${count}: ${source.slice(0, 90)}`);
  }
  return html.split(source).join(target);
}

const staticPages = [
  'index.html',
  'about/index.html',
  'services/index.html',
  'skills/index.html',
  'journey/index.html',
  'projects/index.html',
  'contact/index.html',
  'privacy.html',
  'privacy-policy.html',
  '404.html'
];

const genericFrom = [
  '<a href="/privacy-policy">Privacy Policy</a>',
  '© 2026 Naina Jangra.',
  'Portrait of Naina Devi (Naina Jangra), aspiring web developer and AI enthusiast from Kaithal, Haryana',
  'content="https://naina-jangra.vercel.app/assets/images/blog/naina-portrait.webp"'
];
const genericTo = [
  '<a href="/privacy">Privacy Policy</a>',
  '© 2026 Naina Devi (Naina Jangra).',
  'Naina Devi (Naina Jangra), aspiring web developer, AI enthusiast and digital creator from Kaithal, Haryana',
  'content="https://naina-jangra.vercel.app/assets/images/blog/blog-og.jpg"'
];

const outputs = new Map();
for (const rel of staticPages) {
  let html = read(rel);

  // Footer privacy route, visible identity and social image metadata.
  for (let i = 0; i < genericFrom.length; i++) {
    const count = html.split(genericFrom[i]).length - 1;
    if (count > 0) html = html.split(genericFrom[i]).join(genericTo[i]);
  }

  // Replace the portrait social image dimensions with the 1200x630 OG card dimensions.
  html = html.replace(/<meta\b[^>]*>/gi, tag => {
    if (/\b(?:property|name)\s*=\s*["']og:image:width["']/i.test(tag)) return tag.replace(/content=["']\d+["']/i, 'content="1200"');
    if (/\b(?:property|name)\s*=\s*["']og:image:height["']/i.test(tag)) return tag.replace(/content=["']\d+["']/i, 'content="630"');
    if (/\b(?:property|name)\s*=\s*["']og:image:type["']/i.test(tag)) return tag.replace(/content=["'][^"']*["']/i, 'content="image/jpeg"');
    return tag;
  });

  // Add manifest and real favicon assets without removing existing inline icons.
  if (!html.includes('href="/manifest.json"')) {
    const extraHead = '<link rel="manifest" href="/manifest.json">\n<link rel="icon" href="/favicon.ico" sizes="any">\n<link rel="apple-touch-icon" href="/assets/images/icons/apple-touch-icon.png">\n';
    html = replaceExact(rel, html, '</head>', extraHead + '</head>');
  }

  if (rel === 'index.html') {
    html = replaceExact(
      rel,
      html,
      '<a class="btn ghost" href="/admin">',
      '<a class="btn ghost" href="/admin" rel="nofollow">'
    );
    html = replaceExact(
      rel,
      html,
      '<h2>Who is <span class="gr">Naina Jangra</span>?</h2>',
      '<h2>Who is <span class="gr">Naina Devi (Naina Jangra)</span>?</h2>'
    );
    html = replaceExact(
      rel,
      html,
      '<p>Naina Jangra is an aspiring web developer, AI enthusiast and digital creator from Kaithal, Haryana, India.',
      '<p>Naina Devi, also known as Naina Jangra, is an aspiring web developer, AI enthusiast and digital creator from Kaithal, Haryana, India.'
    );
    html = replaceExact(
      rel,
      html,
      '<summary>Who is Naina Jangra?</summary>',
      '<summary>Who is Naina Devi (Naina Jangra)?</summary>'
    );
    html = replaceExact(
      rel,
      html,
      '<a href="/about#faq">Read the full FAQ about Naina Jangra →</a>',
      '<a href="/about#faq">Read the full FAQ about Naina Devi (Naina Jangra) →</a>'
    );
    // Add real static-page links to the footer while keeping the single-page navigation intact.
    html = replaceExact(
      rel,
      html,
      '<div class="soc">\n  <a href="https://github.com/jangra200806-tech" target="_blank" rel="noopener">GitHub</a>',
      '<div class="soc">\n  <a href="/about">About</a>\n  <a href="/services">Services</a>\n  <a href="/skills">Skills</a>\n  <a href="/journey">Journey</a>\n  <a href="/projects">Projects</a>\n  <a href="/blog">Blog</a>\n  <a href="/contact">Contact</a>\n  <a href="https://github.com/jangra200806-tech" target="_blank" rel="noopener me">GitHub</a>'
    );
    html = html
      .replace('<a href="https://www.linkedin.com/in/nainajangra/" target="_blank" rel="noopener">LinkedIn</a>', '<a href="https://www.linkedin.com/in/nainajangra/" target="_blank" rel="noopener me">LinkedIn</a>')
      .replace('<a href="https://www.instagram.com/nainajangra" target="_blank" rel="noopener">Instagram</a>', '<a href="https://www.instagram.com/nainajangra" target="_blank" rel="noopener me">Instagram</a>');
  }

  if (rel === 'about/index.html') {
    html = replaceExact(
      rel,
      html,
      '<h1 class="abig"><span class="grad">About</span> Naina Jangra</h1>',
      '<h1 class="abig"><span class="grad">About</span> Naina Devi (Naina Jangra)</h1>'
    );
    html = replaceExact(
      rel,
      html,
      "I'm Naina Jangra — an aspiring web developer, AI enthusiast and digital creator from Kaithal, Haryana.",
      "I'm Naina Devi, also known as Naina Jangra — an aspiring web developer, AI enthusiast and digital creator from Kaithal, Haryana."
    );
    html = replaceExact(
      rel,
      html,
      '<h2 id="bio-title">Who is <span class="grad">Naina Jangra</span>?</h2>',
      '<h2 id="bio-title">Who is <span class="grad">Naina Devi (Naina Jangra)</span>?</h2>'
    );
    html = replaceExact(
      rel,
      html,
      '<p class="lead">Naina Jangra is an aspiring web developer, AI enthusiast and digital creator from Kaithal, Haryana, India.',
      '<p class="lead">Naina Devi, also known as Naina Jangra, is an aspiring web developer, AI enthusiast and digital creator from Kaithal, Haryana, India.'
    );
    html = replaceExact(
      rel,
      html,
      'Frequently asked questions about <span class="grad">Naina Jangra</span>',
      'Frequently asked questions about <span class="grad">Naina Devi (Naina Jangra)</span>'
    );
    html = replaceExact(
      rel,
      html,
      '<article class="geo-faq-item"><h3>What is Naina Jangra studying?</h3><p>Naina Jangra is pursuing a BCA at MDU University and learning digital marketing with AI while building responsive websites, AI chatbots and games for local businesses.</p></article>',
      '<article class="geo-faq-item"><h3>Who is Naina Devi?</h3><p>Naina Devi, also known as Naina Jangra, is an aspiring web developer, AI enthusiast and digital creator from Kaithal, Haryana, India. She is pursuing a BCA at MDU University and learning digital marketing with AI.</p></article>'
    );
    html = replaceExact(
      rel,
      html,
      '<p><strong>Official portfolio:</strong> <a href="https://naina-jangra.vercel.app/">https://naina-jangra.vercel.app/</a></p>',
      '<p><strong>Official portfolio:</strong> <a href="https://naina-jangra.vercel.app/">Naina\'s official portfolio website</a></p>'
    );
    html = replaceExact(
      rel,
      html,
      '<a href="https://naina-jangra.vercel.app/">https://naina-jangra.vercel.app/</a>',
      '<a href="https://naina-jangra.vercel.app/">the official portfolio website</a>'
    );

    const dataImgs = html.match(/<img\b[^>]*src="data:image\/webp;base64,[^"]*"[^>]*>/gi) || [];
    if (dataImgs.length !== 1) throw new Error(`${rel}: expected 1 data-URI image, found ${dataImgs.length}`);
    html = html.replace(
      dataImgs[0],
      '<img src="/assets/images/blog/naina-portrait.webp" alt="Naina Devi (Naina Jangra), aspiring web developer, AI enthusiast and digital creator from Kaithal, Haryana" width="600" height="600" loading="eager" fetchpriority="high" decoding="async">'
    );
  }

  if (rel === 'projects/index.html') {
    html = replaceExact(
      rel,
      html,
      '</span></div>\n  <div class="pjrail" id="pjrail"',
      '</span></div>\n  <h2 class="rv" style="font-size:1.35rem;margin:22px 0 6px">Selected projects</h2>\n  <div class="pjrail" id="pjrail"'
    );
    const replacements = [
      '<img src="/assets/images/perf/project-maa-mansa-1-daeed12c.jpg" alt="Maa Mansa Devi Glass Works home page with windows and doors slider" width="760" height="427" loading="lazy" decoding="async">',
      '<img src="/assets/images/projects/proj_4.webp" alt="Exotic Hair and Beauty Salon website preview with salon services and contact section" width="600" height="274" loading="lazy" decoding="async">',
      '<img src="/assets/images/projects/proj_8.webp" alt="Quizzy Class interactive quiz game preview" width="600" height="311" loading="lazy" decoding="async">'
    ];
    const dataImgs = html.match(/<img\b[^>]*src="data:image\/webp;base64,[^"]*"[^>]*>/gi) || [];
    if (dataImgs.length !== 3) throw new Error(`${rel}: expected 3 data-URI images, found ${dataImgs.length}`);
    dataImgs.forEach((tag, i) => { html = html.replace(tag, replacements[i]); });
  }

  if (rel === 'services/index.html') {
    html = replaceExact(
      rel,
      html,
      '  <p class="lead rv">From building websites to managing your social presence — I help local businesses grow online with practical, modern solutions.</p>\n  \n  <div class="services-grid">',
      '  <p class="lead rv">From building websites to managing your social presence — I help local businesses grow online with practical, modern solutions.</p>\n  <h2 class="rv" style="font-size:1.35rem;margin:26px 0 8px">Services at a glance</h2>\n  \n  <div class="services-grid">'
    );
  }

  if (rel === 'skills/index.html') {
    html = replaceExact(
      rel,
      html,
      '  <p class="lead rv">Tools and technologies I use to build websites, AI chatbots, and digital marketing solutions. Always learning, always building.</p>\n\n  <div class="skills-category-title rv">Frontend & Development</div>',
      '  <p class="lead rv">Tools and technologies I use to build websites, AI chatbots, and digital marketing solutions. Always learning, always building.</p>\n  <h2 class="rv" style="font-size:1.35rem;margin:26px 0 8px">Skills and tools I use</h2>\n\n  <div class="skills-category-title rv">Frontend & Development</div>'
    );
  }

  if (rel === 'journey/index.html') {
    html = replaceExact(
      rel,
      html,
      "  <p class=\"lead rv\">From a small town in Haryana to building digital solutions — here's how it started and where I'm heading.</p>\n\n  <div class=\"tl\" role=\"list\"",
      "  <p class=\"lead rv\">From a small town in Haryana to building digital solutions — here's how it started and where I'm heading.</p>\n  <h2 class=\"rv\" style=\"font-size:1.35rem;margin:26px 0 8px\">Education, training and experience</h2>\n\n  <div class=\"tl\" role=\"list\""
    );
  }

  if (rel === 'contact/index.html') {
    html = replaceExact(
      rel,
      html,
      '<div class="cimg rv"><span>💬</span><img src="assets/images/contact.webp" alt="Contact illustration" width="460" height="460" loading="lazy" decoding="async"></div>',
      '<div class="cimg rv"><span>💬</span><img src="/assets/images/contact.webp" alt="Contact illustration" width="460" height="460" loading="lazy" decoding="async"></div>'
    );
    html = replaceExact(
      rel,
      html,
      '    <p class="lead rv">Need a website, chatbot or social media help? Send me a message and I will reply soon.</p>\n    <div class="ct">',
      '    <p class="lead rv">Need a website, chatbot or social media help? Send me a message and I will reply soon.</p>\n    <h2 class="rv" style="font-size:1.35rem;margin:26px 0 8px">Contact options</h2>\n    <div class="ct">'
    );
  }

  if (rel === 'privacy.html') {
    html = replaceExact(
      rel,
      html,
      'This is the personal portfolio website of Naina Jangra, a BCA student and website developer from Kaithal, Haryana.',
      'This is the personal portfolio website of Naina Devi (Naina Jangra), a BCA student and website developer from Kaithal, Haryana.'
    );
    html = replaceExact(
      rel,
      html,
      'Last updated: December 16, 2026',
      'Last updated: December 25, 2026'
    );
    html = replaceExact(
      rel,
      html,
      '<a href="/privacy-policy" style="color:var(--ac)">Privacy Policy</a>',
      '<a href="/privacy-policy" style="color:var(--ac)">Blog Agent Privacy Policy</a>'
    );
  }

  if (rel === 'privacy-policy.html') {
    html = replaceExact(
      rel,
      html,
      '<a href="/privacy-policy" class="on">Privacy Policy</a>',
      '<a href="/privacy-policy" class="on">Blog Agent Privacy</a>'
    );
    html = replaceExact(
      rel,
      html,
      '<a href="/privacy-policy" style="color:var(--ac)">Privacy Policy</a>',
      '<a href="/privacy-policy" style="color:var(--ac)">Blog Agent Privacy Policy</a>'
    );
  }

  outputs.set(rel, html);
  console.log('prepared', rel);
}

for (const [rel, html] of outputs) write(rel, html);
console.log('Static SEO patch applied.');
