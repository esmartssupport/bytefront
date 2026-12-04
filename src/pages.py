"""ByteFront static pages. Publisher details are real (owner account); nothing is invented.
Edit PUBLISHER values if Hina supplies different contact details."""

PUBLISHER = {
    "site": "ByteFront",
    "url": "https://bytefront.blogspot.com",
    "publisher": "eSmarts Solution",
    "email": "esmarts.support@gmail.com",
    "effective": "December 4, 2026",
}

P = PUBLISHER

PAGES = {}

PAGES["About"] = f"""
<p><strong>ByteFront</strong> is an independent, international digital magazine about artificial intelligence, software and practical technology. We write for people who use these tools every day &mdash; professionals, students, freelancers, founders and curious readers &mdash; in the United States, United Kingdom, Canada, Australia, Europe, the Middle East, Singapore and beyond.</p>
<h2>What we publish</h2>
<ul>
<li><strong>AI news</strong> &mdash; verified announcements from AI labs, platforms and major technology companies, with context on what they mean in practice.</li>
<li><strong>AI tools</strong> &mdash; hands-on explanations of ChatGPT, Claude, Gemini, Copilot and the wider tool ecosystem, including free options.</li>
<li><strong>Tutorials and how-to guides</strong> &mdash; step-by-step instructions that are tested against official documentation before publication.</li>
<li><strong>Comparisons and reviews</strong> &mdash; feature, pricing and use-case comparisons built from primary sources.</li>
<li><strong>Productivity, automation and emerging technology</strong> &mdash; practical ways to work faster and understand what is coming next.</li>
</ul>
<h2>How ByteFront is produced</h2>
<p>ByteFront is published by <strong>{P['publisher']}</strong> and operated by a small editorial team supported by AI-assisted research and drafting tools. Every article is reviewed against primary sources before it is published, and we are transparent about how AI is used in our workflow. Read our <a href="/p/editorial-policy.html">Editorial Policy</a>, <a href="/p/fact-checking-policy.html">Fact-Checking Policy</a> and <a href="/p/ai-content-transparency.html">AI Content Transparency</a> statement for details.</p>
<h2>Our principles</h2>
<ul>
<li><strong>Accuracy over speed.</strong> We would rather publish later than publish something unverified.</li>
<li><strong>No invented experience.</strong> We never claim hands-on testing, personal anecdotes, statistics or quotes that did not happen.</li>
<li><strong>Clear corrections.</strong> When we get something wrong, we fix it and say so. See our <a href="/p/corrections-policy.html">Corrections Policy</a>.</li>
<li><strong>Reader-first monetization.</strong> Advertising and any future affiliate links never influence editorial judgement. See our <a href="/p/affiliate-disclosure.html">Affiliate Disclosure</a>.</li>
</ul>
<h2>Contact</h2>
<p>Questions, corrections, tips or partnership enquiries: <a href="mailto:{P['email']}">{P['email']}</a> or use our <a href="/p/contact.html">contact page</a>.</p>
"""

PAGES["Authors"] = f"""
<p>ByteFront is written and edited by the <strong>ByteFront Editorial</strong> team, published by {P['publisher']}. We do not use fictional bylines or invented credentials. Articles are attributed to the editorial team rather than to individual pseudonymous writers.</p>
<h2>ByteFront Editorial</h2>
<p>The editorial team is responsible for topic selection, research, drafting, fact-checking and publication. Our workflow combines human editorial oversight with AI-assisted research and drafting tools; every published article passes a verification step against primary sources (official documentation, company announcements, product pages and reputable technology publications) before it goes live. Details are in our <a href="/p/editorial-policy.html">Editorial Policy</a> and <a href="/p/ai-content-transparency.html">AI Content Transparency</a> statement.</p>
<h2>Areas of coverage</h2>
<ul>
<li>Artificial intelligence and large language models (ChatGPT, Claude, Gemini, Copilot and open models)</li>
<li>AI tools and software for work, study and creativity</li>
<li>Practical tutorials, automation and digital productivity</li>
<li>Technology news, apps, cybersecurity awareness and emerging technology</li>
</ul>
<h2>Contributors</h2>
<p>If named contributors join ByteFront in the future, they will be listed here with accurate, verifiable information. We do not publish guest posts that have not been through our editorial review.</p>
<h2>Contact the editors</h2>
<p><a href="mailto:{P['email']}">{P['email']}</a></p>
"""

