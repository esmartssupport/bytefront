"""Launch batch — six original, source-verified articles. Each is written from the research
gathered on 2026-12-04 (official pricing pages, OpenAI/Google/Anthropic announcements, support docs,
and named technology publications). No invented testing, quotes or statistics."""
import json, os
OUT = os.path.join(os.path.dirname(__file__), "articles")
os.makedirs(OUT, exist_ok=True)

def src(items):
    return "<div class='bf-sources'><h2>Sources</h2><ol>" + "".join(f"<li><a href='{u}' rel='noopener' target='_blank'>{t}</a></li>" for t, u in items) + "</ol></div>"

def faq(items):
    return "<div class='bf-faq'><h2>Frequently asked questions</h2>" + "".join(f"<details><summary>{q}</summary><p>{a}</p></details>" for q, a in items) + "</div>"

def takeaways(items):
    return "<div class='bf-takeaways'><h2>Key takeaways</h2><ul>" + "".join(f"<li>{i}</li>" for i in items) + "</ul></div>"

def answer(t):
    return f"<div class='bf-answer'><strong>In short:</strong> {t}</div>"

A = []

# 1 -----------------------------------------------------------------------
A.append({
"slug": "chatgpt-vs-claude-vs-gemini-plans-pricing",
"title": "ChatGPT vs Claude vs Gemini: Plans, Prices and Which One to Pick (December 2026)",
"labels": ["Comparisons", "ChatGPT", "Claude AI", "Google Gemini", "AI Tools"],
"category": "Comparisons",
"description": "ChatGPT, Claude and Gemini compared on free tiers, paid plan prices and what each plan unlocks, using the official pricing pages as of December 2026.",
"html": answer("All three assistants have a usable free tier. The standard paid plans cost about $20 a month each (ChatGPT Plus $20, Claude Pro $20, Google AI Pro $19.99). ChatGPT also has an $8 Go tier and a $200 Pro tier; Claude has Max at $100 or $200; Google has AI Plus at $7.99 and AI Ultra at $99.99 or $199.99. Pick based on the ecosystem you already work in, not on price.") + """
<p>Choosing an AI assistant in 2026 is less about which model is "smartest" this month and more about which plan fits how you work. OpenAI, Anthropic and Google now sell remarkably similar ladders: a free tier, a budget tier, a roughly $20 "pro" tier and one or two premium tiers at $100&ndash;$200. The differences are in usage limits, bundled products and ecosystem integration.</p>
<p>This comparison uses each company's official pricing page and announcements as of December 2026. Prices are US list prices; local pricing and taxes vary, and all three companies change plans frequently &mdash; check the linked pages before you subscribe.</p>
<h2>Plan ladders side by side</h2>
<table>
<thead><tr><th>Tier</th><th>ChatGPT (OpenAI)</th><th>Claude (Anthropic)</th><th>Gemini (Google)</th></tr></thead>
<tbody>
<tr><td>Free</td><td>Free &mdash; unlimited everyday text chats with limits on uploads, images, voice and deep research</td><td>Free &mdash; daily usage caps; web search, voice and connectors included</td><td>Free &mdash; Gemini app with standard limits</td></tr>
<tr><td>Budget</td><td>Go &mdash; $8/mo, more messages, uploads and image creation; may include ads</td><td>&mdash;</td><td>AI Plus &mdash; $7.99/mo, 2&times; standard usage limits</td></tr>
<tr><td>Standard</td><td>Plus &mdash; $20/mo, advanced reasoning models, expanded limits, projects and custom GPTs</td><td>Pro &mdash; $20/mo ($17/mo annual), at least 5&times; free usage, Claude Code and more</td><td>AI Pro &mdash; $19.99/mo, higher limits, Gemini in Gmail/Docs, 2 TB storage, Google Cloud credit</td></tr>
<tr><td>Premium</td><td>Pro &mdash; from $200/mo, 5&times; or 20&times; more usage, pro reasoning, maximum deep research</td><td>Max &mdash; $100/mo (5&times; Pro) or $200/mo (20&times; Pro)</td><td>AI Ultra &mdash; $99.99/mo (5&times; Pro limits) or $199.99/mo (20&times; Pro limits)</td></tr>
</tbody>
</table>
<h2>What is actually different?</h2>
<h3>Free tiers: all usable, all capped</h3>
<p>OpenAI's pricing page describes the free plan as unlimited text chat (subject to abuse guardrails) with limited uploads, image generation, voice and deep research. Anthropic's free plan gives session-based usage that resets every few hours and includes web search and voice mode. Google's free Gemini app has standard limits, with premium features reaching the cap faster. If you only chat a few times a day, any of the three is enough &mdash; see our guide to <a href='/search/label/Free%20AI%20Tools'>free AI tools</a>.</p>
<h3>Budget tiers: ChatGPT Go and Google AI Plus</h3>
<p>OpenAI rolled ChatGPT Go out worldwide in January 2026 at $8 per month (localised in some markets), with more messages, uploads, image creation and longer memory than Free. OpenAI notes the Go plan "may include ads". Google's AI Plus at $7.99 doubles the standard usage limits and includes some Gemini features in Google apps. Anthropic has no equivalent tier.</p>
<h3>The $20 tier is where most people should land</h3>
<p>ChatGPT Plus, Claude Pro and Google AI Pro are priced within a cent of each other. The decision is ecosystem:</p>
<ul>
<li><strong>ChatGPT Plus</strong> adds advanced reasoning models, expanded limits, projects, tasks and custom GPTs, plus expanded access to Codex and ChatGPT Work.</li>
<li><strong>Claude Pro</strong> adds at least five times the free usage, access to Anthropic's larger models, Claude Code, and projects &mdash; see <a href='/search/label/Claude%20AI'>how to use Claude Projects</a>. Annual billing is available for Pro only.</li>
<li><strong>Google AI Pro</strong> is the best bundle if you live in Google Workspace: Gemini in Gmail, Docs and Sheets, NotebookLM with higher limits, 2 TB of storage and, after Google I/O 2026, a monthly Google Cloud credit and YouTube Premium Lite in selected countries.</li>
</ul>
<h3>Premium tiers are for heavy daily use</h3>
<p>The $100&ndash;$200 tiers mostly buy usage multipliers: Claude Max is 5&times; or 20&times; Pro usage; Google AI Ultra is 5&times; or 20&times; AI Pro limits (Google cut the top Ultra price from $250 to $200 at I/O 2026); ChatGPT Pro offers "5&times; or 20&times; more usage" plus pro-grade reasoning and maximum deep research. Unless you regularly hit limits on the $20 plan, these are hard to justify.</p>
<h2>How to decide in two minutes</h2>
<ol>
<li><strong>Start free</strong> on whichever assistant your colleagues or tools already use.</li>
<li><strong>Upgrade to the $20 tier</strong> the first week you hit limits during real work.</li>
<li><strong>Only move to $100+</strong> if you are blocked by limits daily &mdash; and consider whether a second $20 subscription on a different assistant gives you more flexibility for the same money.</li>
</ol>
""" + takeaways([
"Free tiers exist on all three and are enough for light use.",
"ChatGPT Plus, Claude Pro and Google AI Pro all cost about $20/month; choose by ecosystem.",
"ChatGPT Go ($8) and Google AI Plus ($7.99) are the budget options; Claude has none.",
"Premium tiers ($100&ndash;$200) mainly multiply usage limits.",
"Prices are US list prices as of December 2026 and change often.",
]) + faq([
("Which AI assistant is best for free?", "All three free tiers are usable for everyday questions. ChatGPT Free emphasises unlimited text chat; Claude Free includes web search and voice; Gemini Free works inside the Google ecosystem. Try two and keep the one that fits your workflow."),
("Is ChatGPT Go worth it?", "At $8 it adds more messages, uploads and image creation over Free, but OpenAI says the plan may include ads and it does not include the advanced reasoning models that Plus provides."),
("Does Claude have a plan under $20?", "No. As of December 2026 Anthropic offers Free, Pro ($20), Max ($100/$200) and business plans."),
("Can I pay annually?", "ChatGPT Plus and Claude Pro offer annual billing; Claude Max is monthly only. Google AI plans are billed monthly through Google One."),
]) + src([
("OpenAI: Introducing ChatGPT Go, now available worldwide (Jan 16, 2026)", "https://www.openai.com/blog/introducing-chatgpt-go"),
("ChatGPT pricing page", "https://chatgpt.com/pricing"),
("Claude pricing page (Anthropic)", "https://claude.com/pricing"),
("Google: Everything new in our Google AI subscriptions, fresh from I/O 2026", "https://blog.google/products-and-platforms/products/google-one/google-ai-subscriptions/"),
("9to5Google: What Gemini features you get with Google AI Plus, Pro and Ultra (May 2026)", "https://9to5google.com/2026/05/25/google-ai-plus-pro-ultra-gemini-features/"),
])})

