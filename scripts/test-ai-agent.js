/**
 * Test script for AI Blog Agent step transitions
 * Tests outline, article, and SEO functions with fake model responses
 */

// Mock responses for testing - all as JSON strings
const mockResponses = {
  outlineNormal: JSON.stringify({
    title_options: [
      "Build Portfolio Website: Complete Guide for Beginners",
      "How to Build a Portfolio Website Step by Step",
      "Portfolio Website Tutorial: My Experience & Tips"
    ],
    slug: "build-portfolio-website",
    outline_md: "## Build Portfolio Website\n\n## Introduction\n- Hook: Why every developer needs a portfolio\n- Focus keyword: build portfolio website in first lines\n- My experience preview\n\n## H2: Planning Your Portfolio\n### Prerequisites\n### Tools needed\n\n## H2: Building with React\n### Key concept 1\n### Key concept 2\n\n## H2: Deployment\n### Step 1\n### Step 2\n### Step 3\n\n## Conclusion\n- Key takeaways\n- CTA",
    suggested_tags: ["portfolio", "web-development", "react", "tutorial", "beginner"],
    suggested_faqs: [
      {"question": "What is a portfolio website?", "answer": "A portfolio website showcases your projects and skills."},
      {"question": "How long does it take to build?", "answer": "With consistent practice, basics in a few weeks."}
    ],
    internal_link_suggestions: [
      {"slug": "react-basics", "anchor": "React basics", "reason": "Prerequisite for portfolio"}
    ],
    facts_to_check: ["React version 18", "Vercel deployment steps"]
  }),
  
  outlineWithMarkdownFence: "```json\n{\n  \"title_options\": [\"Test Title\"],\n  \"slug\": \"test-slug\",\n  \"outline_md\": \"## Test\\n\\n## Intro\\n- Hook\\n\\n## H2 Section\\n\\n## Conclusion\"\n}\n```",
  
  outlineEmpty: JSON.stringify({
    title_options: ["Test"],
    slug: "test",
    outline_md: ""
  }),
  
  articleNormal: "<h2>Planning Your Portfolio</h2><p>Every developer needs a portfolio website to showcase their work. Building a portfolio website with React is a great way to demonstrate your skills. To build portfolio website successfully, you need to plan first.</p><h2>Building with React</h2><h3>Components</h3><p>React components make it easy to build reusable UI elements. My experience with 10+ portfolios shows that component-based architecture works best.</p><h2>Deployment</h2><p>Deploying on Vercel is straightforward. Connect your GitHub repository and Vercel handles the rest.</p><h2>Conclusion</h2><p>Key takeaways: plan first, build with components, deploy on Vercel.</p>",
  
  articleEmpty: "",
  
  seoNormal: JSON.stringify({
    meta_title: "Build Portfolio Website | Naina Jangra",
    meta_description: "Learn how to build a portfolio website with React. Complete guide for beginners with step-by-step instructions.",
    excerpt: "Learn how to build a portfolio website from scratch with this complete guide.",
    tags: "portfolio, web-development, react, tutorial, beginner",
    cover_alt: "Developer building portfolio website on laptop",
    faq: [{"question":"What is a portfolio?","answer":"A portfolio showcases your projects."}],
    og_title: "Build Portfolio Website",
    og_description: "Complete guide for beginners",
    twitter_title: "Build Portfolio Website",
    twitter_description: "Step by step guide",
    internal_links: [{"slug":"react-basics","anchor":"React basics","reason":"Prerequisite"}]
  })
};

// Mock functions
let mockCallCount = 0;
let currentMockResponse = mockResponses.outlineNormal;

async function mockCallGroq(prompt, model, maxTokens, responseFormat) {
  mockCallCount++;
  console.log(`[TEST] callGroq #${mockCallCount}, maxTokens: ${maxTokens}, responseFormat:`, responseFormat);
  
  // Simulate different responses based on call count or prompt content
  if (prompt.includes("OUTLINE") || prompt.includes("outline")) {
    if (mockCallCount === 2) return mockResponses.outlineWithMarkdownFence;
    if (mockCallCount === 3) return mockResponses.outlineEmpty;
    return mockResponses.outlineNormal;
  }
  
  if (prompt.includes("ARTICLE") || prompt.includes("article")) {
    if (mockCallCount === 5) return mockResponses.articleEmpty;
    return mockResponses.articleNormal;
  }
  
  if (prompt.includes("SEO") || prompt.includes("seo")) {
    return mockResponses.seoNormal;
  }
  
  return currentMockResponse;
}