PAGES["Contact"] = f"""
<p>We read every message. For corrections, please include the article URL and the specific claim you believe is wrong &mdash; corrections are prioritised.</p>
<h2>Email</h2>
<p><a href="mailto:{P['email']}">{P['email']}</a></p>
<h2>What to contact us about</h2>
<ul>
<li><strong>Corrections and feedback</strong> on published articles</li>
<li><strong>News tips</strong> and product announcements (please link to primary sources)</li>
<li><strong>Partnerships and advertising</strong> enquiries</li>
<li><strong>Privacy requests</strong> under our <a href="/p/privacy-policy.html">Privacy Policy</a></li>
</ul>
<h2>Contact form</h2>
<div class="contact-form-widget" id="bf-contact">
<form name="contact-form">
<p><label for="ContactForm1_contact-form-name">Name</label><br><input class="contact-form-name" id="ContactForm1_contact-form-name" name="name" size="30" type="text" value=""></p>
<p><label for="ContactForm1_contact-form-email">Email <span style="color:#e11d48">*</span></label><br><input class="contact-form-email" id="ContactForm1_contact-form-email" name="email" size="30" type="text" value=""></p>
<p><label for="ContactForm1_contact-form-email-message">Message <span style="color:#e11d48">*</span></label><br><textarea class="contact-form-email-message" cols="25" id="ContactForm1_contact-form-email-message" name="email-message" rows="6"></textarea></p>
<p><input class="contact-form-button contact-form-button-submit" id="ContactForm1_contact-form-submit" type="button" value="Send message"></p>
<p style="max-width:222px;text-align:center;width:100%"><span class="contact-form-error-message" id="ContactForm1_contact-form-error-message"></span><span class="contact-form-success-message" id="ContactForm1_contact-form-success-message"></span></p>
</form>
</div>
<style>#bf-contact input[type=text],#bf-contact textarea{{width:100%;max-width:520px;padding:10px 12px;border:1px solid var(--line,#E2E8F0);border-radius:8px;background:var(--surface,#fff);color:inherit;font:inherit}} #bf-contact .contact-form-button{{background:var(--front,#2F5BFF);color:#fff;border:0;border-radius:8px;padding:10px 18px;font-weight:700;cursor:pointer}}</style>
<p><small>Messages sent through this form are delivered to the publisher's email address via Blogger's contact-form service. We typically reply within a few business days.</small></p>
"""