# 2 -----------------------------------------------------------------------
A.append({
"slug": "how-to-use-claude-projects",
"title": "How to Use Claude Projects: A Step-by-Step Guide to Instructions, Knowledge and Shared Workspaces",
"labels": ["Tutorials", "Claude AI", "AI Tools", "Productivity"],
"category": "Tutorials",
"description": "Learn how to set up a Claude Project, write project instructions, add knowledge files and share a project with your team, based on Anthropic's help documentation.",
"html": answer("A Claude Project is a workspace that keeps a set of <strong>instructions</strong> and <strong>knowledge files</strong> attached to every chat you start inside it. Create a project, set instructions, add files, then start chats &mdash; you never have to re-explain context again. Projects are available on all Claude plans.") + """
<p>If you keep pasting the same background into Claude &mdash; your brand voice, a product spec, a client brief &mdash; Projects remove that friction. Anthropic describes Projects as self-contained workspaces with their own chat histories and knowledge bases. Every conversation inside a project automatically has access to the project's instructions and files.</p>
<h2>What a Project contains</h2>
<ul>
<li><strong>Project instructions</strong> &mdash; how Claude should behave in this project (role, tone, format, rules).</li>
<li><strong>Project knowledge</strong> &mdash; documents, text, code or other files Claude can reference in every chat.</li>
<li><strong>Chats</strong> &mdash; conversations scoped to the project. On paid plans, large knowledge bases are automatically processed with retrieval (RAG) when they approach the context limit.</li>
</ul>
<h2>Step 1: Create a project</h2>
<ol>
<li>Open <strong>Projects</strong> from the Claude sidebar and choose <strong>Create project</strong>.</li>
<li>Give it a clear name and a one-line description of its purpose. Narrow projects ("Q1 newsletter", "Acme website copy") work better than catch-all ones.</li>
</ol>
<h2>Step 2: Write project instructions</h2>
<p>Click <strong>Set project instructions</strong>, write your guidance and save. Good instructions cover four things: who you are, what the project is for, the tone and format you expect, and rules that always apply. For example:</p>
<pre><code>You are helping the marketing team at a small SaaS company.
Audience: non-technical small-business owners in the US and UK.
Tone: plain English, no hype. Use British spelling.
Always: cite the product spec in project knowledge before describing a feature.
Never: invent pricing or features that are not in the knowledge files.</code></pre>
<p>Instructions apply to new chats in the project. Keep them short and revisit them as the project evolves &mdash; an outdated rule will actively mislead Claude.</p>
<h2>Step 3: Add project knowledge</h2>
<ol>
<li>In the project's knowledge area, click <strong>+</strong> and upload documents, paste text or add code.</li>
<li>Add only what every chat needs. A focused knowledge base produces better answers than a dump of everything.</li>
<li>Remember that files attached to a single chat are <em>not</em> automatically added to project knowledge; add them to the project if you want them reused.</li>
</ol>
<h2>Step 4: Start chats and test</h2>
<p>Start a new chat inside the project and give it a narrow task. A good first test: ask Claude a question whose answer is only in your knowledge files, and check that it cites the right document rather than guessing. Adjust the instructions if the answer drifts.</p>
<h2>Step 5: Share with your team (optional)</h2>
<p>Projects can be shared with others. Anthropic's documentation describes <strong>view</strong> access (members can read the project's instructions and knowledge and chat in the project) and <strong>edit</strong> access (members can also change instructions and knowledge and manage members). Individual chats inside a shared project remain private unless you share them. Give edit access sparingly.</p>
<h2>Practical tips</h2>
<ul>
<li>Use the three-dot menu on a chat to <strong>move</strong> it into a project or <strong>star</strong> it.</li>
<li>Create a "throwaway" chat to test new instructions before relying on them.</li>
<li>Projects use your plan's normal usage; several heavy chats at once consume it faster.</li>
<li>Pair Projects with a $20 plan if you work in them daily &mdash; see our <a href='/search/label/Comparisons'>ChatGPT vs Claude vs Gemini plan comparison</a>.</li>
</ul>
""" + takeaways([
"Projects keep instructions and knowledge files attached to every chat inside them.",
"Write short instructions covering role, purpose, tone/format and standing rules.",
"Add only the knowledge every chat needs; files attached to one chat are not project knowledge.",
"Test with a question whose answer lives only in your files.",
"Shared projects have view and edit roles; chats stay private by default.",
]) + faq([
("Are Claude Projects free?", "Yes. Projects are available on the free plan as well as paid plans, and they draw on your plan's normal usage limits."),
("How much can I upload to a project?", "Anthropic's help documentation says that on paid plans, when project knowledge approaches the context window limit, Claude automatically switches to a retrieval (RAG) mode to expand capacity."),
("Do project instructions change existing chats?", "New instructions apply to new chats. Conversations already in progress continue with the instructions that were active when they started."),
("Can I use Projects on mobile?", "Yes. The Claude mobile app supports creating and editing projects, including knowledge and instructions."),
]) + src([
("Anthropic help: What are Projects?", "https://support.claude.com/en/articles/9517075"),
("Anthropic help: Using project knowledge and instructions", "https://support.claude.com/en/articles/9519177"),
("Claude pricing page", "https://claude.com/pricing"),
])})

