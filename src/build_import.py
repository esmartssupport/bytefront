"""Build a Blogger-importable Atom file from pages.py and articles/*.json.
Usage: python3 build_import.py [--pages] [--posts] [--publish]  (default: both, posts as drafts)
"""
import json, glob, os, sys, html, datetime
from xml.sax.saxutils import escape
sys.path.insert(0, os.path.dirname(__file__))
from pages import PAGES, ORDER

args = sys.argv[1:]
do_pages = "--pages" in args or not any(a in args for a in ("--pages", "--posts"))
do_posts = "--posts" in args or not any(a in args for a in ("--pages", "--posts"))
publish = "--publish" in args

NOW = datetime.datetime.now(datetime.timezone.utc)
AUTHOR = "ByteFront Editorial"
BLOG_ID = "5060384989911128106"

def entry(kind, eid, title, body, labels=(), draft=False, published=None):
    published = published or NOW
    ts = published.strftime("%Y-%m-%dT%H:%M:%S.000Z")
    cats = "".join(f"<category scheme='http://www.blogger.com/atom/ns#' term='{escape(l, {chr(39): '&#39;'})}'/>" for l in labels)
    ctrl = "<app:control xmlns:app='http://purl.org/atom/app#'><app:draft>yes</app:draft></app:control>" if draft else ""
    return f"""<entry>
<id>tag:blogger.com,1999:blog-{BLOG_ID}.{kind}-{eid}</id>
<published>{ts}</published><updated>{ts}</updated>
<category scheme='http://schemas.google.com/g/2005#kind' term='http://schemas.google.com/blogger/2008/kind#{kind}'/>
{cats}
<title type='text'>{escape(title)}</title>
<content type='html'>{escape(body)}</content>
<author><name>{AUTHOR}</name></author>
{ctrl}
</entry>
"""

entries = []
base = 10**17
if do_pages:
    for i, t in enumerate(ORDER):
        entries.append(entry("page", base + i, t, PAGES[t].strip()))
if do_posts:
    files = sorted(glob.glob(os.path.join(os.path.dirname(__file__), "articles", "*.json")))
    for j, f in enumerate(files):
        a = json.load(open(f))
        pub = NOW - datetime.timedelta(minutes=len(files) - j)  # keep chronological order
        entries.append(entry("post", base + 1000 + j, a["title"], a["html"], a["labels"], draft=not publish, published=pub))

feed = f"""<?xml version='1.0' encoding='UTF-8'?>
<feed xmlns='http://www.w3.org/2005/Atom' xmlns:app='http://purl.org/atom/app#'>
<id>tag:blogger.com,1999:blog-{BLOG_ID}.archive</id>
<updated>{NOW.strftime('%Y-%m-%dT%H:%M:%S.000Z')}</updated>
<title type='text'>ByteFront</title>
<generator>ByteFront pipeline</generator>
{''.join(entries)}
</feed>
"""
out = os.path.join(os.path.dirname(__file__), "import.xml")
open(out, "w").write(feed)
import xml.dom.minidom; xml.dom.minidom.parseString(feed.encode())
print("wrote", out, len(entries), "entries", len(feed), "bytes")