PAGES["Privacy Policy"] = f"""
<p><em>Effective date: {P['effective']}</em></p>
<p>This Privacy Policy explains how {P['site']} ("we", "us"), published by {P['publisher']} at {P['url']}, collects, uses and protects information when you visit this website. The site is hosted on Google's Blogger platform.</p>
<h2>1. Information collected automatically</h2>
<p>Like most websites, ByteFront and its hosting platform may automatically collect technical information such as your IP address, browser type, device type, operating system, referring pages, pages viewed and the dates and times of visits. This information is collected through server logs, Blogger's built-in statistics and analytics services described below.</p>
<h2>2. Cookies and similar technologies</h2>
<p>We and third-party services use cookies and similar technologies. These are used to remember preferences (for example, your light/dark mode choice is stored in your browser's local storage), measure traffic, and &mdash; where advertising is displayed &mdash; to serve and measure ads. See our <a href="/p/cookie-policy.html">Cookie Policy</a> for details and for how to control cookies.</p>
<h2>3. Google services</h2>
<ul>
<li><strong>Blogger</strong> hosts this website. Google's handling of data on Blogger is governed by the <a href="https://policies.google.com/privacy" rel="noopener" target="_blank">Google Privacy Policy</a>.</li>
<li><strong>Google Analytics</strong> may be used to understand how visitors use the site. Google Analytics uses cookies to collect information in an aggregated form. You can opt out using the <a href="https://tools.google.com/dlpage/gaoptout" rel="noopener" target="_blank">Google Analytics opt-out browser add-on</a>.</li>
<li><strong>Google AdSense</strong> may display advertisements. Google and its partners use cookies (including the DoubleClick cookie) to serve ads based on your prior visits to this and other websites. You can opt out of personalised advertising at <a href="https://www.google.com/settings/ads" rel="noopener" target="_blank">Google Ads Settings</a> and <a href="https://www.aboutads.info/choices/" rel="noopener" target="_blank">www.aboutads.info</a>. Google's use of advertising cookies is described in <a href="https://policies.google.com/technologies/ads" rel="noopener" target="_blank">How Google uses information from sites or apps that use our services</a>.</li>
</ul>
<h2>4. Information you provide</h2>
<p>If you contact us by email or through the contact form, or subscribe to a newsletter, we receive the information you submit (such as your name, email address and message). We use it only to respond to you or deliver the newsletter you requested. You can unsubscribe from any newsletter at any time using the link in each email.</p>
<h2>5. Comments</h2>
<p>Comments on ByteFront are handled by Blogger and may require a Google account. Information you post in comments is public. Comments are moderated under our <a href="/p/terms.html">Terms</a>.</p>
<h2>6. How we use information</h2>
<p>We use information to operate and improve the website, understand which content is useful, respond to enquiries, display advertising, and comply with legal obligations. We do not sell personal information.</p>
<h2>7. Legal bases (EEA/UK visitors)</h2>
<p>Where the GDPR or UK GDPR applies, we process information on the basis of your consent (for non-essential cookies and newsletters), our legitimate interests in operating and securing the website, and compliance with legal obligations. You have the right to access, correct, delete or restrict processing of your personal data, to object to processing, to data portability, and to lodge a complaint with a supervisory authority. To exercise these rights, email <a href="mailto:{P['email']}">{P['email']}</a>.</p>
<h2>8. California and other US state privacy rights</h2>
<p>If you are a resident of California or another US state with a consumer privacy law, you may have the right to know what personal information is collected, to request deletion, and to opt out of the sale or sharing of personal information. We do not sell personal information. To submit a request, email <a href="mailto:{P['email']}">{P['email']}</a>.</p>
<h2>9. Data retention and security</h2>
<p>We retain correspondence only as long as needed to handle your request. Technical data is retained according to the policies of Google (Blogger, Analytics, AdSense). We take reasonable measures to protect information, but no online transmission is completely secure.</p>
<h2>10. Children</h2>
<p>ByteFront is not directed to children under 16, and we do not knowingly collect personal information from children. If you believe a child has provided us with personal information, contact us and we will delete it.</p>
<h2>11. Third-party links</h2>
<p>Articles link to external websites. We are not responsible for their content or privacy practices.</p>
<h2>12. Changes</h2>
<p>We may update this policy. The effective date at the top will change when we do. Continued use of the site after changes means you accept the updated policy.</p>
<h2>13. Contact</h2>
<p>{P['publisher']} &mdash; <a href="mailto:{P['email']}">{P['email']}</a></p>
"""

PAGES["Terms"] = f"""
<p><em>Effective date: {P['effective']}</em></p>
<p>These Terms and Conditions ("Terms") govern your use of {P['site']} ({P['url']}), published by {P['publisher']}. By using the website you agree to these Terms. If you do not agree, please do not use the site.</p>
<h2>1. Use of content</h2>
<p>All original articles, graphics, logos and other content on ByteFront are owned by {P['publisher']} or used under licence, and are protected by copyright and other intellectual-property laws. You may read, share links to, and quote brief excerpts from our content with attribution and a link to the original article. You may not republish, scrape, redistribute or create derivative works from substantial portions of our content without written permission.</p>
<h2>2. Trademarks</h2>
<p>Product names, company names and logos mentioned on ByteFront (for example ChatGPT, Claude, Gemini, Microsoft, Google, Apple) are trademarks of their respective owners. Their use is for identification and commentary only and does not imply endorsement or affiliation.</p>
<h2>3. Informational purposes</h2>
<p>Content is provided for general information and education. It is not professional, legal, financial, medical or security advice. Software features, pricing and availability change frequently; verify details with the official provider before making decisions. See our <a href="/p/disclaimer.html">Disclaimer</a>.</p>
<h2>4. Comments and submissions</h2>
<p>You are responsible for anything you post in comments. Do not post content that is unlawful, defamatory, infringing, hateful, spam or off-topic. We may remove comments and block users at our discretion. By submitting a comment or tip you grant us a non-exclusive licence to display it.</p>
<h2>5. Advertising and affiliate links</h2>
<p>ByteFront may display advertising (including Google AdSense) and may in future include affiliate links. Advertisers and affiliate programs do not influence our editorial content. See our <a href="/p/affiliate-disclosure.html">Affiliate Disclosure</a>.</p>
<h2>6. Third-party websites</h2>
<p>Links to external websites are provided for convenience. We do not control and are not responsible for third-party content, products or services.</p>
<h2>7. Disclaimer of warranties and limitation of liability</h2>
<p>The website is provided "as is" without warranties of any kind. To the fullest extent permitted by law, {P['publisher']} will not be liable for any indirect, incidental or consequential damages arising from your use of, or inability to use, the website or its content.</p>
<h2>8. Changes and termination</h2>
<p>We may change these Terms or discontinue any part of the website at any time. Changes are effective when posted.</p>
<h2>9. Governing law</h2>
<p>These Terms are governed by the laws applicable to the publisher's place of business, without regard to conflict-of-law principles, and any dispute will be resolved in the competent courts of that jurisdiction unless mandatory consumer law in your country provides otherwise.</p>
<h2>10. Contact</h2>
<p><a href="mailto:{P['email']}">{P['email']}</a></p>
"""