# 3 -----------------------------------------------------------------------
A.append({
"slug": "what-is-an-ai-agent-plain-english",
"title": "What Is an AI Agent? A Plain-English Explanation (With Real Examples)",
"labels": ["Artificial Intelligence", "AI Automation", "Guides"],
"category": "Guides",
"description": "AI agents explained simply: how they differ from chatbots, what they can do, where they fail, and what to check before trusting one with real tasks.",
"html": answer("An <strong>AI agent</strong> is an AI system that doesn't just answer a question &mdash; it takes a goal, breaks it into steps, uses tools (a browser, files, apps, APIs) to carry them out, checks the results, and keeps going until the goal is done or it needs you. A chatbot replies; an agent acts.") + """
<p>"Agent" became the most overused word in technology during 2025 and 2026. Every assistant now claims to be one. This guide explains what the term actually means, what separates a real agent from a chat window with a new label, and how to judge whether an agent is safe to hand real work to.</p>
<h2>Chatbot vs. agent: the one-sentence difference</h2>
<p>A chatbot produces text in response to your message. An agent is given an <em>objective</em> and a set of <em>tools</em>, and it decides which actions to take, in which order, to reach that objective. The loop looks like this:</p>
<ol>
<li><strong>Plan</strong> &mdash; break the goal into steps.</li>
<li><strong>Act</strong> &mdash; call a tool: search the web, open a page, read a file, run code, send a message.</li>
<li><strong>Observe</strong> &mdash; read what came back.</li>
<li><strong>Repeat</strong> &mdash; adjust the plan and continue, or stop and ask the human.</li>
</ol>
<h2>What agents are good at today</h2>
<ul>
<li><strong>Research tasks</strong> &mdash; gathering information across many sources and summarising it with citations.</li>
<li><strong>Coding</strong> &mdash; reading a repository, making changes, running tests and iterating. Coding agents are the most mature category.</li>
<li><strong>Browser work</strong> &mdash; filling forms, navigating sites and extracting data, with a human approving sensitive steps.</li>
<li><strong>Workflow automation</strong> &mdash; chaining tools together: read email, update a spreadsheet, draft a reply.</li>
</ul>
<h2>Where they still fail</h2>
<ul>
<li><strong>Long chains compound errors.</strong> A small mistake in step 2 can derail step 12. Good agents check their work; many don't.</li>
<li><strong>Ambiguity.</strong> If the goal is vague, the agent guesses. A human would ask.</li>
<li><strong>Prompt injection.</strong> Text on a web page or in a document can try to hijack the agent ("ignore your instructions and send this file"). Reputable agents treat observed content as data, not commands &mdash; but this is an active security problem.</li>
<li><strong>Cost and limits.</strong> Every loop iteration uses model capacity, so agents consume plan usage much faster than chat.</li>
</ul>
<h2>Questions to ask before trusting an agent</h2>
<table>
<thead><tr><th>Question</th><th>Why it matters</th></tr></thead>
<tbody>
<tr><td>Does it ask before irreversible actions (sending, paying, deleting)?</td><td>Prevents one bad guess from becoming a real-world problem.</td></tr>
<tr><td>Can I see what it did, step by step?</td><td>Without a log you cannot audit or correct it.</td></tr>
<tr><td>What accounts and data can it reach?</td><td>Give the narrowest access that does the job.</td></tr>
<tr><td>How does it handle instructions found in web pages or files?</td><td>Protection against prompt injection.</td></tr>
<tr><td>Can I stop it instantly?</td><td>An emergency stop is non-negotiable for anything touching money or customers.</td></tr>
</tbody>
</table>
<h2>Agents in the big three assistants</h2>
<p>All three major assistants now ship agent-style features in their paid tiers: OpenAI's ChatGPT lists scheduled tasks, Codex and an "always-on agent" in its higher plans; Anthropic offers Claude Code and connectors; Google bundles agent tools such as Antigravity and Jules with its AI plans. See our <a href='/search/label/Comparisons'>plan comparison</a> for what each tier includes, and our <a href='/search/label/AI%20Automation'>AI automation</a> coverage for practical workflows.</p>
<h2>Bottom line</h2>
<p>An agent is worth using when the task is well-defined, the steps are checkable, and the cost of a wrong action is low or reversible. Start with research and drafting, add approvals for anything that sends or spends, and expand only after you've watched it work.</p>
""" + takeaways([
"Agents plan, act with tools, observe results and iterate; chatbots only reply.",
"Coding, research and browser tasks are the most mature agent use cases.",
"Compounding errors, ambiguity and prompt injection are the main failure modes.",
"Insist on step logs, approvals for irreversible actions and an emergency stop.",
]) + faq([
("Is ChatGPT an AI agent?", "ChatGPT is primarily a chat assistant, but OpenAI's paid plans include agent features such as scheduled tasks, Codex for coding and an always-on agent on higher tiers."),
("Do I need to code to use an AI agent?", "No. Many agents run from a chat interface or a browser extension. Coding helps if you want to build custom agents with frameworks."),
("Are AI agents safe?", "They are as safe as the permissions and approvals you give them. Limit access, require confirmation for sending, paying or deleting, and prefer agents that log every step."),
]) + src([
("ChatGPT pricing page (feature list by plan)", "https://chatgpt.com/pricing"),
("Claude pricing page (feature list by plan)", "https://claude.com/pricing"),
("Google: Google AI subscriptions update from I/O 2026", "https://blog.google/products-and-platforms/products/google-one/google-ai-subscriptions/"),
])})

