'use strict';

// Temporary render-time overlay for the 10 legacy posts covered by
// review/migration-005/005_blog_seo_content_upgrade.reviewed.sql.
// It is used only while production still has the pre-migration rows
// (external_references is null). Once Migration 005 is applied, the database
// content takes over automatically. The four low-resolution legacy covers are
// replaced by existing 1200x630 site-hosted covers while their old Supabase
// URLs remain in the row.

const PENDING_UPGRADES = {
  "what-is-prompt-engineering-a-simple-guide": {
    "meta_title": "Prompt Engineering: Write Clear AI Prompts | Naina",
    "meta_description": "Learn prompt engineering basics: how to write clear AI instructions with context, examples and feedback to get more useful answers.",
    "focus_keyword": "prompt engineering",
    "tags": "Prompt Engineering, AI Tools, ChatGPT, AI Basics, Productivity",
    "cover_alt": "Cover illustration for a beginner's guide to prompt engineering and writing clear AI instructions",
    "cover_image_alt": "Cover illustration for a beginner's guide to prompt engineering and writing clear AI instructions",
    "cover_image_width": 1200,
    "cover_image_height": 628,
    "content": "\n<p>Prompt engineering means writing clear instructions so an AI tool gives you the answer you actually want. It is less about magic phrases and more about explaining the job properly. Start by saying who the AI should act as, what the task is, and what format you need.</p>\n\n<h2>What Is Prompt Engineering?</h2>\n<p>Prompt engineering is the practice of improving the words you send to an AI tool. A vague request like \"write about websites\" leaves the AI guessing. A clear prompt tells it who the reader is, what result you need and how the answer should look. You can do this in everyday language; no coding background is needed.</p>\n<p>The idea is simple: the AI only knows what you tell it in the conversation. If a detail matters, include it. If you have a sample, share it. If you want a short answer instead of an essay, say so.</p>\n\n<h2>Four Parts of a Useful Prompt</h2>\n<h3>1. Role or context</h3>\n<p>Tell the AI what kind of helper you need and who the answer is for. For example: \"You are helping a beginner write a clear page for a small business.\" Context removes guesswork.</p>\n<h3>2. Clear task</h3>\n<p>Use one direct verb: explain, rewrite, compare, list or check. \"Explain what a chatbot is to a customer who has never used one\" is easier to follow than \"do something on chatbots\".</p>\n<h3>3. Input details</h3>\n<p>Paste the text you want improved, describe your audience, or mention the limits. If you are describing a design or website, include the sections, colours and purpose you already have in mind.</p>\n<h3>4. Output format</h3>\n<p>Say whether you want a paragraph, a table, bullet points or a short checklist. A clear format makes the result easier to use and easier to judge.</p>\n\n<h2>Improve the Answer Without Starting Over</h2>\n<p>If the first answer is off, don't start over. Tell the AI what to change: \"Make the intro shorter\", \"Use simpler words\", or \"Add a real example of a repair shop\". Small, specific edits to your prompt give better results than long vague ones. You can also ask it to show its assumptions before it writes.</p>\n<p>OpenAI's <a href=\"https://help.openai.com/en/articles/6654000-best-practices-for-prompt-engineering-with-the-openai-api\" target=\"_blank\" rel=\"noopener noreferrer\">prompt engineering guide</a> gives similar practical advice: write clear instructions, add reference text and split complex jobs into smaller steps. You can read the full list in the References section below.</p>\n\n<h2>A Simple Prompt Template to Reuse</h2>\n<p>\"You are [role]. Help [reader] with [task]. Here is the information: [details]. Give me [format] in [length]. Ask me one question if something important is missing.\"</p>\n<p>That last line is useful because the AI can spot gaps you did not notice. For writing tasks, ask it to follow your style. For study tasks, ask it to explain step by step and then give a short summary.</p>\n\n<h2>Common Prompt Mistakes to Avoid</h2>\n<p>Three habits cause most weak answers: asking several unrelated things at once, leaving out the audience, and accepting the first draft without checking. Break a big request into steps, mention who will read the result, and verify important facts yourself.</p>\n<p>If you are building a chatbot, the same skill matters. My guide to <a href=\"/blog/how-to-make-your-own-chatbot-with-ai\">making your own chatbot with AI</a> shows how instructions shape a chat experience. If you are new to the tool itself, start with <a href=\"/blog/what-is-chatgpt-and-how-does-it-actually-work\">what ChatGPT is and how it works</a>.</p>\n\n<h2>Keep Practising With Real Tasks</h2>\n<p>Pick one task you do every week, such as writing a caption, replying to a customer or planning a simple page. Write a prompt for it, keep the result that works, and note why it worked. Good prompt engineering is just clear communication, tested and improved over time.</p>\n<p>Need help turning your idea into a website or a simple AI tool? Take a look at <a href=\"/services\">my services</a> or get in touch through the contact page.</p>\n",
    "headings": [
      {
        "level": 2,
        "text": "What Is Prompt Engineering?"
      },
      {
        "level": 2,
        "text": "Four Parts of a Useful Prompt"
      },
      {
        "level": 3,
        "text": "1. Role or context"
      },
      {
        "level": 3,
        "text": "2. Clear task"
      },
      {
        "level": 3,
        "text": "3. Input details"
      },
      {
        "level": 3,
        "text": "4. Output format"
      },
      {
        "level": 2,
        "text": "Improve the Answer Without Starting Over"
      },
      {
        "level": 2,
        "text": "A Simple Prompt Template to Reuse"
      },
      {
        "level": 2,
        "text": "Common Prompt Mistakes to Avoid"
      },
      {
        "level": 2,
        "text": "Keep Practising With Real Tasks"
      }
    ],
    "internal_links": [
      {
        "url": "/blog/how-to-make-your-own-chatbot-with-ai",
        "anchor_text": "making your own chatbot with AI"
      },
      {
        "url": "/blog/what-is-chatgpt-and-how-does-it-actually-work",
        "anchor_text": "what ChatGPT is and how it works"
      },
      {
        "url": "/services",
        "anchor_text": "my services"
      }
    ],
    "external_references": [
      {
        "title": "Best practices for prompt engineering with the OpenAI API",
        "url": "https://help.openai.com/en/articles/6654000-best-practices-for-prompt-engineering-with-the-openai-api",
        "publisher": "OpenAI Help Center"
      },
      {
        "title": "What is ChatGPT?",
        "url": "https://help.openai.com/en/articles/6783457-what-is-chatgpt",
        "publisher": "OpenAI Help Center"
      }
    ],
    "faqs": [
      {
        "question": "What is prompt engineering in simple words?",
        "answer": "Prompt engineering is writing clear, specific instructions for an AI tool so it understands the task, audience and format you need."
      },
      {
        "question": "Do I need coding to write better prompts?",
        "answer": "No. You only need to explain your request clearly in ordinary language and give examples or details when they matter."
      },
      {
        "question": "Why does my AI answer feel generic?",
        "answer": "The request may be missing context or a clear output format. Tell the AI who the answer is for, what to include and how long it should be, then ask for small edits."
      }
    ],
    "read_time": 4,
    "reading_time": 4
  },
  "how-to-make-a-website-without-coding": {
    "meta_title": "Make a Website Without Coding | Vibe Coding Guide",
    "meta_description": "Learn how to make a website without coding by describing your idea to AI tools, testing one change at a time and refining the page in your browser.",
    "focus_keyword": "make a website without coding",
    "tags": "Vibe Coding, No-Code Website, AI Tools, Web Design, Beginners",
    "cover_alt": "Cover illustration for a beginner's guide to building a website without writing code",
    "cover_image_alt": "Cover illustration for a beginner's guide to building a website without writing code",
    "cover_image_width": 596,
    "cover_image_height": 335,
    "content": "\n<p>You no longer need to write code to get a website online. With vibe coding, you describe the page in plain words and an AI tool builds it for you. You stay in charge of the idea, the content and the final check.</p>\n\n<h2>What Does \"Without Coding\" Mean?</h2>\n<p>Vibe coding means explaining what you want in normal language and letting an AI assistant create or change the files. You might describe a homepage, a contact section or a colour scheme. The AI writes the code; you test the result in your browser and ask for changes.</p>\n<p>You still make the important decisions. You know your business, your customers and what the page should say. The tool simply helps you turn those decisions into a working website faster.</p>\n\n<h2>Before You Start: Plan Four Things</h2>\n<h3>1. The purpose</h3>\n<p>Write one sentence about what the website must do. \"Help people book a repair service in Kaithal\" is clearer than \"make a nice website\".</p>\n<h3>2. The sections</h3>\n<p>List the parts a visitor needs: a simple header, an explanation of the service, a few photos, contact details and a button to send a WhatsApp message. Keep the first version short.</p>\n<h3>3. The look</h3>\n<p>Pick two or three colours and one font style. You can describe these in words; you do not need a design file.</p>\n<h3>4. The action</h3>\n<p>Decide what a visitor should do next: call, message, fill a form or visit the shop. Repeat that action at the top and bottom of the page.</p>\n\n<h2>Step-by-Step: Build Your First Page</h2>\n<h3>Describe the first version</h3>\n<p>Open your AI tool and explain the purpose, sections, colours and action together. Ask for a simple responsive page that works on a phone. If you already know how to write clear instructions, my guide to <a href=\"/blog/what-is-prompt-engineering-a-simple-guide\">prompt engineering</a> will help you get better results.</p>\n<h3>Test in the browser</h3>\n<p>Open the preview and read it like a customer. Tap every button, check whether the text fits on a phone, and see if the message is easy to understand.</p>\n<h3>Ask for one change at a time</h3>\n<p>Changing one thing at a time makes it easier to see what helped. \"Make the heading smaller on mobile\" is a good request. \"Make the whole site better\" is too vague. Ask for the next change only after the last one works.</p>\n\n<h2>What to Check Before You Share the Link</h2>\n<p>Read every line for spelling and accuracy. Check that internal links, buttons and contact details actually work. Add proper alt text to images so people using screen readers understand them. Learn more about web basics in MDN's <a href=\"https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Your_first_website\" target=\"_blank\" rel=\"noopener noreferrer\">Your first website</a> guide, and see how GitHub Pages hosts a static site in the <a href=\"https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages\" target=\"_blank\" rel=\"noopener noreferrer\">GitHub Pages documentation</a>.</p>\n<p>Also check mobile layout, page speed and whether the page still makes sense if an image fails to load. A simple, fast page is better than a crowded one.</p>\n\n<h2>Where AI Still Needs Your Help</h2>\n<p>AI can draft text and layout, but it does not know your real prices, timings or promises. Never publish invented claims. Replace placeholder text with your own details, remove sections you do not need, and check anything that sounds too good.</p>\n\n<h2>Final Thoughts</h2>\n<p>I used this one-change-at-a-time approach for my <a href=\"/blog/how-i-built-a-school-website-using-vibe-coding\">school website project</a>. Building without coding is realistic when you start small, test often and keep the goal clear. If you want a website for your business, see <a href=\"/services\">my website services</a> or send a message through the contact page.</p>\n",
    "headings": [
      {
        "level": 2,
        "text": "What Does \"Without Coding\" Mean?"
      },
      {
        "level": 2,
        "text": "Before You Start: Plan Four Things"
      },
      {
        "level": 3,
        "text": "1. The purpose"
      },
      {
        "level": 3,
        "text": "2. The sections"
      },
      {
        "level": 3,
        "text": "3. The look"
      },
      {
        "level": 3,
        "text": "4. The action"
      },
      {
        "level": 2,
        "text": "Step-by-Step: Build Your First Page"
      },
      {
        "level": 3,
        "text": "Describe the first version"
      },
      {
        "level": 3,
        "text": "Test in the browser"
      },
      {
        "level": 3,
        "text": "Ask for one change at a time"
      },
      {
        "level": 2,
        "text": "What to Check Before You Share the Link"
      },
      {
        "level": 2,
        "text": "Where AI Still Needs Your Help"
      },
      {
        "level": 2,
        "text": "Final Thoughts"
      }
    ],
    "internal_links": [
      {
        "url": "/blog/what-is-prompt-engineering-a-simple-guide",
        "anchor_text": "prompt engineering"
      },
      {
        "url": "/blog/how-i-built-a-school-website-using-vibe-coding",
        "anchor_text": "school website project"
      },
      {
        "url": "/services",
        "anchor_text": "my website services"
      }
    ],
    "external_references": [
      {
        "title": "Your first website",
        "url": "https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Your_first_website",
        "publisher": "MDN Web Docs"
      },
      {
        "title": "What is GitHub Pages?",
        "url": "https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages",
        "publisher": "GitHub Docs"
      }
    ],
    "faqs": [
      {
        "question": "Can a beginner really build a website without coding?",
        "answer": "Yes, for a simple site. You describe the page, text, colours and actions to an AI tool, then test the result in a browser and ask for one change at a time."
      },
      {
        "question": "Is vibe coding the same as no-code website builders?",
        "answer": "They are similar in that you do not write code by hand. Vibe coding usually means describing changes to an AI assistant that edits the site for you."
      },
      {
        "question": "What should I check before sharing my website link?",
        "answer": "Check spelling, contact details, buttons, mobile layout, image alt text and page speed. Remove placeholders and anything you cannot verify."
      }
    ],
    "read_time": 3,
    "reading_time": 3
  },
  "what-is-seo-and-how-does-it-work-a-simple-guide": {
    "meta_title": "What Is SEO? How Search Engines Work | Naina",
    "meta_description": "Understand what SEO is and how search engines work: choose customer search words, write clear pages, improve speed and use Google Business Profile.",
    "focus_keyword": "what is SEO",
    "tags": "SEO, Search Engines, Local SEO, Google Business Profile, Digital Marketing",
    "cover_alt": "SEO network illustration for a beginner's guide to search engine optimisation",
    "cover_image_alt": "SEO network illustration for a beginner's guide to search engine optimisation",
    "cover_image_width": 1774,
    "cover_image_height": 887,
    "content": "\n<p>SEO is how you help Google understand your website so the right people find it. Search engines read your page titles, headings and content, then rank pages that answer a question best. It is not a secret trick; it is a set of clear habits.</p>\n\n<h2>What Is SEO?</h2>\n<p>SEO stands for search engine optimisation. In practice, it means making your pages easy for search engines to read and useful for people to open. That includes choosing words your customers actually type, writing clear descriptions and making sure your site works smoothly on a phone.</p>\n<p>The goal is not just to appear in search results. You want the right person to find a page that genuinely answers their need, whether they want a local service, a simple explanation or a product.</p>\n\n<h2>How Search Engines Understand Your Pages</h2>\n<p>In simple terms, search engines discover pages, store information about them in an index, and then choose a ranked list when someone searches. Google's own <a href=\"https://developers.google.com/search/docs/fundamentals/seo-starter-guide\" target=\"_blank\" rel=\"noopener noreferrer\">SEO Starter Guide</a> explains that you do not need secret knowledge to get started, while its <a href=\"https://developers.google.com/search/docs/essentials\" target=\"_blank\" rel=\"noopener noreferrer\">Search Essentials</a> page lists the technical basics.</p>\n<h3>Discovery and indexing</h3>\n<p>Search engines need to find your page and understand its main topic. A clear title, headings and helpful text make that easier. So does a working site that links to its important pages.</p>\n<h3>Ranking</h3>\n<p>When several pages could answer a search, the search engine orders them using many signals. You cannot control every signal, so focus on what you can improve: useful content, clear structure, mobile usability and speed.</p>\n\n<h2>Step 1: Think Like Your Customer</h2>\n<p>Start with the words a real customer would use. Ask existing customers how they describe your service, then check your page headings and descriptions. Put the main idea in plain language near the top. Do not stuff a keyword into every sentence; that makes the page hard to read.</p>\n\n<h2>Step 2: Make Each Page Clear</h2>\n<p>Give every page one main job. Write a unique title and description that explain what the page offers. Use headings to break the content into readable sections. Link to related pages on your site with descriptive link text, not just \"click here\".</p>\n\n<h2>Step 3: Keep the Site Fast and Mobile-Friendly</h2>\n<p>Most people visit from a phone. Test how your site loads and whether buttons are easy to tap. Compress large images, keep animations light and remove anything that slows the page for no reason. My <a href=\"/blog/how-to-make-a-website-without-coding\">guide to building a website without coding</a> covers simple checks you can do before sharing a link.</p>\n\n<h2>Step 4: Help Local Customers Find You</h2>\n<p>If you run a local business, register your business on Google Business Profile. Add your correct address, hours, phone number and a link to your website. Keep those details consistent everywhere online. Google's <a href=\"https://support.google.com/business/answer/3038177\" target=\"_blank\" rel=\"noopener noreferrer\">Business Profile help page</a> explains the setup.</p>\n<h3>A simple local SEO checklist</h3>\n<p>Write one clear page for each service, add your location naturally, include real photos, and ask customers to use the contact or review options you provide. Never promise rankings or invent reviews.</p>\n\n<h2>SEO Takes Patience, Not Shortcuts</h2>\n<p>No one can guarantee a number-one position. Focus on a useful site, accurate information and steady improvements. To understand how online promotion fits together, read my beginner guide to <a href=\"/blog/what-is-digital-marketing-a-simple-guide-for-beginners\">digital marketing</a>. If you need help with your website, explore <a href=\"/services\">my services</a>.</p>\n",
    "headings": [
      {
        "level": 2,
        "text": "What Is SEO?"
      },
      {
        "level": 2,
        "text": "How Search Engines Understand Your Pages"
      },
      {
        "level": 3,
        "text": "Discovery and indexing"
      },
      {
        "level": 3,
        "text": "Ranking"
      },
      {
        "level": 2,
        "text": "Step 1: Think Like Your Customer"
      },
      {
        "level": 2,
        "text": "Step 2: Make Each Page Clear"
      },
      {
        "level": 2,
        "text": "Step 3: Keep the Site Fast and Mobile-Friendly"
      },
      {
        "level": 2,
        "text": "Step 4: Help Local Customers Find You"
      },
      {
        "level": 3,
        "text": "A simple local SEO checklist"
      },
      {
        "level": 2,
        "text": "SEO Takes Patience, Not Shortcuts"
      }
    ],
    "internal_links": [
      {
        "url": "/blog/how-to-make-a-website-without-coding",
        "anchor_text": "guide to building a website without coding"
      },
      {
        "url": "/blog/what-is-digital-marketing-a-simple-guide-for-beginners",
        "anchor_text": "digital marketing"
      },
      {
        "url": "/services",
        "anchor_text": "my services"
      }
    ],
    "external_references": [
      {
        "title": "SEO Starter Guide",
        "url": "https://developers.google.com/search/docs/fundamentals/seo-starter-guide",
        "publisher": "Google Search Central"
      },
      {
        "title": "Search Essentials",
        "url": "https://developers.google.com/search/docs/essentials",
        "publisher": "Google Search Central"
      },
      {
        "title": "Get started with Business Profile",
        "url": "https://support.google.com/business/answer/3038177",
        "publisher": "Google Business Profile Help"
      }
    ],
    "faqs": [
      {
        "question": "What is SEO in one sentence?",
        "answer": "SEO is the work of helping search engines understand your website and helping people find useful pages when they search."
      },
      {
        "question": "Can anyone guarantee first position on Google?",
        "answer": "No. Search results use many signals that change over time, so honest SEO focuses on useful pages, clear structure and steady improvements."
      },
      {
        "question": "Does a small local business need SEO?",
        "answer": "A local business can benefit from clear pages, accurate contact details and a complete Google Business Profile, even if it does not have a large marketing budget."
      }
    ],
    "read_time": 3,
    "reading_time": 3
  },
  "what-is-chatgpt-and-how-does-it-actually-work": {
    "meta_title": "What Is ChatGPT and How Does It Work? Simple Guide",
    "meta_description": "A simple explanation of how ChatGPT uses patterns from training text to predict words, generate answers and why you should verify important facts.",
    "focus_keyword": "what is ChatGPT",
    "tags": "ChatGPT, AI Basics, AI Tools, OpenAI, Prompt Engineering",
    "cover_alt": "Cover image for a simple guide explaining what ChatGPT is and how it generates answers",
    "cover_image_alt": "Cover image for a simple guide explaining what ChatGPT is and how it generates answers",
    "cover_image_width": 738,
    "cover_image_height": 414,
    "content": "\n<p>ChatGPT is an AI chatbot made by OpenAI. It is trained on a huge amount of text and learns to predict the next word in a sentence. It repeats this step again and again to form a full answer.</p>\n\n<h2>What Is ChatGPT?</h2>\n<p>ChatGPT is a tool where you type a question or request and get a text response. You can use it to explain a topic, draft a message, plan a project or ask for feedback. OpenAI's <a href=\"https://help.openai.com/en/articles/6783457-what-is-chatgpt\" target=\"_blank\" rel=\"noopener noreferrer\">What is ChatGPT?</a> article introduces the tool in plain language.</p>\n<p>It is not a search engine and it is not a human expert. It generates a likely response from patterns in its training. That makes it useful for brainstorming and drafting, but it means the answer can still be incomplete or wrong.</p>\n\n<h2>How Does It Generate an Answer?</h2>\n<p>Think of the process as a very advanced version of finishing a sentence. The model looks at the words so far and predicts what is likely to come next. Then it adds that piece and predicts again. Over many steps, those pieces become a paragraph or a list.</p>\n<p>It does not think like a person, and it does not automatically know whether a sentence is true. It produces language that fits the pattern of your question. Clear questions give it clearer material to work with.</p>\n\n<h2>Why It Sounds Confident but Can Be Wrong</h2>\n<p>A confident tone is not proof of accuracy. ChatGPT can make mistakes, miss recent information or fill a gap with something that sounds plausible. That is why you should verify important facts yourself, especially anything about health, money, law, safety or a real business.</p>\n<h3>Three quick checks before you use an answer</h3>\n<p>First, ask whether the claim is specific and testable. Second, check names, numbers, dates and links against a trusted source. Third, notice if the answer quietly changed the question you asked. If any of these feel off, ask a follow-up or verify before publishing.</p>\n\n<h2>How to Get Better Answers</h2>\n<p>Give the AI context, a clear task and the format you want. \"Explain this to a customer who has never used AI\" is more useful than \"explain this\". If you want to improve your instructions, my <a href=\"/blog/what-is-prompt-engineering-a-simple-guide\">prompt engineering guide</a> has a simple template you can reuse.</p>\n<p>You can also ask ChatGPT to explain its reasoning in steps, give two options, or point out what information is missing. Do not share private information you would not want stored or processed by an online tool.</p>\n\n<h2>Is ChatGPT Thinking Like a Person?</h2>\n<p>No. It can sound conversational, but it does not have personal experiences or feelings in the way a person does. Treat it as a helpful assistant that needs direction and checking. If you are building a chatbot of your own, my guide to <a href=\"/blog/how-to-make-your-own-chatbot-with-ai\">making your own chatbot with AI</a> explains the basic parts.</p>\n\n<h2>Using AI Tools Responsibly</h2>\n<p>Use AI to speed up drafts, not to skip responsibility. Read every line, keep your own judgement and be honest about when you used a tool. If you want help turning an idea into a real website or chatbot, explore <a href=\"/services\">my services</a>.</p>\n",
    "headings": [
      {
        "level": 2,
        "text": "What Is ChatGPT?"
      },
      {
        "level": 2,
        "text": "How Does It Generate an Answer?"
      },
      {
        "level": 2,
        "text": "Why It Sounds Confident but Can Be Wrong"
      },
      {
        "level": 3,
        "text": "Three quick checks before you use an answer"
      },
      {
        "level": 2,
        "text": "How to Get Better Answers"
      },
      {
        "level": 2,
        "text": "Is ChatGPT Thinking Like a Person?"
      },
      {
        "level": 2,
        "text": "Using AI Tools Responsibly"
      }
    ],
    "internal_links": [
      {
        "url": "/blog/what-is-prompt-engineering-a-simple-guide",
        "anchor_text": "prompt engineering guide"
      },
      {
        "url": "/blog/how-to-make-your-own-chatbot-with-ai",
        "anchor_text": "making your own chatbot with AI"
      },
      {
        "url": "/services",
        "anchor_text": "my services"
      }
    ],
    "external_references": [
      {
        "title": "What is ChatGPT?",
        "url": "https://help.openai.com/en/articles/6783457-what-is-chatgpt",
        "publisher": "OpenAI Help Center"
      },
      {
        "title": "Best practices for prompt engineering with the OpenAI API",
        "url": "https://help.openai.com/en/articles/6654000-best-practices-for-prompt-engineering-with-the-openai-api",
        "publisher": "OpenAI Help Center"
      }
    ],
    "faqs": [
      {
        "question": "What is ChatGPT in simple words?",
        "answer": "ChatGPT is an AI chatbot that predicts and generates text in response to your questions or instructions."
      },
      {
        "question": "Does ChatGPT think like a human?",
        "answer": "No. It generates plausible language from patterns in training data, so it can sound confident while still being wrong."
      },
      {
        "question": "Should I check answers that feel confident?",
        "answer": "Yes. Verify names, dates, numbers, links and important advice against trusted sources before you rely on or publish them."
      }
    ],
    "read_time": 3,
    "reading_time": 3
  },
  "what-is-the-youtube-algorithm-and-how-it-works": {
    "meta_title": "YouTube Algorithm Explained: How Videos Get Recommended",
    "meta_description": "Learn how the YouTube algorithm uses viewer watch history, watch time, clicks and engagement to recommend videos, and how creators can respond honestly.",
    "focus_keyword": "YouTube algorithm",
    "tags": "YouTube Algorithm, Video Marketing, YouTube Growth, Digital Marketing",
    "cover_alt": "Cover illustration explaining how the YouTube algorithm recommends videos to viewers",
    "cover_image_alt": "Cover illustration explaining how the YouTube algorithm recommends videos to viewers",
    "cover_image_width": 1184,
    "cover_image_height": 666,
    "content": "\n<p>YouTube recommends videos based on what viewers watch, how long they watch and whether they click and come back for more. There is no single switch that makes a video go viral, but there are clear things creators can improve.</p>\n\n<h2>What Does \"YouTube Algorithm\" Mean?</h2>\n<p>The phrase sounds like one rulebook, but it is really a recommendation system. It tries to choose videos a particular viewer is likely to watch and enjoy. YouTube's <a href=\"https://support.google.com/youtube/answer/141805?hl=en\" target=\"_blank\" rel=\"noopener noreferrer\">help page on how YouTube recommends videos</a> explains that recommendations are personalised and change as viewing habits change. The <a href=\"https://blog.youtube/inside-youtube/on-youtubes-recommendation-system/\" target=\"_blank\" rel=\"noopener noreferrer\">YouTube Blog's explanation of the recommendation system</a> is a useful deeper read.</p>\n\n<h2>Signals It Uses</h2>\n<p>In simple terms, YouTube looks at signals such as what a viewer has watched, which videos they click, how long they stay, and whether they come back for more. Likes, comments, shares and subscriptions can also help show engagement, but no one outside YouTube knows the exact weight of each signal.</p>\n<h3>What this means for creators</h3>\n<p>Do not chase a fake shortcut. A misleading thumbnail might get a click, but if people leave early, the video is unlikely to be recommended widely. The practical goal is a truthful match between what you promise and what you deliver.</p>\n\n<h2>What Creators Can Control</h2>\n<h3>An honest title and thumbnail</h3>\n<p>Your title and thumbnail should tell the viewer what the video is actually about. Use clear words a real person would search for. Avoid shouting or promises the video does not keep.</p>\n<h3>The first few seconds</h3>\n<p>Open with the result, problem or question. Do not waste the opening on a long logo animation. Viewers decide quickly whether the video is for them.</p>\n<h3>Watchable structure</h3>\n<p>Keep the video focused on one topic. Cut repeated points, use simple visual changes and tell the viewer what comes next. A clear ending helps people understand what they learned.</p>\n<h3>A steady posting routine</h3>\n<p>Regular uploads give viewers a reason to return, but a smaller number of useful videos is better than daily filler. Keep a simple list of questions your audience asks and answer one per video.</p>\n\n<h2>Don't Chase Shortcuts</h2>\n<p>Buying views, swapping misleading titles or copying another creator's exact video can hurt trust and may break platform rules. Growth is not guaranteed, and a video that performs well today may not perform the same way tomorrow. Focus on the viewer's experience rather than guessing a secret formula.</p>\n\n<h2>A Simple Weekly Routine</h2>\n<p>Choose one question from real comments or customer conversations. Plan the opening, record a concise answer, write an honest title and add captions. After publishing, check which parts viewers watch and which topics they ask about next. Use that feedback for your next video.</p>\n<p>Video also works alongside search and social media. My guides to <a href=\"/blog/what-is-seo-and-how-does-it-work-a-simple-guide\">SEO</a> and <a href=\"/blog/what-is-digital-marketing-a-simple-guide-for-beginners\">digital marketing</a> explain how the pieces fit together. If you need help planning content for your business, see <a href=\"/services\">my services</a>.</p>\n",
    "headings": [
      {
        "level": 2,
        "text": "What Does \"YouTube Algorithm\" Mean?"
      },
      {
        "level": 2,
        "text": "Signals It Uses"
      },
      {
        "level": 3,
        "text": "What this means for creators"
      },
      {
        "level": 2,
        "text": "What Creators Can Control"
      },
      {
        "level": 3,
        "text": "An honest title and thumbnail"
      },
      {
        "level": 3,
        "text": "The first few seconds"
      },
      {
        "level": 3,
        "text": "Watchable structure"
      },
      {
        "level": 3,
        "text": "A steady posting routine"
      },
      {
        "level": 2,
        "text": "Don't Chase Shortcuts"
      },
      {
        "level": 2,
        "text": "A Simple Weekly Routine"
      }
    ],
    "internal_links": [
      {
        "url": "/blog/what-is-seo-and-how-does-it-work-a-simple-guide",
        "anchor_text": "SEO"
      },
      {
        "url": "/blog/what-is-digital-marketing-a-simple-guide-for-beginners",
        "anchor_text": "digital marketing"
      },
      {
        "url": "/services",
        "anchor_text": "my services"
      }
    ],
    "external_references": [
      {
        "title": "How YouTube recommends videos",
        "url": "https://support.google.com/youtube/answer/141805?hl=en",
        "publisher": "YouTube Help"
      },
      {
        "title": "On YouTube's recommendation system",
        "url": "https://blog.youtube/inside-youtube/on-youtubes-recommendation-system/",
        "publisher": "YouTube Blog"
      }
    ],
    "faqs": [
      {
        "question": "What is the YouTube algorithm in simple words?",
        "answer": "It is the recommendation system that decides which videos to suggest to a viewer, based on signals such as what they watch, how long they watch and what they click."
      },
      {
        "question": "Can I guarantee my video will be recommended?",
        "answer": "No. No creator can guarantee recommendations. Honest titles, useful videos and a clear posting routine are practical things you can control."
      },
      {
        "question": "Do likes and comments matter?",
        "answer": "They can help show engagement, but YouTube does not publish the exact weight of each signal. Focus on making a video worth watching and discussing."
      }
    ],
    "read_time": 3,
    "reading_time": 3
  },
  "how-to-make-your-own-chatbot-with-ai": {
    "meta_title": "How to Make Your Own AI Chatbot: Beginner Guide",
    "meta_description": "Learn how to make your own AI chatbot: define its purpose and answers, write clear instructions, add a chat box and test it with real customer questions.",
    "focus_keyword": "make your own chatbot with AI",
    "tags": "AI Chatbot, Vibe Coding, No-Code, Customer Support, AI Tools",
    "cover_alt": "Cover image for a beginner's guide to building an AI chatbot with clear instructions and a chat box",
    "cover_image_alt": "Cover image for a beginner's guide to building an AI chatbot with clear instructions and a chat box",
    "cover_image_width": 738,
    "cover_image_height": 387,
    "content": "\n<p>A basic chatbot is just an AI model with instructions and a place to chat. You decide what questions it should answer, write those details in its instructions, and connect it to a simple chat box. Then you test it with real questions and keep improving.</p>\n\n<h2>What You Need to Build a Simple Chatbot</h2>\n<p>Start small. You need four things: a clear purpose, a short list of facts or answers, a chat interface and a way to test it. You do not need to build a complicated app on day one. If you can describe a website in plain words, you can describe a chatbot too. My guide to <a href=\"/blog/how-to-make-a-website-without-coding\">building a website without coding</a> follows a similar approach.</p>\n\n<h2>Step 1: Decide What Your Chatbot Should Help With</h2>\n<p>Pick one job. For a local shop, it might answer questions about opening hours, location and how to place an order. For a service business, it might explain the main services and invite the visitor to share their requirement. Do not try to answer everything.</p>\n<p>Write down what it should never do as well. Avoid medical, legal or financial advice. Never promise results or prices you have not confirmed. If a question is outside its scope, the chatbot should say so and point the visitor to a real contact option.</p>\n\n<h2>Step 2: Write Clear Instructions</h2>\n<p>Give the AI a role, a task, a tone and a limit. For example: \"You are a helpful assistant for a small business in Kaithal. Answer only using the details below. If you do not know, ask the visitor to send a WhatsApp message.\" That keeps the chat useful and honest.</p>\n<p>Add the facts it is allowed to use: services, timings, location and contact details. Keep the instructions short and easy to update. My <a href=\"/blog/what-is-prompt-engineering-a-simple-guide\">prompt engineering guide</a> explains how role, context, task and format make AI replies more reliable.</p>\n\n<h2>Step 3: Connect a Simple Chat Box</h2>\n<p>You can use a ready-made chat widget or ask an AI tool to create a simple chat box for your page. A basic version needs an input field, a send button and an area that shows the conversation. Add a clear note that the visitor is chatting with an AI assistant, and show a contact link for anything urgent.</p>\n\n<h2>Step 4: Test With Real Questions</h2>\n<p>Ask friends or customers for the questions they would really type. Include messy spelling, short questions and questions the bot cannot answer. Check whether it stays within its facts, whether it is polite and whether it points people to a human when needed.</p>\n<h3>Questions to test first</h3>\n<p>\"What are your timings?\", \"Where are you located?\", \"How much does it cost?\" and \"Can you help with something else?\" If the bot guesses at a price or invents a service, tighten the instructions.</p>\n\n<h2>Step 5: Share It and Keep Improving</h2>\n<p>Put the chatbot on a page where visitors already ask questions. Read the conversation logs if your tool provides them, note repeated misses and update the instructions. Do not collect sensitive personal details, and do not trick visitors into thinking a human is replying.</p>\n<p>My guide to <a href=\"/blog/what-is-chatgpt-and-how-does-it-actually-work\">how ChatGPT works</a> explains why AI answers can sound confident even when they are wrong. Test accordingly. If you want help building a website and a simple chatbot for your business, explore <a href=\"/services\">my services</a>.</p>\n",
    "headings": [
      {
        "level": 2,
        "text": "What You Need to Build a Simple Chatbot"
      },
      {
        "level": 2,
        "text": "Step 1: Decide What Your Chatbot Should Help With"
      },
      {
        "level": 2,
        "text": "Step 2: Write Clear Instructions"
      },
      {
        "level": 2,
        "text": "Step 3: Connect a Simple Chat Box"
      },
      {
        "level": 2,
        "text": "Step 4: Test With Real Questions"
      },
      {
        "level": 3,
        "text": "Questions to test first"
      },
      {
        "level": 2,
        "text": "Step 5: Share It and Keep Improving"
      }
    ],
    "internal_links": [
      {
        "url": "/blog/how-to-make-a-website-without-coding",
        "anchor_text": "building a website without coding"
      },
      {
        "url": "/blog/what-is-prompt-engineering-a-simple-guide",
        "anchor_text": "prompt engineering guide"
      },
      {
        "url": "/blog/what-is-chatgpt-and-how-does-it-actually-work",
        "anchor_text": "how ChatGPT works"
      },
      {
        "url": "/services",
        "anchor_text": "my services"
      }
    ],
    "external_references": [
      {
        "title": "What is ChatGPT?",
        "url": "https://help.openai.com/en/articles/6783457-what-is-chatgpt",
        "publisher": "OpenAI Help Center"
      },
      {
        "title": "Best practices for prompt engineering with the OpenAI API",
        "url": "https://help.openai.com/en/articles/6654000-best-practices-for-prompt-engineering-with-the-openai-api",
        "publisher": "OpenAI Help Center"
      },
      {
        "title": "Your first website",
        "url": "https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Your_first_website",
        "publisher": "MDN Web Docs"
      }
    ],
    "faqs": [
      {
        "question": "Can I build a chatbot without coding?",
        "answer": "Yes. For a simple support chatbot, you can use a ready-made chat widget and write clear instructions plus a short list of verified business facts."
      },
      {
        "question": "What should a small business chatbot answer?",
        "answer": "Start with common questions such as opening hours, location, services and how to contact a human. Keep it to one clear purpose."
      },
      {
        "question": "How do I stop a chatbot from making things up?",
        "answer": "Tell it to use only the facts you provide, ask it to hand over to a human when unsure, test it with real questions and review its replies regularly."
      }
    ],
    "read_time": 3,
    "reading_time": 3
  },
  "what-is-digital-marketing-a-simple-guide-for-beginners": {
    "meta_title": "What Is Digital Marketing? Simple Beginner Guide",
    "meta_description": "Learn what digital marketing is and how channels like social media, search, email and video work together, plus a simple way to choose your first channel.",
    "focus_keyword": "what is digital marketing",
    "tags": "Digital Marketing, Social Media, SEO, Email Marketing, Beginners",
    "cover_alt": "Cover illustration introducing digital marketing channels for beginners",
    "cover_image_alt": "Cover illustration introducing digital marketing channels for beginners",
    "cover_image_width": 547,
    "cover_image_height": 365,
    "content": "\n<p>Digital marketing is promoting a business online through channels like social media, search, email and video. You don't need all of them at once. Pick one channel where your customers already spend time, post useful content regularly, and track what works before adding more.</p>\n\n<h2>What Does Digital Marketing Include?</h2>\n<p>Digital marketing is a broad name for several ways to connect with people online. <strong>Social media</strong> helps a business show its personality and answer questions. <strong>Search</strong> helps people find your website when they type a problem into Google. <strong>Email</strong> lets you keep in touch with people who already know you. <strong>Video</strong> can show how something works or build trust.</p>\n<p>These channels are not competitors for your attention. They can support each other. A helpful video can be shared on social media, a clear website page can answer a search, and a simple follow-up email can help a customer return.</p>\n\n<h2>Why You Don't Need Every Channel at Once</h2>\n<p>Trying to post on five platforms in your first week usually leads to rushed content and confusion. It is better to choose one channel, learn what your audience responds to and do it consistently. You can add another channel when you know what to say and who you are saying it to.</p>\n\n<h2>Start With One Channel: A Simple Process</h2>\n<h3>1. Know the customer</h3>\n<p>Write down one person you want to help. What questions do they ask before buying? What worries them? Choose a channel based on where they already spend time, not where you happen to feel comfortable.</p>\n<h3>2. Choose a clear goal</h3>\n<p>A goal can be simple: help more local people find your shop, explain one service or invite visitors to send a WhatsApp enquiry. Pick one goal for the month and make every post point towards it.</p>\n<h3>3. Create useful content</h3>\n<p>Teach one small thing, answer one common question or show how your work is done. Write it the way you would explain it to a customer standing in front of you. Keep your logo and colours consistent so people recognise your posts.</p>\n<h3>4. Track one simple number</h3>\n<p>If your goal is enquiries, count how many messages or calls mention your post. If your goal is reach, check whether people are saving, sharing or replying. You do not need a complicated dashboard on day one.</p>\n\n<h2>A Look at the Main Channels</h2>\n<h3>Social media</h3>\n<p>Useful for showing recent work, answering questions and staying visible. Pick one or two platforms where your customers already are, and reply to comments politely.</p>\n<h3>Search and SEO</h3>\n<p>Useful when people are actively looking for a service. A clear website page that answers their search is one of the best foundations. Read my <a href=\"/blog/what-is-seo-and-how-does-it-work-a-simple-guide\">simple guide to SEO</a> to understand the basics.</p>\n<h3>Video</h3>\n<p>Short and long videos can show a product, explain a process or answer a common question. If you want to understand how YouTube recommends videos, read <a href=\"/blog/what-is-the-youtube-algorithm-and-how-it-works\">why the YouTube algorithm recommends some videos</a>.</p>\n\n<h2>What to Track First</h2>\n<p>Keep it simple. Track enquiries, replies, saves, shares or website visits. When one type of post brings better conversations, create more like it. If nothing works after a fair try, change the topic or the headline rather than buying followers.</p>\n\n<h2>Common Beginner Mistakes</h2>\n<p>Copying a competitor's every post, posting without a clear audience, ignoring comments and making claims you cannot prove are common traps. Another mistake is chasing every new platform. Do not promise guaranteed sales or fake reviews. Trust grows when your posts are clear and honest.</p>\n\n<h2>A Simple Weekly Routine</h2>\n<p>On Monday choose one customer question. Create one piece of content around it. On Wednesday check replies and messages. On Friday note what people asked about. That gives you a topic for next week without guesswork.</p>\n<p>If you want to learn more, Google's <a href=\"https://grow.google/certificates/digital-marketing-ecommerce/\" target=\"_blank\" rel=\"noopener noreferrer\">Digital Marketing and E-commerce certificate page</a> and <a href=\"https://skillshop.withgoogle.com/\" target=\"_blank\" rel=\"noopener noreferrer\">Google Skillshop</a> offer learning resources. If you need practical help with your online presence, see <a href=\"/services\">my services</a>. To understand why local customers search before they visit, read <a href=\"/blog/why-small-businesses-in-kaithal-need-a-website\">why small businesses in Kaithal need a website</a>.</p>\n",
    "headings": [
      {
        "level": 2,
        "text": "What Does Digital Marketing Include?"
      },
      {
        "level": 2,
        "text": "Why You Don't Need Every Channel at Once"
      },
      {
        "level": 2,
        "text": "Start With One Channel: A Simple Process"
      },
      {
        "level": 3,
        "text": "1. Know the customer"
      },
      {
        "level": 3,
        "text": "2. Choose a clear goal"
      },
      {
        "level": 3,
        "text": "3. Create useful content"
      },
      {
        "level": 3,
        "text": "4. Track one simple number"
      },
      {
        "level": 2,
        "text": "A Look at the Main Channels"
      },
      {
        "level": 3,
        "text": "Social media"
      },
      {
        "level": 3,
        "text": "Search and SEO"
      },
      {
        "level": 3,
        "text": "Video"
      },
      {
        "level": 2,
        "text": "What to Track First"
      },
      {
        "level": 2,
        "text": "Common Beginner Mistakes"
      },
      {
        "level": 2,
        "text": "A Simple Weekly Routine"
      }
    ],
    "internal_links": [
      {
        "url": "/blog/what-is-seo-and-how-does-it-work-a-simple-guide",
        "anchor_text": "simple guide to SEO"
      },
      {
        "url": "/blog/what-is-the-youtube-algorithm-and-how-it-works",
        "anchor_text": "why the YouTube algorithm recommends some videos"
      },
      {
        "url": "/services",
        "anchor_text": "my services"
      },
      {
        "url": "/blog/why-small-businesses-in-kaithal-need-a-website",
        "anchor_text": "why small businesses in Kaithal need a website"
      }
    ],
    "external_references": [
      {
        "title": "Digital Marketing and E-commerce Certificate",
        "url": "https://grow.google/certificates/digital-marketing-ecommerce/",
        "publisher": "Google"
      },
      {
        "title": "Google Skillshop",
        "url": "https://skillshop.withgoogle.com/",
        "publisher": "Google"
      },
      {
        "title": "SEO Starter Guide",
        "url": "https://developers.google.com/search/docs/fundamentals/seo-starter-guide",
        "publisher": "Google Search Central"
      }
    ],
    "faqs": [
      {
        "question": "What is digital marketing in simple words?",
        "answer": "It is promoting a business or service online using useful content and clear pages on channels such as social media, search, email and video."
      },
      {
        "question": "Should a beginner use every social platform?",
        "answer": "No. Pick one channel where your customers already spend time, learn what works and add another only when the first one is manageable."
      },
      {
        "question": "How do I know if digital marketing is working?",
        "answer": "Choose one simple goal and track a relevant action, such as messages, calls, replies or website visits, then improve your content based on what happened."
      }
    ],
    "read_time": 4,
    "reading_time": 4
  },
  "why-small-businesses-in-kaithal-need-a-website": {
    "meta_title": "Why Kaithal Small Businesses Need a Website | Naina",
    "meta_description": "Why small businesses in Kaithal need a website: build trust, stay visible 24x7, help local customers find you on Google and receive direct enquiries.",
    "focus_keyword": "small business website Kaithal",
    "tags": "Small Business, Kaithal, Local SEO, Website, Haryana",
    "cover_alt": "Cover image for an article explaining why small businesses in Kaithal need a website",
    "cover_image_alt": "Cover image for an article explaining why small businesses in Kaithal need a website",
    "cover_image_width": 678,
    "cover_image_height": 452,
    "content": "\n<p>A website builds trust, because people now check online before they visit a shop, clinic or coaching centre. It is open 24x7 and answers common questions while you are busy. It also helps people in Kaithal find you on Google and contact you directly by call or WhatsApp.</p>\n\n<h2>People Check Online Before They Visit</h2>\n<p>When someone in Kaithal needs a service, they often ask around first and then search on their phone. They want to know what you offer, where you are, when you are open and how to reach you. If they only find an old message or an incomplete listing, they may move on to the next option.</p>\n<p>A simple website gives them one clear place to check. It does not need to be complicated. It needs to be accurate, fast on mobile and easy to contact you from.</p>\n\n<h2>A Website Builds Trust Before the First Call</h2>\n<p>Your website shows that your business is real and explains what you do. Add your story, real photos and the services you actually provide. Do not use fake reviews or exaggerated claims; honest information builds better trust. A clear page can make the first conversation easier because the customer already understands your work.</p>\n\n<h2>Your Website Answers Questions While You Are Busy</h2>\n<p>It works even when your shop is closed or you are serving another customer. Visitors can read your opening hours, check your location, see whether you handle their problem and tap a button to message you. Put these details in plain language and repeat the main action at the top and bottom of the page.</p>\n\n<h2>Help Customers in Kaithal Find You on Google</h2>\n<p>Your website also helps search engines understand what you offer and where you are. Add the name of your service and your locality naturally on the page, not as a keyword list. Claim and complete your Google Business Profile as well, using the same business name, address and phone number. Google's <a href=\"https://support.google.com/business/answer/7091\" target=\"_blank\" rel=\"noopener noreferrer\">guide to adding your Business Profile</a> explains the steps, and my <a href=\"/blog/what-is-seo-and-how-does-it-work-a-simple-guide\">simple SEO guide</a> covers the website basics.</p>\n<h3>Share one link everywhere</h3>\n<p>Put your website link on your WhatsApp status, Instagram bio, Google Business Profile and any printed material. When a customer asks for details, one link is easier than sending five photos and a long paragraph.</p>\n\n<h2>What Should a Small Business Website Include?</h2>\n<p>Start with a clear home page and a few useful sections: what you offer, where you are, your hours, a phone or WhatsApp button and a few real photos. Add a short about section so people know who they are dealing with. Ask a friend to test it on their phone and tell you what feels confusing.</p>\n\n<h2>You Don't Need to Start With Everything</h2>\n<p>You can start with one good page and add more later. With vibe coding, you can describe what you need and improve it one change at a time; my guide to <a href=\"/blog/how-to-make-a-website-without-coding\">making a website without coding</a> walks through the process. If you want help planning and building it, see <a href=\"/services\">my services</a> or read <a href=\"/blog/about-naina-jangra-website-builder-social-media-manager-in-kaithal\">more about my work in Kaithal</a>.</p>\n\n<h2>Next Step</h2>\n<p>Write down the three questions customers ask you most often. Those answers are the starting point for your website. Once the site is live, keep it updated with real timings, real photos and the contact methods you actually use.</p>\n",
    "headings": [
      {
        "level": 2,
        "text": "People Check Online Before They Visit"
      },
      {
        "level": 2,
        "text": "A Website Builds Trust Before the First Call"
      },
      {
        "level": 2,
        "text": "Your Website Answers Questions While You Are Busy"
      },
      {
        "level": 2,
        "text": "Help Customers in Kaithal Find You on Google"
      },
      {
        "level": 3,
        "text": "Share one link everywhere"
      },
      {
        "level": 2,
        "text": "What Should a Small Business Website Include?"
      },
      {
        "level": 2,
        "text": "You Don't Need to Start With Everything"
      },
      {
        "level": 2,
        "text": "Next Step"
      }
    ],
    "internal_links": [
      {
        "url": "/blog/what-is-seo-and-how-does-it-work-a-simple-guide",
        "anchor_text": "simple SEO guide"
      },
      {
        "url": "/blog/how-to-make-a-website-without-coding",
        "anchor_text": "making a website without coding"
      },
      {
        "url": "/services",
        "anchor_text": "my services"
      },
      {
        "url": "/blog/about-naina-jangra-website-builder-social-media-manager-in-kaithal",
        "anchor_text": "more about my work in Kaithal"
      }
    ],
    "external_references": [
      {
        "title": "Add or claim your Business Profile",
        "url": "https://support.google.com/business/answer/7091",
        "publisher": "Google Business Profile Help"
      },
      {
        "title": "SEO Starter Guide",
        "url": "https://developers.google.com/search/docs/fundamentals/seo-starter-guide",
        "publisher": "Google Search Central"
      },
      {
        "title": "Your first website",
        "url": "https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Your_first_website",
        "publisher": "MDN Web Docs"
      }
    ],
    "faqs": [
      {
        "question": "Why does a small shop in Kaithal need a website?",
        "answer": "A website gives people one clear place to check your services, location, hours and contact details before they visit or call."
      },
      {
        "question": "Can I use WhatsApp instead of a website?",
        "answer": "WhatsApp is useful for conversations, but a website can answer common questions and help people find you online first. The two work well together."
      },
      {
        "question": "How much should a first website include?",
        "answer": "Start with the essentials: what you offer, where you are, your hours, real photos and a clear contact button. You can add more sections later."
      }
    ],
    "read_time": 3,
    "reading_time": 3
  },
  "about-naina-jangra-website-builder-social-media-manager-in-kaithal": {
    "meta_title": "About Naina Jangra: Website Builder in Kaithal",
    "meta_description": "Meet Naina Jangra, a BCA student at MDU and website builder from Kaithal, Haryana, building websites, AI chatbots, games and social media content.",
    "focus_keyword": "Naina Jangra Kaithal",
    "tags": "About Naina Jangra, Kaithal, Website Developer, AI Chatbots, Digital Marketing",
    "cover_alt": "Portrait of Naina Jangra, website builder and social media manager from Kaithal, Haryana",
    "cover_image_alt": "Portrait of Naina Jangra, website builder and social media manager from Kaithal, Haryana",
    "cover_image_width": 1086,
    "cover_image_height": 1448,
    "content": "\n<p>I'm Naina Jangra, a BCA student at MDU University and a website builder from Kaithal, Haryana. I build websites, chatbots and games for local businesses and schools. I'm also trained in AI-powered digital marketing and love turning ideas into real products.</p>\n\n<h2>Who Is Naina Jangra?</h2>\n<p>I am a student and builder based in Kaithal. My work sits where web development, AI tools and practical digital marketing meet. I like taking a problem a small business or school actually has and turning it into a simple website or tool that people can use.</p>\n<p>Right now I am studying for my BCA at Maharshi Dayanand University (MDU) while building projects for local shops, salons and schools. Learning and building go together for me: every project teaches something I can apply to the next one.</p>\n\n<h2>What Do I Build?</h2>\n<h3>Websites</h3>\n<p>I build responsive websites that work well on phones and computers. The focus is on clear information, easy contact options and a design that feels right for the business. You can read about a recent project in <a href=\"/blog/how-i-built-a-school-website-using-vibe-coding\">how I built a school website using vibe coding</a>.</p>\n<h3>AI chatbots</h3>\n<p>I build AI chatbots for local businesses and schools. A useful chatbot answers common questions clearly and hands the person over to a human when it is unsure. My beginner guide to <a href=\"/blog/how-to-make-your-own-chatbot-with-ai\">making a chatbot with AI</a> explains the basics of how that works.</p>\n<h3>Games and interactive ideas</h3>\n<p>I also build simple games and interactive projects. They are a fun way to practise design, logic and testing, and they often teach me new ways to make websites more engaging.</p>\n<h3>Digital marketing and social media</h3>\n<p>I am trained in AI-powered digital marketing and help with social media work. That includes planning useful content, writing clear pages and thinking about how people find a business online. See my explainers on <a href=\"/blog/what-is-digital-marketing-a-simple-guide-for-beginners\">digital marketing</a> and <a href=\"/blog/what-is-seo-and-how-does-it-work-a-simple-guide\">SEO</a> for practical starting points.</p>\n\n<h2>Why I Work With Local Businesses</h2>\n<p>Small businesses in Kaithal and nearby areas often have great work but no clear online home. I enjoy making technology feel simple and useful for them. A website does not need ten complicated pages to help: it needs accurate details, a clear next step and enough trust for someone to make contact.</p>\n<p>I also like working with schools and coaching spaces, where clear information and easy communication matter. You can read <a href=\"/blog/why-small-businesses-in-kaithal-need-a-website\">why small businesses in Kaithal need a website</a> to see how I think about local projects.</p>\n\n<h2>How I Approach a Project</h2>\n<p>I start by listening to what the person needs and who will use the result. Then I build a simple first version and test it on a phone. I make changes one at a time instead of trying to finish everything in one go. If I do not know something, I check it rather than guessing.</p>\n<p>AI tools help me move faster, but I review every detail. Facts, contact numbers, links and images should be accurate before anything goes live.</p>\n\n<h2>Projects and Learning</h2>\n<p>You can see selected work on my <a href=\"/projects\">projects page</a>. Alongside client-style projects, I keep practising with new tools and writing what I learn so other beginners can follow the same steps.</p>\n\n<h2>How to Get in Touch</h2>\n<p>If you need a website, an AI chatbot or help with social media content, I would be happy to hear about your idea. Visit my <a href=\"/services\">services page</a> or use the <a href=\"/#contact\">contact section</a>. You can also message me on WhatsApp from the button on this site.</p>\n",
    "headings": [
      {
        "level": 2,
        "text": "Who Is Naina Jangra?"
      },
      {
        "level": 2,
        "text": "What Do I Build?"
      },
      {
        "level": 3,
        "text": "Websites"
      },
      {
        "level": 3,
        "text": "AI chatbots"
      },
      {
        "level": 3,
        "text": "Games and interactive ideas"
      },
      {
        "level": 3,
        "text": "Digital marketing and social media"
      },
      {
        "level": 2,
        "text": "Why I Work With Local Businesses"
      },
      {
        "level": 2,
        "text": "How I Approach a Project"
      },
      {
        "level": 2,
        "text": "Projects and Learning"
      },
      {
        "level": 2,
        "text": "How to Get in Touch"
      }
    ],
    "internal_links": [
      {
        "url": "/blog/how-i-built-a-school-website-using-vibe-coding",
        "anchor_text": "how I built a school website using vibe coding"
      },
      {
        "url": "/blog/how-to-make-your-own-chatbot-with-ai",
        "anchor_text": "making a chatbot with AI"
      },
      {
        "url": "/blog/what-is-digital-marketing-a-simple-guide-for-beginners",
        "anchor_text": "digital marketing"
      },
      {
        "url": "/blog/what-is-seo-and-how-does-it-work-a-simple-guide",
        "anchor_text": "SEO"
      },
      {
        "url": "/blog/why-small-businesses-in-kaithal-need-a-website",
        "anchor_text": "why small businesses in Kaithal need a website"
      },
      {
        "url": "/projects",
        "anchor_text": "projects page"
      },
      {
        "url": "/services",
        "anchor_text": "services page"
      },
      {
        "url": "/#contact",
        "anchor_text": "contact section"
      }
    ],
    "external_references": [
      {
        "title": "Your first website",
        "url": "https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Your_first_website",
        "publisher": "MDN Web Docs"
      },
      {
        "title": "What is ChatGPT?",
        "url": "https://help.openai.com/en/articles/6783457-what-is-chatgpt",
        "publisher": "OpenAI Help Center"
      }
    ],
    "faqs": [
      {
        "question": "Who is Naina Jangra?",
        "answer": "Naina Jangra is a BCA student at MDU University and a website builder from Kaithal, Haryana, who builds websites, AI chatbots and games for local businesses and schools."
      },
      {
        "question": "What services does Naina Jangra offer?",
        "answer": "You can ask about responsive websites, AI chatbots, simple games and interactive projects, and digital marketing and social media work."
      },
      {
        "question": "How can I contact Naina Jangra?",
        "answer": "Use the contact section on this website, visit the services page or send a message on WhatsApp using the number shown on the site."
      }
    ],
    "read_time": 3,
    "reading_time": 3
  },
  "how-i-built-a-school-website-using-vibe-coding": {
    "meta_title": "How I Built a School Website With Vibe Coding",
    "meta_description": "How I built a school website with vibe coding: a Groq-powered chatbot, an AI robot tour and a working contact form, built one tested feature at a time.",
    "focus_keyword": "school website vibe coding",
    "tags": "Vibe Coding, School Website, AI Chatbot, Groq, Web Development",
    "cover_alt": "Cover image for a case study on building a school website using vibe coding, a Groq chatbot and an AI robot tour",
    "cover_image_alt": "Cover image for a case study on building a school website using vibe coding, a Groq chatbot and an AI robot tour",
    "cover_image_width": 605,
    "cover_image_height": 330,
    "content": "\n<p>For the school website I used vibe coding to describe each feature to AI and refine it step by step. The site includes a chatbot powered by Groq, an AI robot tour and a working contact form. The biggest lesson was to build one feature at a time and test it before moving on.</p>\n\n<h2>What Is Vibe Coding?</h2>\n<p>Vibe coding means describing what you want in plain words and working with an AI assistant to build it. Instead of writing every line by hand, I explained the page or feature, checked the result, and asked for specific changes. My earlier guide to <a href=\"/blog/how-to-make-a-website-without-coding\">making a website without coding</a> explains the approach for beginners.</p>\n\n<h2>Starting With the School's Needs</h2>\n<p>Before asking AI for anything, I listed what a school website should help visitors do. Parents and students need to find basic information and contact the school easily. A school also needs a clear way to show what makes it different. I turned those needs into a short list of pages and features, then built the simplest version first.</p>\n\n<h2>Feature 1: The School Information Pages</h2>\n<p>I started with clear sections for the school's details. The aim was simple navigation and text that reads well on a phone. I described the layout, wrote the headings and checked each page in the browser. When a section felt crowded, I asked for one change at a time instead of rebuilding the whole page.</p>\n\n<h2>Feature 2: A Chatbot Powered by Groq</h2>\n<p>The school website includes a chatbot powered by Groq. I wrote down the questions it should answer and the tone it should use. The chatbot is meant to help visitors find information, not to invent answers. I tested it with common questions and checked that it stayed on topic. If you want to understand the building blocks, read my guide to <a href=\"/blog/how-to-make-your-own-chatbot-with-ai\">making your own chatbot with AI</a>. Groq's <a href=\"https://console.groq.com/docs/overview\" target=\"_blank\" rel=\"noopener noreferrer\">developer documentation</a> is the place to learn about the platform.</p>\n\n<h2>Feature 3: An AI Robot Tour</h2>\n<p>I also added an AI robot tour to guide visitors around the site. I described the flow I wanted, tested the steps and refined the wording. The lesson was to treat it like a real visitor journey: can someone follow it without getting stuck? Clear prompts matter here too, and my guide to <a href=\"/blog/what-is-prompt-engineering-a-simple-guide\">prompt engineering</a> covers the basics I use.</p>\n\n<h2>Feature 4: A Working Contact Form</h2>\n<p>The contact form had to actually work. I tested it with sample messages, checked that the important fields were clear and made sure errors were easy to understand. A form that looks nice but does not deliver a message is worse than a simple WhatsApp link. On the final site, visitors have a direct way to reach the school.</p>\n\n<h2>What I Learned About Vibe Coding</h2>\n<h3>One feature at a time</h3>\n<p>It is tempting to ask for everything at once. Every time I added one feature and tested it, I found small problems sooner. That saved time later.</p>\n<h3>Test on a phone</h3>\n<p>A page can look fine on a laptop and feel awkward on a phone. Check buttons, text size and spacing on a real mobile screen.</p>\n<h3>Review AI output</h3>\n<p>AI can write quickly, but it can also make things up. Check every link, name, number and claim. Read my explanation of <a href=\"/blog/what-is-chatgpt-and-how-does-it-actually-work\">how ChatGPT works</a> if you want to understand why checking matters.</p>\n\n<h2>Final Thoughts</h2>\n<p>This project showed me that vibe coding is most useful when you stay involved: describe clearly, test often and keep the user's need in view. If you are planning a website for a school or local business, explore <a href=\"/services\">my services</a> or get in touch through the contact section.</p>\n",
    "headings": [
      {
        "level": 2,
        "text": "What Is Vibe Coding?"
      },
      {
        "level": 2,
        "text": "Starting With the School's Needs"
      },
      {
        "level": 2,
        "text": "Feature 1: The School Information Pages"
      },
      {
        "level": 2,
        "text": "Feature 2: A Chatbot Powered by Groq"
      },
      {
        "level": 2,
        "text": "Feature 3: An AI Robot Tour"
      },
      {
        "level": 2,
        "text": "Feature 4: A Working Contact Form"
      },
      {
        "level": 2,
        "text": "What I Learned About Vibe Coding"
      },
      {
        "level": 3,
        "text": "One feature at a time"
      },
      {
        "level": 3,
        "text": "Test on a phone"
      },
      {
        "level": 3,
        "text": "Review AI output"
      },
      {
        "level": 2,
        "text": "Final Thoughts"
      }
    ],
    "internal_links": [
      {
        "url": "/blog/how-to-make-a-website-without-coding",
        "anchor_text": "making a website without coding"
      },
      {
        "url": "/blog/how-to-make-your-own-chatbot-with-ai",
        "anchor_text": "making your own chatbot with AI"
      },
      {
        "url": "/blog/what-is-prompt-engineering-a-simple-guide",
        "anchor_text": "prompt engineering"
      },
      {
        "url": "/blog/what-is-chatgpt-and-how-does-it-actually-work",
        "anchor_text": "how ChatGPT works"
      },
      {
        "url": "/services",
        "anchor_text": "my services"
      }
    ],
    "external_references": [
      {
        "title": "Groq documentation overview",
        "url": "https://console.groq.com/docs/overview",
        "publisher": "Groq"
      },
      {
        "title": "Your first website",
        "url": "https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Your_first_website",
        "publisher": "MDN Web Docs"
      },
      {
        "title": "What is ChatGPT?",
        "url": "https://help.openai.com/en/articles/6783457-what-is-chatgpt",
        "publisher": "OpenAI Help Center"
      }
    ],
    "faqs": [
      {
        "question": "What features did the school website include?",
        "answer": "The site included school information pages, a chatbot powered by Groq, an AI robot tour and a working contact form."
      },
      {
        "question": "What was the main lesson from using vibe coding?",
        "answer": "Build and test one feature at a time. Clear instructions and regular browser checks make it easier to spot problems before moving on."
      },
      {
        "question": "Can vibe coding be used for a school website?",
        "answer": "Yes, for a practical site with clear content and simple features. Keep testing on mobile and review all AI-generated text, facts and links before publishing."
      }
    ],
    "read_time": 4,
    "reading_time": 4
  }
};