PAGES["Disclaimer"] = f"""
<p><em>Last updated: {P['effective']}</em></p>
<p>The information published on {P['site']} is provided in good faith for general informational and educational purposes only.</p>
<h2>No professional advice</h2>
<p>Nothing on this website constitutes professional, legal, financial, investment, medical or cybersecurity advice. Always consult a qualified professional before acting on information that may affect your business, finances, health or security.</p>
<h2>Accuracy and currency</h2>
<p>We work hard to verify facts against primary sources before publication (see our <a href="/p/fact-checking-policy.html">Fact-Checking Policy</a>). However, the technology industry changes quickly: features, pricing, availability, plans and policies described in an article may change after it is published. Check the official provider for the latest details. We make no warranty regarding the completeness, reliability or accuracy of the information.</p>
<h2>Software and tutorials</h2>
<p>Tutorials are provided as general guidance. Following any instructions is at your own risk. Back up your data before making changes to software, accounts or devices. We are not responsible for any loss or damage resulting from the use of information on this site.</p>
<h2>External links</h2>
<p>ByteFront links to external websites that are not owned or controlled by us. We do not guarantee the accuracy, relevance or availability of external content.</p>
<h2>Opinions</h2>
<p>Where articles express an assessment (for example in reviews or comparisons), it reflects the editorial team's analysis of publicly available information at the time of writing and is not a guarantee of performance or suitability.</p>
<h2>Advertising</h2>
<p>Advertisements displayed on this website are served by third parties. The appearance of an advertisement does not constitute an endorsement by ByteFront.</p>
<p>Questions about this disclaimer: <a href="mailto:{P['email']}">{P['email']}</a></p>
"""

PAGES["Editorial Policy"] = f"""
<p>This policy describes how ByteFront decides what to publish and the standards every article must meet.</p>
<h2>Our mission</h2>
<p>To help an international audience understand and use artificial intelligence and technology through accurate news, practical tutorials, honest comparisons and clear explanations.</p>
<h2>Editorial independence</h2>
<p>Editorial decisions are made by the ByteFront Editorial team and are never influenced by advertisers, affiliate partners or the companies we cover. We do not accept payment for coverage. Sponsored content, if ever published, will be clearly labelled.</p>
<h2>Sourcing standards</h2>
<ul>
<li>We prioritise <strong>primary sources</strong>: official documentation, company blogs and announcements, product pages, release notes, regulatory filings and peer-reviewed research.</li>
<li>Reputable technology publications are used for context and are cited where relied upon.</li>
<li>We do not publish rumours as fact. Unconfirmed reports are labelled as such and attributed to their source.</li>
<li>Every article includes a sources section listing the references used.</li>
</ul>
<h2>Originality</h2>
<p>ByteFront does not scrape, spin or rewrite other publications' articles. Our writing is original. Quotations are brief, clearly marked and attributed.</p>
<h2>What we never do</h2>
<ul>
<li>Invent first-hand testing, personal experience, expert opinions, statistics or quotations.</li>
<li>Use misleading headlines or clickbait that the article does not support.</li>
<li>Publish content on sensitive or controversial topics without human editorial approval.</li>
</ul>
<h2>Reviews and comparisons</h2>
<p>Our reviews and comparisons are built from documented features, published pricing and publicly available information. Where we have not personally tested a product, we say so and do not imply otherwise.</p>
<h2>Updates</h2>
<p>Articles are reviewed periodically and updated when products, pricing or instructions change. Updated articles show a "last updated" date. We do not alter publication dates to make unchanged articles appear new.</p>
<h2>Use of AI</h2>
<p>AI tools assist our research, drafting and editing. Human editorial review and source verification are required before anything is published. See our <a href="/p/ai-content-transparency.html">AI Content Transparency</a> statement.</p>
<h2>Feedback</h2>
<p>Readers can challenge any claim by emailing <a href="mailto:{P['email']}">{P['email']}</a>. See our <a href="/p/corrections-policy.html">Corrections Policy</a>.</p>
"""