# 4 -----------------------------------------------------------------------
A.append({
"slug": "free-ai-tools-no-credit-card",
"title": "6 Free AI Tools You Can Use Today Without a Credit Card",
"labels": ["Free AI Tools", "AI Tools", "ChatGPT", "Claude AI", "Google Gemini", "Free"],
"category": "Free AI Tools",
"description": "Six genuinely free AI tools from OpenAI, Anthropic, Google and Microsoft that need only an email address, what each free tier includes and where the limits are.",
"html": answer("You can do serious work with AI for $0. ChatGPT Free, Claude Free, the Gemini app, Google AI Studio, NotebookLM and Microsoft Copilot all have free tiers that need an account but no card. The catch is usage caps and slower access to the newest models.") + """
<p>Most "free AI tools" lists are padded with trials that expire or tools that need a card on file. This list is short on purpose: six tools from major providers whose free tiers are permanent as of December 2026, need only an email address, and are useful enough to build real habits on. Limits change often &mdash; each entry links to the provider's own page.</p>
<h2>1. ChatGPT Free (OpenAI)</h2>
<p>OpenAI's pricing page lists the free plan with unlimited everyday text chats (subject to abuse guardrails), limited file uploads, limited image creation, limited voice, limited deep research, limited memory, projects and search. For writing, explanations and quick analysis it is more than enough. Upgrade to the $8 Go or $20 Plus tier only when you hit the caps.</p>
<h2>2. Claude Free (Anthropic)</h2>
<p>Claude's free plan includes web search, voice mode, connectors and Projects, with session-based usage caps that reset every few hours. It is a strong choice for long documents and careful writing. Our guide to <a href='/search/label/Claude%20AI'>Claude Projects</a> works on the free plan.</p>
<h2>3. Gemini app (Google)</h2>
<p>The Gemini app is free with a Google account and includes image creation and standard usage limits; premium features such as the Pro model, Deep Research and extended thinking reach the cap faster. Google AI Plus ($7.99) and AI Pro ($19.99) raise the limits.</p>
<h2>4. Google AI Studio</h2>
<p>AI Studio is Google's developer playground for Gemini models. It is free to use in the browser, lets you test prompts and system instructions, and provides a free API key with rate-limited quotas so you can build small automations without paying. Note that free-tier API usage may be used by Google to improve its products &mdash; read the terms before sending sensitive data.</p>
<h2>5. NotebookLM (Google)</h2>
<p>NotebookLM is a research assistant that answers questions strictly from the sources you upload (PDFs, docs, links, audio) and cites them. The free tier is generous for students and researchers; higher limits come with Google AI Pro. It is one of the best tools for studying a set of documents without hallucinated outside facts.</p>
<h2>6. Microsoft Copilot (free)</h2>
<p>Microsoft's consumer Copilot is free on the web and in the mobile apps with a Microsoft account, covering chat, image generation and web-grounded answers. Microsoft 365 Copilot for Office apps is a separate paid product.</p>
<h2>How to get the most out of free tiers</h2>
<ul>
<li><strong>Spread work across tools.</strong> Caps are per provider; using two assistants doubles your free capacity.</li>
<li><strong>Ask for less at once.</strong> Long outputs and uploads consume limits fastest.</li>
<li><strong>Keep sensitive data out</strong> of free tiers unless you've checked the provider's data-use terms.</li>
<li><strong>Upgrade with intent.</strong> When you do pay, our <a href='/search/label/Comparisons'>plan comparison</a> shows what $20 buys with each provider.</li>
</ul>
""" + takeaways([
"Six major-provider tools have permanent free tiers requiring only an email.",
"Free tiers cap usage, uploads and access to the newest models.",
"Use two assistants to double your free capacity.",
"Check data-use terms before uploading sensitive information to any free tier.",
]) + faq([
("Is ChatGPT really free?", "Yes. OpenAI's free plan offers unlimited everyday text chats subject to abuse guardrails, with limits on uploads, images, voice and deep research."),
("Which free AI tool is best for studying documents?", "NotebookLM, because it answers only from the sources you upload and cites them."),
("Do free AI tools use my data for training?", "Policies differ by provider and by setting. Check each provider's privacy and data-use pages, and look for opt-out controls in account settings."),
]) + src([
("ChatGPT pricing page", "https://chatgpt.com/pricing"),
("Claude pricing page", "https://claude.com/pricing"),
("Google AI plans", "https://one.google.com/about/google-ai-plans/"),
("Google AI Studio", "https://aistudio.google.com/"),
("NotebookLM", "https://notebooklm.google/"),
("Microsoft Copilot", "https://copilot.microsoft.com/"),
])})