const PENDING_CONTENT_UPDATED_AT = '2026-12-28T15:49:25.000Z';

const COVER_OVERRIDES = {
  "how-to-make-a-website-without-coding": "/assets/images/blog/no-code-website.jpg",
  "what-is-digital-marketing-a-simple-guide-for-beginners": "/assets/images/blog/digital-marketing.jpg",
  "why-small-businesses-in-kaithal-need-a-website": "/assets/images/blog/kaithal-shop.jpg",
  "how-i-built-a-school-website-using-vibe-coding": "/assets/images/blog/vibe-coding.jpg",
  "what-is-chatgpt-and-how-does-it-actually-work": "/assets/images/blog/chatgpt-ai.jpg",
  "how-to-make-your-own-chatbot-with-ai": "/assets/images/blog/chatbot-code.jpg"
};

const LEGACY_LOW_RES_COVER = new RegExp(
  'storage/v1/object/public/media/blog/(?:' +
    "1797066888478-images__13_\\.jpg|1797067382187-images__15_\\.jpg|1797067450466-images__16_\\.jpg|1797067515389-images__17_\\.jpg|1797084146797-images__18_\\.jpg|1797084348918-images\\.png" +
  ')',
  'i'
);

function applyPendingSeoUpgrade(row) {
  if (!row || typeof row !== 'object') return row;
  const slug = String(row.slug || '');
  let out = row;
  let overlaid = false;

  const upgrade = PENDING_UPGRADES[slug];
  if (upgrade && row.external_references == null) {
    out = { ...row, ...upgrade };
    overlaid = true;
  }

  const cover = COVER_OVERRIDES[slug];
  if (cover && LEGACY_LOW_RES_COVER.test(String(out.cover_url || ''))) {
    out = {
      ...out,
      cover_url: cover,
      cover_image_url: cover,
      cover_image: cover,
      cover_image_width: 1200,
      cover_image_height: 630,
    };
    overlaid = true;
  }

  if (overlaid) {
    out = { ...out, updated_at: PENDING_CONTENT_UPDATED_AT };
  }

  return out;
}

module.exports = { applyPendingSeoUpgrade, PENDING_UPGRADES, COVER_OVERRIDES, PENDING_CONTENT_UPDATED_AT };