PAGES["Fact-Checking Policy"] = f"""
<p>Accuracy is the foundation of ByteFront. This policy explains how claims are verified before publication.</p>
<h2>What we verify</h2>
<p>Before an article is published, the following are checked against primary sources:</p>
<ul>
<li>Names of companies, products, people and features</li>
<li>Dates, version numbers and release status</li>
<li>Pricing, plans and regional availability</li>
<li>Statistics and figures, including their original source and date</li>
<li>Technical instructions, which are checked against official documentation</li>
<li>Quotations, which must be traceable to a published source</li>
</ul>
<h2>Source hierarchy</h2>
<ol>
<li>Official documentation, announcements and product pages from the company concerned</li>
<li>Regulatory filings, standards bodies and peer-reviewed research</li>
<li>Established technology publications with their own editorial standards</li>
<li>Other sources, used only for context and clearly attributed</li>
</ol>
<p>Anonymous social-media posts, forums and unverified screenshots are not treated as evidence of fact.</p>
<h2>Process</h2>
<p>Each draft is reviewed by a verification step that is separate from the writing step. Claims that cannot be verified are removed or rewritten with clear attribution ("according to...", "reported by..."). Articles that fail verification are not published.</p>
<h2>Labelling uncertainty</h2>
<p>When information is preliminary, in beta, region-limited or reported but not confirmed, we say so in the text.</p>
<h2>After publication</h2>
<p>Because technology changes quickly, published articles are periodically re-checked. Material changes are corrected and dated. See our <a href="/p/corrections-policy.html">Corrections Policy</a>.</p>
<h2>Report an error</h2>
<p>Email <a href="mailto:{P['email']}">{P['email']}</a> with the article URL and the claim in question.</p>
"""

PAGES["Corrections Policy"] = f"""
<p>We correct errors promptly and transparently.</p>
<h2>Types of corrections</h2>
<ul>
<li><strong>Factual corrections</strong> &mdash; an error of fact (name, date, figure, feature, price) is fixed in the article and a correction note is added at the end stating what was changed and when.</li>
<li><strong>Updates</strong> &mdash; when information changes after publication (for example a price increase or a feature rollout), the article is updated and the "last updated" date is changed. Significant updates are noted in the text.</li>
<li><strong>Clarifications</strong> &mdash; where wording was accurate but unclear or incomplete, we revise it and may add a note.</li>
<li><strong>Minor edits</strong> &mdash; typos and formatting fixes that do not change meaning are made without a note.</li>
</ul>
<h2>How to request a correction</h2>
<p>Email <a href="mailto:{P['email']}">{P['email']}</a> with the article URL, the claim you believe is incorrect and, if possible, a source. We aim to review correction requests within a few business days and to fix confirmed errors as soon as they are verified.</p>
<h2>Removal requests</h2>
<p>We generally do not remove accurate published articles. We will consider removal or amendment where content is inaccurate, infringes rights, or raises a legitimate privacy or safety concern.</p>
<h2>Record of corrections</h2>
<p>Correction notes remain on the corrected article so readers can see what changed.</p>
"""

PAGES["AI Content Transparency"] = f"""
<p>ByteFront is a publication about artificial intelligence, and we use AI tools in our own workflow. This statement explains exactly how.</p>
<h2>How AI is used at ByteFront</h2>
<ul>
<li><strong>Research assistance</strong> &mdash; AI tools help monitor announcements, summarise documentation and identify topics readers are searching for.</li>
<li><strong>Drafting and editing</strong> &mdash; AI tools may produce first drafts, suggest structure, and improve clarity and grammar.</li>
<li><strong>Illustration</strong> &mdash; featured images are original graphics produced with our own design templates and, where stated, AI image tools. We never present generated images as real photographs of real events.</li>
<li><strong>Operations</strong> &mdash; automation handles scheduling, formatting and publishing of approved content.</li>
</ul>
<h2>What AI does not do</h2>
<ul>
<li>AI does not decide what is true. Every factual claim is verified against primary sources before publication, as described in our <a href="/p/fact-checking-policy.html">Fact-Checking Policy</a>.</li>
<li>AI does not publish without review. Content on sensitive, controversial or unverifiable topics requires human approval.</li>
<li>AI is never used to fabricate testing, quotes, statistics, experiences or expert opinions.</li>
</ul>
<h2>Why we disclose this</h2>
<p>We believe readers deserve to know how content is made. Our goal is that the method is honest and the result is useful, accurate and original &mdash; regardless of which tools helped produce it.</p>
<h2>Questions</h2>
<p><a href="mailto:{P['email']}">{P['email']}</a></p>
"""