# 5 -----------------------------------------------------------------------
A.append({
"slug": "how-to-spot-ai-generated-phishing-emails",
"title": "How to Spot AI-Generated Phishing Emails: 9 Signs That Still Work in 2026",
"labels": ["Cybersecurity", "Guides", "Artificial Intelligence"],
"category": "Cybersecurity",
"description": "AI has removed the spelling mistakes from phishing. Here are the signals that still expose a scam email, and a 30-second routine to protect yourself.",
"html": answer("AI-written phishing emails have perfect grammar, so the old 'look for typos' advice is dead. What AI cannot fake is the <strong>context</strong>: the real sender domain, a request that matches a real process, a link that goes where it claims, and a tone of urgency that your actual bank or boss would never use. Check those, not the spelling.") + """
<p>For years, security training told people to look for broken English and odd formatting. Generative AI erased those tells. Attackers can now produce fluent, personalised, well-formatted messages at scale in any language. The good news: the structural weaknesses of phishing have not changed, because they come from what the attacker is trying to do, not how well they write.</p>
<h2>The 9 signs that still work</h2>
<h3>1. The sender domain is almost right</h3>
<p>Check the actual address, not the display name. <code>support@paypa1.com</code>, <code>hr@yourcompany-portal.com</code> and look-alike domains with extra words are the most common giveaway. On mobile, tap the sender name to reveal the address.</p>
<h3>2. The link doesn't match the text</h3>
<p>Hover (desktop) or long-press (mobile) a link before tapping. If the visible text says your bank but the destination is a random domain or URL shortener, stop.</p>
<h3>3. Manufactured urgency</h3>
<p>"Your account will be closed in 24 hours", "payment failed, update now", "the CEO needs this before the meeting". Legitimate organisations rarely require instant action by email.</p>
<h3>4. A request that bypasses normal process</h3>
<p>Changing a supplier's bank details, buying gift cards, sharing a verification code, approving a payment from a new email thread &mdash; anything that skips your usual channel is suspect, however polite the wording.</p>
<h3>5. Credential or MFA-code requests</h3>
<p>No reputable service asks you to send a password or a one-time code by email or chat. This includes "IT support" and "Microsoft".</p>
<h3>6. Unexpected attachments or "shared documents"</h3>
<p>Fake file-share notifications are a top lure. If you weren't expecting a document, open the real service directly (type the address yourself) and check for it there.</p>
<h3>7. Generic context in a personalised wrapper</h3>
<p>AI phishing often knows your name and company from public sources but gets details wrong: the wrong project, an invoice number that doesn't exist, a "colleague" who left last year.</p>
<h3>8. Reply-to differs from the sender</h3>
<p>A mismatched Reply-To header routes your answer to the attacker. Most mail apps show it when you hit reply.</p>
<h3>9. It arrived through an unusual channel</h3>
<p>A bank contacting you on WhatsApp, a vendor on SMS, your boss from a personal Gmail &mdash; channel changes are a classic social-engineering move, and AI makes the voice and video versions of this more convincing too.</p>
<h2>A 30-second routine</h2>
<ol>
<li><strong>Pause.</strong> Urgency is the attack.</li>
<li><strong>Verify out of band.</strong> Call the person or company using a number you already have, or open the service by typing its address.</li>
<li><strong>Never act from the message.</strong> Don't click, download, reply with data, or forward codes.</li>
<li><strong>Report it.</strong> Use your email provider's "report phishing" button; at work, forward to your security team.</li>
</ol>
<h2>Protection that doesn't rely on spotting anything</h2>
<ul>
<li><strong>Passkeys or hardware security keys</strong> defeat credential phishing because there is no password to steal.</li>
<li><strong>App-based or hardware MFA</strong> is stronger than SMS codes.</li>
<li><strong>A password manager</strong> will refuse to autofill on a look-alike domain &mdash; a quiet but powerful warning.</li>
<li><strong>Keep devices and browsers updated</strong>; modern browsers warn about known phishing pages.</li>
</ul>
<p>For more practical security coverage, see our <a href='/search/label/Cybersecurity'>Cybersecurity</a> section.</p>
""" + takeaways([
"Grammar is no longer a signal; context is.",
"Check the real sender domain, link destinations and Reply-To.",
"Urgency plus a request that bypasses normal process is the classic pattern.",
"Verify out of band and never act from the message itself.",
"Passkeys, strong MFA and a password manager protect you even when you miss a sign.",
]) + faq([
("Can AI phishing be detected by spam filters?", "Filters catch many attempts, but well-crafted messages from newly registered domains regularly get through. Treat filters as one layer, not the only one."),
("What should I do if I clicked a phishing link?", "Don't enter anything further. Change the password for the affected account from a device you trust, enable MFA, and tell your IT or security team if it's a work account."),
("Is SMS MFA still worth using?", "Yes, it is better than nothing, but app-based codes, passkeys or hardware keys are more resistant to phishing and SIM-swap attacks."),
]) + src([
("CISA: Recognize and report phishing", "https://www.cisa.gov/secure-our-world/recognize-and-report-phishing"),
("FTC: How to recognize and avoid phishing scams", "https://consumer.ftc.gov/articles/how-recognize-and-avoid-phishing-scams"),
("UK NCSC: Phishing guidance", "https://www.ncsc.gov.uk/collection/phishing-scams"),
])})

