/**
 * Curated evergreen backlog for the daily Blogger automation.
 *
 * All seven categories requested for the blog are represented. Topics are
 * deliberately evergreen (no news claims or volatile statistics), and
 * selectTopic() skips anything already published or present in history.
 */

const { areTitlesSimilar, normalizeText } = require('./blog-automation.js');

const CATEGORIES = [
  'SEO & Digital Marketing',
  'AI & AI Tools',
  'Web Development',
  'Personal Branding',
  'Social Media Marketing',
  'Content Creation',
  'Blogging & Online Growth',
];

function t(category, title, keyword, imageQuery, inlineImageQuery) {
  return {
    category,
    title,
    keyword,
    imageQuery: imageQuery || keyword,
    inlineImageQuery: inlineImageQuery || `${keyword} planning`,
    researchQuery: title,
    source: 'curated',
  };
}

const TOPICS = [
  // SEO & Digital Marketing
  t('SEO & Digital Marketing', "Keyword Research Without Paid Tools: A Beginner's Guide", 'keyword research', 'keyword research laptop', 'content planning notebook'),
  t('SEO & Digital Marketing', 'Google Business Profile Checklist for Local Businesses', 'google business profile', 'local business storefront', 'small business owner phone'),
  t('SEO & Digital Marketing', 'How to Write Meta Descriptions That Earn Clicks', 'meta descriptions', 'writing on laptop', 'search results screen'),
  t('SEO & Digital Marketing', 'Internal Linking Mistakes That Hurt Small Websites', 'internal linking', 'website planning notes', 'blogger working on laptop'),
  t('SEO & Digital Marketing', 'How to Plan a Simple Local SEO Campaign', 'local seo campaign', 'local map on phone', 'small shop owner'),
  t('SEO & Digital Marketing', 'Google Search Console Setup for a New Website', 'google search console', 'website analytics dashboard', 'person using laptop at desk'),
  t('SEO & Digital Marketing', 'Email Marketing Basics for One-Person Businesses', 'email marketing basics', 'writing an email on laptop', 'email inbox on screen'),

  // AI & AI Tools
  t('AI & AI Tools', 'How to Fact-Check AI Content Before Publishing', 'fact check ai content', 'checking facts on laptop', 'reading notes beside laptop'),
  t('AI & AI Tools', 'How to Use AI Tools for Blog Research', 'ai tools for research', 'ai research on laptop', 'notes and laptop workspace'),
  t('AI & AI Tools', 'AI Writing Mistakes Readers Notice Immediately', 'ai writing mistakes', 'editing an article on laptop', 'red pen on notebook'),
  t('AI & AI Tools', 'How to Build a Simple AI Workflow for Daily Tasks', 'ai workflow', 'ai workspace laptop', 'task list on desk'),
  t('AI & AI Tools', 'AI Prompt Checklist for Better Content Drafts', 'ai prompt checklist', 'writing a prompt on laptop', 'content checklist notebook'),
  t('AI & AI Tools', 'How to Use AI for Social Media Caption Ideas', 'ai caption ideas', 'social media on smartphone', 'writing captions on laptop'),
  t('AI & AI Tools', "What to Check Before Trusting an AI Tool's Answer", 'ai tool answer', 'checking ai answer on screen', 'person thinking at laptop'),

  // Web Development
  t('Web Development', 'Core Web Vitals Explained for Beginners', 'core web vitals', 'website speed on laptop', 'web performance chart'),
  t('Web Development', 'Mobile-First Design Checks for Small Business Websites', 'mobile first design', 'mobile website on phone', 'smartphone and laptop mockup'),
  t('Web Development', 'Why Your Contact Form Is Not Sending Email', 'contact form not sending email', 'contact form on laptop', 'website email notification'),
  t('Web Development', 'How to Make a Portfolio Website Stand Out', 'portfolio website', 'portfolio website on laptop', 'creative desk workspace'),
  t('Web Development', 'Free Hosting Options for a Student Portfolio', 'free hosting for portfolio', 'student laptop with website', 'coding on laptop'),
  t('Web Development', 'How to Add Schema Markup to a Blog Post', 'schema markup', 'code on computer screen', 'blog webpage on laptop'),
  t('Web Development', 'Website Launch Checklist for Beginners', 'website launch checklist', 'website launch on laptop', 'checklist on notebook'),

  // Personal Branding
  t('Personal Branding', 'From Student to Freelancer: Build a Personal Brand That Gets You Noticed', 'personal branding for students', 'student freelancer laptop', 'student portfolio workspace'),
  t('Personal Branding', 'How to Write a Clear Personal Bio for Your Website', 'personal bio', 'person writing at desk', 'personal website on laptop'),
  t('Personal Branding', 'How to Build a Personal Brand as a Student', 'personal brand for students', 'student working on laptop', 'student portfolio notebook'),
  t('Personal Branding', 'Why a Portfolio Matters for New Freelancers', 'portfolio for freelancers', 'freelancer workspace laptop', 'designer portfolio on screen'),
  t('Personal Branding', 'How to Choose a Niche for Your Personal Brand', 'personal brand niche', 'planning a personal brand', 'creative workspace notes'),
  t('Personal Branding', 'How to Share Your Work Online Without Overthinking', 'share your work online', 'laptop and coffee workspace', 'sharing work on computer'),
  t('Personal Branding', 'Personal Branding Basics for Local Service Providers', 'personal branding', 'local business owner portrait', 'small business owner working'),
  t('Personal Branding', 'How to Keep Your Online Profiles Consistent', 'online profiles', 'social profiles on laptop', 'smartphone and notebook'),

  // Social Media Marketing
  t('Social Media Marketing', 'Instagram Marketing Basics for Local Shops', 'instagram marketing', 'instagram on smartphone', 'small shop owner'),
  t('Social Media Marketing', 'How to Plan a Week of Social Media Posts', 'social media posts', 'social media calendar', 'smartphone content planning'),
  t('Social Media Marketing', 'WhatsApp Business Tips for Freelancers', 'whatsapp business', 'messaging on smartphone', 'freelancer with laptop'),
  t('Social Media Marketing', 'How to Write Captions People Actually Read', 'write captions', 'typing on phone', 'social media captions notebook'),
  t('Social Media Marketing', 'Why Consistency Matters More Than Posting Daily', 'consistency matters', 'calendar and coffee', 'planning content on desk'),
  t('Social Media Marketing', 'How to Use Hashtags Without Looking Spammy', 'use hashtags', 'phone with hashtags', 'social media planning on laptop'),
  t('Social Media Marketing', 'A Simple Content Calendar for Social Media', 'social media content calendar', 'calendar on desk', 'weekly planner notebook'),

  // Content Creation
  t('Content Creation', 'How to Repurpose One Idea into Five Pieces of Content', 'repurpose content', 'content creation workspace', 'recording video with phone'),
  t('Content Creation', 'Canva Basics: How to Create Simple Graphics', 'canva basics', 'graphic design on laptop', 'creative workspace with laptop'),
  t('Content Creation', 'How to Record Clear Video Without Expensive Gear', 'record clear video', 'recording video on phone', 'smartphone tripod setup'),
  t('Content Creation', 'How to Write a Blog Outline Before Drafting', 'blog outline', 'writing outline in notebook', 'laptop and notebook'),
  t('Content Creation', 'How to Edit Your Own Writing Without Losing Your Voice', 'edit your writing', 'editing text on laptop', 'writing notes on desk'),
  t('Content Creation', 'How to Choose the Right Content Format for Your Audience', 'content format', 'content planning on desk', 'camera and notebook'),
  t('Content Creation', 'Why Every Piece of Content Needs a Clear Call to Action', 'call to action', 'website button on laptop', 'marketing planning notes'),

  // Blogging & Online Growth
  t('Blogging & Online Growth', 'How to Choose a Blog Niche You Can Stick With', 'choose a blog niche', 'blogging workspace laptop', 'writer planning notes'),
  t('Blogging & Online Growth', 'Blog SEO Checklist for Beginners', 'blog seo checklist', 'blog analytics on laptop', 'blogging checklist notebook'),
  t('Blogging & Online Growth', 'How to Create a Simple Blog Content Calendar', 'blog content calendar', 'blogging calendar on desk', 'laptop and planner'),
  t('Blogging & Online Growth', 'How to Fix Thin Content on an Old Blog', 'fix thin content', 'editing blog on laptop', 'writing improvement notes'),
  t('Blogging & Online Growth', 'How to Write a Blog Introduction That Hooks Readers', 'blog introduction', 'typing a blog on laptop', 'notebook and coffee'),
  t('Blogging & Online Growth', 'How to Build Internal Links Between Blog Posts', 'internal links', 'blog webpage on screen', 'laptop with notes'),
  t('Blogging & Online Growth', 'How to Measure Whether a Blog Post Helped Readers', 'measure blog post', 'blog analytics dashboard', 'reading blog on laptop'),
];