PAGES["Affiliate Disclosure"] = f"""
<p><em>Last updated: {P['effective']}</em></p>
<p>ByteFront is funded by advertising and may in future participate in affiliate programs. This page explains what that means for you.</p>
<h2>Advertising</h2>
<p>We display advertisements served by third-party networks, including Google AdSense. Advertisers do not see or influence our articles before publication, and the presence of an ad is not an endorsement.</p>
<h2>Affiliate links</h2>
<p>Some links on ByteFront may be affiliate links. If you click an affiliate link and make a purchase or sign up, we may earn a commission at no additional cost to you. Affiliate relationships never affect which products we cover or what we say about them. Where an article contains affiliate links, it carries a short disclosure near the top.</p>
<h2>Current programs</h2>
<p>As of the date above, ByteFront has no active affiliate partnerships. This page will be updated when that changes.</p>
<h2>Sponsored content</h2>
<p>We do not currently publish sponsored content. If we ever do, it will be clearly labelled "Sponsored" and kept separate from editorial coverage.</p>
<p>Questions: <a href="mailto:{P['email']}">{P['email']}</a></p>
"""

PAGES["Cookie Policy"] = f"""
<p><em>Last updated: {P['effective']}</em></p>
<p>This Cookie Policy explains how {P['site']} uses cookies and similar technologies. It should be read together with our <a href="/p/privacy-policy.html">Privacy Policy</a>.</p>
<h2>What are cookies?</h2>
<p>Cookies are small text files placed on your device by websites you visit. They are widely used to make websites work, remember preferences and provide usage information to site owners. Similar technologies include local storage and pixels.</p>
<h2>Cookies used on this site</h2>
<table>
<thead><tr><th>Category</th><th>Purpose</th><th>Set by</th></tr></thead>
<tbody>
<tr><td>Strictly necessary</td><td>Platform operation, security and, where applicable, the Blogger cookie-consent notice.</td><td>Google (Blogger)</td></tr>
<tr><td>Preferences</td><td>Remembers your light/dark theme choice (stored in browser local storage, not sent to a server).</td><td>ByteFront</td></tr>
<tr><td>Analytics</td><td>Aggregated statistics about how visitors use the site (pages viewed, time on site, approximate location).</td><td>Google Analytics, Blogger statistics</td></tr>
<tr><td>Advertising</td><td>Serving and measuring ads; where you have consented, personalising ads based on your interests.</td><td>Google AdSense and its partners</td></tr>
</tbody>
</table>
<h2>Consent</h2>
<p>Visitors in the European Economic Area, United Kingdom and other regions with consent requirements are shown a notice about cookies. Where advertising is displayed, consent for personalised advertising is managed through Google's consent tools in accordance with the IAB Transparency and Consent Framework.</p>
<h2>How to control cookies</h2>
<ul>
<li>Most browsers let you refuse or delete cookies in their settings. Blocking some cookies may affect site functionality.</li>
<li>Opt out of Google Analytics with the <a href="https://tools.google.com/dlpage/gaoptout" rel="noopener" target="_blank">opt-out browser add-on</a>.</li>
<li>Manage personalised advertising at <a href="https://www.google.com/settings/ads" rel="noopener" target="_blank">Google Ads Settings</a> or <a href="https://www.aboutads.info/choices/" rel="noopener" target="_blank">aboutads.info</a> (US) and <a href="https://www.youronlinechoices.eu/" rel="noopener" target="_blank">youronlinechoices.eu</a> (EU).</li>
</ul>
<h2>Changes</h2>
<p>We may update this policy as our use of cookies changes.</p>
<p>Questions: <a href="mailto:{P['email']}">{P['email']}</a></p>
"""

# Order matters only for readability in Blogger's page list
ORDER = ["About", "Authors", "Contact", "Editorial Policy", "Fact-Checking Policy", "Corrections Policy",
         "AI Content Transparency", "Privacy Policy", "Terms", "Disclaimer", "Affiliate Disclosure", "Cookie Policy"]
