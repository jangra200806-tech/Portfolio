# Draft 06 — My Website Development and SEO Case Study

**Status:** Draft only — not published, not sent or submitted anywhere. Explicit approval required before publishing or pitching.  
**Primary use:** Guest-contribution sample/pitch base (adapt for Smashing Magazine, A List Apart or Hongkiat), or publish on the portfolio blog first and pitch an adapted original angle.  
**Do not cross-post identical text.** If a version is published on the portfolio, use that as the canonical source for any later repost.

- **SEO title (52 chars):** Building a Portfolio with SEO Built In: A Case Study
- **Meta description (141 chars):** How I built a static-first portfolio on Vercel and added metadata, structured data, sitemaps and repeatable checks without inventing results.
- **Primary search intent:** portfolio website SEO case study / static site SEO checklist
- **Suggested tags:** `webdev`, `seo`, `vercel`, `casestudy`, `structureddata`

---

Most portfolio case studies begin with a design. Mine began with a problem: how do you make a personal website that is easy to maintain, clear to visitors and technically sound for search engines, without overengineering it?

I am Naina Devi (Naina Jangra), a BCA student at MDU University in Kaithal, Haryana, learning web development, AI and digital marketing. My portfolio at [naina-jangra.vercel.app](https://naina-jangra.vercel.app/) is a small, real project with live pages, a blog and connected projects. This case study explains how it was built and what I would check next.

## Starting point and constraints

I needed the site to do four jobs:

1. Present my background clearly on an [about page](https://naina-jangra.vercel.app/about).
2. Show live work on a [projects page](https://naina-jangra.vercel.app/projects).
3. Publish original explanations on a [blog](https://naina-jangra.vercel.app/blog).
4. Give visitors a simple way to make contact.

The constraints were practical:

- I was building and maintaining the site alongside studies, so it had to stay simple.
- It needed to work on mobile.
- It needed to launch quickly on a free/low-cost workflow.
- I did not have a marketing team, a large content library or verified traffic data to boast about.

That led to a static-first approach with a small serverless layer.

## Architecture: static first, dynamic only where needed

The core pages use HTML, CSS and JavaScript and are hosted on Vercel. Git and GitHub provide the deployment workflow: I make a change locally, commit it, push it and review the resulting deployment.

I kept the page structure deliberately simple:

- Static pages for home, about, services, skills, journey, projects, blog index, contact and privacy.
- Clear navigation shared across pages.
- Responsive layouts and readable typography.
- Descriptive image alt text for screenshots and project visuals.

The blog is the dynamic part. Rather than turning the entire site into a large application, I used serverless endpoints to handle blog content and sitemap generation. The page rendering stays separate from the content source, so I can add articles without rebuilding the whole site structure.

This split gave me a useful rule for a small project: **use the simplest tool that can do the job, then add complexity only when the content needs it.**

## SEO built into the template, not bolted on later

The biggest lesson from this project is that SEO is easier when it is part of the build, not an afterthought.

Each public page includes:

- A unique, descriptive title
- Its own meta description
- Exactly one `<h1>`
- A self-referencing canonical URL on the production domain
- Matching `og:url` and social sharing metadata
- Valid JSON-LD structuring the content

Depending on the page type, the structured data describes the site, the person, the page, the profile, breadcrumbs, FAQs, the blog collection and individual blog posts. Every fact in the markup should also appear visibly on the page. If the two disagree, the markup needs fixing.

For example:

- The home page describes the site and its author.
- The about page contains profile and FAQ information.
- Each blog post is marked up as a blog posting.
- The blog index presents a list of articles.

I also created `robots.txt`, a dynamic `sitemap.xml` and an `llms.txt` file that clearly states the official identity and domain. The sitemap is generated from the live public content rather than edited by hand.

## Making content findable

I treated each article as a way to answer one specific question. Early articles covered topics I was actually learning, such as:

- [What is SEO and how does it work?](https://naina-jangra.vercel.app/blog/what-is-seo-and-how-does-it-work-a-simple-guide)
- [What is ChatGPT and how does it work?](https://naina-jangra.vercel.app/blog/what-is-chatgpt-and-how-does-it-actually-work)
- [How to make your own chatbot with AI](https://naina-jangra.vercel.app/blog/how-to-make-your-own-chatbot-with-ai)

Each page gets a clear title, description and structure. Internal links connect related material where it helps the reader move from a simple explanation to a practical next step.

I also use the same identity everywhere: **Naina Devi (Naina Jangra)**. Link-worthy profiles should point to the production domain, not an old preview URL. That consistency matters for both readers and search engines.

## Repeatable checks instead of memory

One person cannot remember every metadata field on every page. I automated the repetitive checks.

I use two read-only audits:

1. **Local GEO/AEO audit** — checks static pages, robots, sitemap configuration, blog renderer identity and basic SEO/GEO consistency.
2. **Live site audit** — fetches public pages and sitemap URLs, follows real responses and checks titles, descriptions, canonical URLs, Open Graph, JSON-LD, robots, `llms.txt` and same-site links.

At the time of writing — **22 December 2026** — the live audit covered **19 public pages**:

- **162 checks passed, 0 failed**
- All 19 sitemap URLs returned HTTP 200
- All 19 pages had self-referencing canonicals and matching `og:url`
- All 19 had one `<h1>` and valid JSON-LD
- **63** same-site links/assets were checked with **0 broken**
- `/api/auto-post` correctly returned 401 without authorisation
- An unknown URL correctly returned 404

These are checks of technical correctness, not ranking claims. I did not have verified traffic or ranking data to report, so I have not made any up.

## What I would improve next

A technical audit is a baseline, not a finish line. The next improvements are:

- Submit and verify the site in Search Console and Bing Webmaster Tools.
- Use real query and impression data to choose future article topics.
- Improve internal links between the most relevant blog articles and project pages.
- Review content freshness and update outdated explanations.
- Keep testing the project links and external profiles so no stale URLs survive.
- Measure usefulness through real questions, replies and Search Console data rather than vanity numbers.

## Three lessons for small sites

1. **Design decisions and SEO decisions happen together.** Page purpose, heading structure and metadata should be planned before writing the content.
2. **Canonical discipline is essential.** Preview URLs are for testing; the production domain belongs in canonical tags, sitemaps and structured data.
3. **Automate the boring checks, not the judgement.** Scripts can catch missing canonicals and broken links. They cannot judge whether a page is useful, honest or clear.

You can see the live site at [naina-jangra.vercel.app](https://naina-jangra.vercel.app/), explore the [projects](https://naina-jangra.vercel.app/projects) and read the [blog](https://naina-jangra.vercel.app/blog).

---

## Author bio

**Naina Devi (Naina Jangra)** is an aspiring web developer, AI enthusiast and digital creator from Kaithal, Haryana, India. She is pursuing a BCA at MDU University and learning digital marketing with AI. She builds responsive websites and writes practical guides on web development, AI tools and SEO.

[Portfolio](https://naina-jangra.vercel.app/) · [About](https://naina-jangra.vercel.app/about) · [Projects](https://naina-jangra.vercel.app/projects) · [Blog](https://naina-jangra.vercel.app/blog) · [Contact](https://naina-jangra.vercel.app/contact)
