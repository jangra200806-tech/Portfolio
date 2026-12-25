# Draft 01 — How I Built My Personal Portfolio Website Using Vercel

**Status:** Draft only — not published. Explicit approval required before posting.  
**Primary platform:** DEV Community (`https://dev.to/new`)  
**Phase 2 selection (24 Dec 2026):** Selected as the best existing draft for DEV Community. Identity aligned to the public name **Naina Jangra**; contextual portfolio links reviewed. Still draft only — no publication, submission or profile edit made.  
**Cross-posting rule:** If adapted for Hashnode or Medium later, point the canonical URL to the first published version or rewrite enough that it is not duplicate content.

- **SEO title (44 chars):** How I Built My Portfolio Website With Vercel
- **Meta description (150 chars):** A practical walkthrough of how I built my personal portfolio with HTML, CSS, JavaScript and Vercel, plus the launch checks I ran before publishing it.
- **Primary search intent:** developers and students wanting to build/deploy a simple personal portfolio on Vercel
- **Suggested tags:** `webdev`, `vercel`, `portfolio`, `seo`, `beginners`

---

## Why I built a portfolio instead of waiting for the perfect design

I am Naina Jangra, a BCA student at MDU University in Kaithal, Haryana. I am learning web development, AI tools and digital marketing with AI. I built my portfolio because I needed one place where a potential client, teacher or employer could see what I can actually do — not just a list of skills.

My goals were simple:

1. Show my work with live links.
2. Explain who I am and what I am learning.
3. Publish short, useful articles.
4. Make it easy to contact me.
5. Keep the site fast, tidy and easy for me to maintain.

This is how I built and launched it using Vercel, and what I would check if I were starting again.

## Step 1: Plan the pages before choosing tools

I started with a short page list:

- Home — quick introduction and highlights
- About — biography, education, FAQ and official links
- Services — what I can help with
- Skills — tools and areas I am learning
- Journey — my learning path
- Projects — live examples of my work
- Blog — articles and guides
- Contact — ways to reach me

That list kept me from turning the homepage into a long, confusing page. Each page now has one job, and the navigation tells visitors what to expect.

## Step 2: Start static

My first version used plain HTML, CSS and JavaScript. I did not need a large framework for a personal site. Static pages are easy to host, quick to load and simple to edit when I only have a small amount of time between classes.

I focused on the basics:

- A clear heading and short intro on each page
- Responsive layouts that work on a phone
- Consistent colours and typography
- Descriptive alt text for screenshots and profile images
- Navigation that behaves the same on every page

I also made sure each page had a useful title and meta description. Those are small details, but they help search engines understand what a page is about.

## Step 3: Add the blog only when it has a purpose

I did not want a “blog” link that led to an empty page. When I added articles, I kept the pages static and used small serverless endpoints for the dynamic blog pieces. The blog content lives in a database, while the public pages are rendered when someone requests them.

That setup let me keep the site lightweight without giving up a content system. I also made a dynamic sitemap so new public articles can be discovered without me manually editing a list every time.

If you are building your first portfolio, my advice is to earn the complexity. Start with pages you can update confidently. Add a database or an automated blog only when the content actually needs it.

## Step 4: Deploy through Git

I keep the code in a GitHub repository and connected that repository to Vercel. The workflow is straightforward:

1. Edit the files locally.
2. Commit and push to GitHub.
3. Let Vercel create a deployment.
4. Open the deployment and check the pages.
5. Promote only when the checks pass.

Vercel serves my static pages and runs the serverless functions under `/api`. Environment variables keep API keys out of the repository. I would never commit tokens, OAuth secrets or service keys — and I treat “it works on a preview URL” as a test, not a launch.

One important habit: **use the production domain in canonical URLs, Open Graph tags, the sitemap and structured data.** A preview URL is fine for checking a change, but it should not become the address search engines index.

## Step 5: Do the boring launch checks

Before calling the site finished, I checked:

- Every public page returns HTTP 200.
- Each page has one clear `<h1>`.
- Titles are unique and not too long.
- Meta descriptions are unique and descriptive.
- Each page has a self-referencing canonical URL.
- `og:url` matches the canonical.
- JSON-LD is valid on every page.
- `sitemap.xml` lists only live public URLs.
- `robots.txt` allows public pages and blocks private areas.
- Internal navigation and project links work.
- A missing page returns a proper 404.
- Protected API routes do not expose responses without authorisation.

I turned these into a small read-only audit script. I run it locally and against the live site. It will never replace human review, but it catches forgotten canonical tags, broken links and malformed schema before I ask someone else to visit.

## What I would do differently next time

I would write the page plan and metadata plan at the very beginning, not after the design. I would also add a content calendar sooner so the blog gets consistent attention.

Most importantly, I learned that a portfolio is not finished when it looks good. It is finished when a visitor can understand who you are, see real work, and take the next step without friction.

You can see the finished site at [naina-jangra.vercel.app](https://naina-jangra.vercel.app/). The [projects page](https://naina-jangra.vercel.app/projects) shows live work, and the [about page](https://naina-jangra.vercel.app/about) explains my background. If you are building your own first version, start small, ship it, and keep improving it with real feedback.

---

## Author bio

**Naina Jangra** is an aspiring web developer, AI enthusiast and digital creator from Kaithal, Haryana, India. She is pursuing a BCA at MDU University and learning digital marketing with AI. She builds responsive websites and writes beginner-friendly guides on web development, AI tools and SEO.

[Portfolio](https://naina-jangra.vercel.app/) · [Projects](https://naina-jangra.vercel.app/projects) · [Blog](https://naina-jangra.vercel.app/blog) · [Contact](https://naina-jangra.vercel.app/contact)
