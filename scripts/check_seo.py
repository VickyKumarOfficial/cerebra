"""Check the built site or a deployed origin using only the Python standard library."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.request import urlopen
import json
import sys
import xml.etree.ElementTree as ET

ORIGIN = "https://www.cerebralabs.dev"
TARGET = sys.argv[1].rstrip("/") if len(sys.argv) > 1 else None


def read(path):
    if TARGET:
        with urlopen(TARGET + path, timeout=20) as response:
            assert response.status == 200, path
            return response.read()
    file = Path("dist") / path.lstrip("/")
    if path.endswith("/"):
        file /= "index.html"
    return file.read_bytes()


class Page(HTMLParser):
    def __init__(self, data):
        super().__init__()
        self.links = []
        self.ids = set()
        self.h1s = 0
        self.canonicals = []
        self.meta = {}
        self.title = ""
        self.ld = ""
        self.capture = None
        self.feed(data.decode("utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        if "id" in attributes:
            self.ids.add(attributes["id"])
        if tag == "a":
            self.links.append(attributes["href"])
        if tag == "h1":
            self.h1s += 1
        if tag == "title":
            self.capture = "title"
        if tag == "script" and attributes.get("type") == "application/ld+json":
            self.capture = "script"
        if tag == "link" and attributes.get("rel") == "canonical":
            self.canonicals.append(attributes["href"])
        if tag == "meta":
            self.meta[attributes.get("name") or attributes.get("property")] = attributes.get("content")

    def handle_endtag(self, tag):
        if self.capture == tag:
            self.capture = None

    def handle_data(self, text):
        if self.capture == "title":
            self.title += text
        if self.capture == "script":
            self.ld += text


assert ("Sitemap: " + ORIGIN + "/sitemap.xml") in read("/robots.txt").decode()
locations = ET.fromstring(read("/sitemap.xml")).findall("{*}url/{*}loc")
urls = [element.text for element in locations]
assert len(urls) == len(set(urls)) and all(url.startswith(ORIGIN + "/") for url in urls)
pages = {url: Page(read(urlsplit(url).path)) for url in urls}
assert len({page.title for page in pages.values()}) == len(pages)
assert len({page.meta["description"] for page in pages.values()}) == len(pages)
items = ET.fromstring(read("/feed.xml")).findall("channel/item")
feed = {item.findtext("link") for item in items}
assert len(feed) == len(items) and feed == {u for u in urls if "/blog/" in u and not u.endswith("/blog/")}
edges = {url: set() for url in urls}
for url, page in pages.items():
    assert page.h1s == 1 and page.title and page.meta["description"], url
    assert page.canonicals == [url] and page.meta["og:url"] == url, url
    assert page.meta["og:image"].startswith(ORIGIN + "/art/"), url
    graph = json.loads(page.ld)["@graph"]
    if url in feed:
        article = next(entity for entity in graph if entity["@type"] == "BlogPosting")
        assert article["url"] == url and article["headline"] and article["datePublished"], url
    for link in page.links:
        target = urlsplit(urljoin(url, link))
        if target.netloc != urlsplit(ORIGIN).netloc:
            continue
        if not target.path.endswith("/"):
            assert target.path in ["/pick-trial-log.csv", "/feed.xml"], link
            continue
        entry = ORIGIN + target.path
        assert entry in pages, (url, link)
        assert not target.fragment or target.fragment in pages[entry].ids, (url, link)
        edges[url].add(entry)

reachable = {ORIGIN + "/"}
while True:
    found = set().union(*(edges[url] for url in reachable)) - reachable
    if not found:
        break
    reachable.update(found)
assert reachable == set(pages), set(pages) - reachable
assert read("/pick-trial-log.csv").startswith(b"job_id,attempt_number")
print(f"{TARGET or 'dist'}: {len(urls)} linked pages, {len(feed)} feed items, all SEO checks passed")