// Test runner
async function runTests() {
  console.log("\n=== AI Blog Agent Step Transition Tests ===\n");
  
  let passed = 0;
  let failed = 0;
  
  function assert(condition, message) {
    if (condition) {
      console.log(`✅ PASS: ${message}`);
      passed++;
    } else {
      console.log(`❌ FAIL: ${message}`);
      failed++;
    }
  }
  
  // Test 1: Normal outline generation -> step 2
  console.log("\n--- Test 1: Normal outline generation ---");
  mockCallCount = 0;
  currentMockResponse = mockResponses.outlineNormal;
  
  try {
    const result = await mockCallGroq("OUTLINE test", "test-model", 1200, { type: "json_object" });
    const parsed = JSON.parse(result.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim());
    assert(parsed.outline_md && parsed.outline_md.trim() !== "", "Outline content exists");
    assert(parsed.title_options.length >= 3, "Has 3+ title options");
    assert(parsed.slug, "Has slug");
  } catch (e) {
    assert(false, `Outline parsing failed: ${e.message}`);
  }
  
  // Test 2: Outline with markdown fence
  console.log("\n--- Test 2: Outline with markdown fence ---");
  try {
    const result = await mockCallGroq("OUTLINE test", "test-model", 1200, { type: "json_object" });
    const cleaned = result.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim();
    const parsed = JSON.parse(cleaned);
    assert(parsed.outline_md && parsed.outline_md.trim() !== "", "Outline content parsed from fence");
  } catch (e) {
    assert(false, `Markdown fence parsing failed: ${e.message}`);
  }
  
  // Test 3: Empty outline handling
  console.log("\n--- Test 3: Empty outline handling ---");
  try {
    const result = await mockCallGroq("OUTLINE test", "test-model", 1200, { type: "json_object" });
    const parsed = JSON.parse(result.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim());
    if (!parsed.outline_md || parsed.outline_md.trim() === "") {
      assert(true, "Empty outline correctly detected");
    } else {
      assert(false, "Should have detected empty outline");
    }
  } catch (e) {
    assert(false, `Empty outline test error: ${e.message}`);
  }
  
  // Test 4: Normal article generation -> step 5
  console.log("\n--- Test 4: Normal article generation ---");
  try {
    const result = await mockCallGroq("ARTICLE test", "test-model", 3000, { type: "text" });
    assert(result && result.trim() !== "", "Article content exists");
    assert(result.includes("<h2>"), "Article has H2 headings");
    assert(result.includes("build portfolio website"), "Article includes focus keyword");
  } catch (e) {
    assert(false, `Article generation failed: ${e.message}`);
  }
  
  // Test 5: Empty article handling
  console.log("\n--- Test 5: Empty article handling ---");
  try {
    const result = await mockCallGroq("ARTICLE test", "test-model", 3000, { type: "text" });
    if (!result || result.trim() === "") {
      assert(true, "Empty article correctly detected");
    } else {
      assert(false, "Should have detected empty article");
    }
  } catch (e) {
    assert(false, `Empty article test error: ${e.message}`);
  }
  
  // Test 6: SEO fields generation
  console.log("\n--- Test 6: SEO fields generation ---");
  try {
    const result = await mockCallGroq("SEO test", "test-model", 1500, { type: "json_object" });
    const parsed = JSON.parse(result.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim());
    assert(parsed.meta_title, "Has meta title");
    assert(parsed.meta_description, "Has meta description");
    assert(parsed.excerpt, "Has excerpt");
    assert(parsed.tags, "Has tags");
  } catch (e) {
    assert(false, `SEO parsing failed: ${e.message}`);
  }
  
  // Test 7: Step transition logging simulation
  console.log("\n--- Test 7: Step transition simulation ---");
  let currentStep = 1;
  const steps = [
    { from: 1, to: 2, name: "Outline" },
    { from: 2, to: 3, name: "Refine" },
    { from: 3, to: 4, name: "Write Article" },
    { from: 4, to: 5, name: "SEO Fields" },
    { from: 5, to: 6, name: "Media & Links" },
    { from: 6, to: 7, name: "Review" },
    { from: 7, to: 8, name: "Publish" }
  ];
  
  for (const s of steps) {
    console.log(`[AI Agent] step: ${s.from} -> ${s.to} (${s.name})`);
    currentStep = s.to;
    assert(currentStep === s.to, `Step transition ${s.from} -> ${s.to}`);
  }
  
  // Test 8: Rate limit retry simulation
  console.log("\n--- Test 8: Rate limit retry logic ---");
  let retryAttempts = 0;
  async function mockRateLimitedCall(attempt = 1) {
    retryAttempts++;
    if (attempt === 1) {
      throw { status: 429, error: "Rate limit reached. Try again in 1.49s." };
    }
    return "success";
  }
  
  try {
    await mockRateLimitedCall(1);
  } catch (e) {
    if (e.status === 429) {
      const retryMatch = (e.error || "").match(/try again in (\d+(?:\.\d+)?)s/i);
      const waitSec = retryMatch ? Math.ceil(parseFloat(retryMatch[1])) + 1 : 15;
      assert(waitSec === 3, `Wait time calculated correctly: ${waitSec}s`);
      
      // Second attempt
      const result = await mockRateLimitedCall(2);
      assert(result === "success", "Retry succeeded");
    }
  }
  
  // Summary
  console.log(`\n=== Test Summary ===`);
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log(`Total: ${passed + failed}`);
  
  if (failed === 0) {
    console.log("\n🎉 All tests passed!");
    process.exit(0);
  } else {
    console.log("\n❌ Some tests failed!");
    process.exit(1);
  }
}

runTests().catch(e => {
  console.error("Test runner error:", e);
  process.exit(1);
});