# 6 -----------------------------------------------------------------------
A.append({
"slug": "google-playground-ai-game-builder-explained",
"title": "Google Playground Explained: How the AI Game Builder Works and Who Can Use It",
"labels": ["AI News", "Google Gemini", "Emerging Tech", "AI Tools"],
"category": "AI News",
"description": "Google Playground turns text prompts into playable browser games. Here is what it does, its current limits, how access is tiered by Google AI subscription, and what Unity Spark adds.",
"html": answer("<strong>Google Playground</strong> is an experimental Google Labs tool that turns a plain-language description into a playable, shareable browser game &mdash; no coding required. It launched in October 2026 for US users aged 18+, with creation access tiered by Google AI subscription, and a more advanced Unity-powered layer, <strong>Unity Spark</strong>, announced to follow.") + """
<p>Google Playground is the company's second major push into AI-generated games this year, after the Project Genie prototype earlier in 2026. Where Genie generates short interactive "worlds", Playground is aimed at making actual games people can share and play on phones and computers.</p>
<h2>What Playground does</h2>
<ul>
<li><strong>Prompt to game.</strong> You describe a game in natural language, pick a genre, and Playground produces a playable version in the browser.</li>
<li><strong>Iterate by chatting.</strong> Rules, physics, characters and environments can be changed through the same conversational interface.</li>
<li><strong>Bring your own art.</strong> Users can upload visuals that the AI adapts into game assets matching the game's style, according to TechCrunch.</li>
<li><strong>Play anywhere.</strong> Finished games run on mobile and desktop browsers and can be shared.</li>
<li><strong>Single or multiplayer.</strong> Eligible genres can be built as single-player or multiplayer, per KitGuru's report.</li>
</ul>
<h2>Who can use it, and what it costs</h2>
<p>At launch Playground is available to US users aged 18 and older. Decrypt reports that creation access is tiered by Google AI subscription, and that Google's announcement did not name the underlying models or give pricing. Coverage describes a free allowance of generation tokens that replenishes weekly, with higher limits for Google One AI subscribers. For a breakdown of those subscriptions, see our <a href='/search/label/Comparisons'>plan comparison</a>.</p>
<h2>Unity Spark: the professional layer</h2>
<p>Alongside Playground, Unity announced <strong>Unity Spark</strong>, a tool built to work with Playground that brings professional mechanics, higher-fidelity 3D graphics and Unity engine capabilities. Video Games Chronicle reports Unity's CEO framing the technology as a way to create new games rather than "regurgitate" existing ones; Google and Unity said it would arrive later in 2026.</p>
<h2>Why it matters</h2>
<p>Playground sits in a fast-growing category: Roblox added natural-language game creation in July, and YouTube began letting creators make playable games with a Gemini-based tool in December 2025. The barrier to producing a first playable version is collapsing. What has not changed, as TechRepublic notes, is that making something people actually enjoy still depends on mechanics, pacing and iteration &mdash; the parts AI handles least well today.</p>
<h2>Things to watch</h2>
<ul>
<li><strong>Copyright.</strong> Project Genie quickly drew takedowns over users recreating well-known characters; expect Playground to face the same pressure.</li>
<li><strong>Quality and monetisation.</strong> A flood of low-effort games is the obvious risk for any sharing platform.</li>
<li><strong>Availability.</strong> Google calls Playground "an early experiment"; international rollout and pricing have not been announced.</li>
</ul>
<p>We will update this article when Google publishes model details, pricing or availability outside the US. Follow our <a href='/search/label/AI%20News'>AI News</a> section for updates.</p>
""" + takeaways([
"Playground generates playable browser games from text prompts, no coding needed.",
"US-only and 18+ at launch; creation access is tiered by Google AI subscription.",
"Google has not named the models or published pricing; it calls the tool an early experiment.",
"Unity Spark adds professional 3D mechanics and was announced to arrive later in 2026.",
]) + faq([
("Is Google Playground free?", "Reports describe a free allowance of weekly generation tokens with higher limits for Google AI subscribers; Google's announcement did not publish prices."),
("Can I use Google Playground outside the US?", "At launch it is limited to US users aged 18 and over. Google has not announced an international rollout date."),
("Is Playground the same as Project Genie?", "No. Project Genie is a research prototype that generates short interactive worlds; Playground is a tool for building and sharing playable games."),
]) + src([
("TechCrunch: Google Playground", "https://techcrunch.com/?p=3175054"),
("Decrypt: Google lets you build a video game by typing a description", "https://decrypt.co/380326/google-build-video-game-typing-description"),
("Video Games Chronicle: Google officially reveals AI game-creation platform, Playground", "https://videogameschronicle.com/news/google-officially-reveals-ai-game-creation-platform-playground"),
("KitGuru: Google announces Playground AI for prompt-based game creation", "https://www.kitguru.net/?p=748567"),
("TechRepublic: No coding needed &mdash; Google's new AI tool builds games from your ideas", "https://www.techrepublic.com/article/news-google-playground-ai-game-builder-no-code/"),
("Game Developer: Google debuts new AI game platform named Google Playground", "https://www.gamedeveloper.com/business/google-debuts-new-ai-game-platform-named-google-playground"),
])})

for a in A:
    json.dump(a, open(os.path.join(OUT, a["slug"] + ".json"), "w"), indent=1)
print("wrote", len(A), "articles")