function isTopicUsed(topic, existingTitles, usedKeywords) {
  const keyword = normalizeText(topic.keyword);
  if (keyword && usedKeywords.has(keyword)) return true;
  for (const existingTitle of existingTitles) {
    if (areTitlesSimilar(topic.title, existingTitle, 0.6)) return true;
  }
  return false;
}

function categoryCountsFromHistory(history) {
  const counts = Object.fromEntries(CATEGORIES.map(category => [category, 0]));
  for (const item of (history || [])) {
    if (!item || typeof item !== 'object') continue;
    const category = CATEGORIES.find(c => c === item.category);
    if (!category) continue;
    if (['published', 'draft_created', 'publish_failed', 'running'].includes(item.status)) {
      counts[category] += 1;
    }
  }
  return counts;
}

/**
 * Pick the least-used category (ties rotate by date), then the first unused
 * topic in that category.
 */
function selectTopic({ existingTitles = [], history = [], usedKeywords = new Set(), dateKey = '' } = {}) {
  const keywords = usedKeywords instanceof Set
    ? usedKeywords
    : new Set((usedKeywords || []).map(normalizeText));
  const counts = categoryCountsFromHistory(history);

  let dayIndex = 0;
  const parsed = Date.parse(`${dateKey}T00:00:00Z`);
  if (Number.isFinite(parsed)) dayIndex = Math.floor(parsed / 86400000);
  const base = ((dayIndex % CATEGORIES.length) + CATEGORIES.length) % CATEGORIES.length;
  const rotated = [...CATEGORIES.slice(base), ...CATEGORIES.slice(0, base)];
  const ordered = rotated
    .map(category => ({ category, count: counts[category] || 0, order: rotated.indexOf(category) }))
    .sort((a, b) => (a.count - b.count) || (a.order - b.order));

  for (const { category } of ordered) {
    const candidate = TOPICS.find(topic => topic.category === category &&
      !isTopicUsed(topic, existingTitles, keywords));
    if (candidate) return { ...candidate };
  }
  return null;
}

module.exports = {
  CATEGORIES,
  TOPICS,
  selectTopic,
  isTopicUsed,
  categoryCountsFromHistory,
};
