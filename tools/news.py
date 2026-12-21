#!/usr/bin/env python3
"""Builds news.json from the official Monsters & Memories sites.
Patch notes: account.monstersandmemories.com/community/patch_notes (full notes, they are the developers' public changelog).
Developer updates: monstersandmemories.com/updates (title, date and a short excerpt only, with a link to the original).
Run by .github/workflows/news.yml every few hours. Standard library only."""
import json, re, sys, os, urllib.request, html
from html.parser import HTMLParser
from datetime import datetime, timezone

ACC = "https://account.monstersandmemories.com"
SITE = "https://monstersandmemories.com"
UA = {"User-Agent": "CampTools-news/1.0 (unofficial fan tool; reads public patch notes)"}
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "news.json")
KEEP_PATCHES, KEEP_POSTS = 30, 12

def get(url, tries=3):
    last = None
    for _ in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
                return r.read().decode("utf-8", "replace")
        except Exception as e:
            last = e
    raise last

def iso(s):
    s = re.sub(r"\s+", " ", s).strip()
    for f in ("%B %d, %Y", "%b %d, %Y"):
        try:
            return datetime.strptime(s, f).strftime("%Y-%m-%d")
        except ValueError:
            pass
    return ""

def clean(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s))).strip()

def patch_index(h):
    out = []
    for m in re.finditer(r'<a href="/community/patch_notes/(\d+)"[^>]*>(.*?)</a>', h, re.S):
        body = m.group(2)
        t = re.search(r"<h2[^>]*>(.*?)</h2>", body, re.S)
        p = re.search(r"<p[^>]*>(.*?)</p>", body, re.S)
        if t:
            out.append({"id": int(m.group(1)), "title": clean(t.group(1)), "date": iso(clean(p.group(1))) if p else ""})
    seen, res = set(), []
    for x in out:
        if x["id"] not in seen:
            seen.add(x["id"]); res.append(x)
    return sorted(res, key=lambda x: -x["id"])

class Patch(HTMLParser):
    def __init__(s):
        super().__init__(); s.on = False; s.div = 0; s.sections = []; s.cur = None
        s.depth = 0; s.li = None; s.h2 = None; s.p = None; s.h1 = False; s.skipdate = True
    def sec(s, h=""):
        s.cur = {"h": h, "items": []}; s.sections.append(s.cur)
    def handle_starttag(s, tag, a):
        a = dict(a)
        if a.get("id") == "patch-note-content":
            s.on = True; s.div = 1; return
        if not s.on: return
        if tag == "div": s.div += 1
        if tag == "h1": s.h1 = True
        elif tag == "h2": s.h2 = ""
        elif tag == "ul": s.depth = int(a.get("data-depth", "0") or 0)
        elif tag == "li": s.li = ""
        elif tag == "p": s.p = ""
        elif tag == "button": pass
    def handle_endtag(s, tag):
        if not s.on: return
        if tag == "div":
            s.div -= 1
            if s.div <= 0: s.on = False
        elif tag == "h1": s.h1 = False
        elif tag == "h2" and s.h2 is not None:
            s.sec(re.sub(r"\s+", " ", s.h2).strip()); s.h2 = None
        elif tag == "li" and s.li is not None:
            t = re.sub(r"\s+", " ", s.li).strip()
            if t:
                if s.cur is None: s.sec("")
                s.cur["items"].append([s.depth, t])
            s.li = None
        elif tag == "p" and s.p is not None:
            t = re.sub(r"\s+", " ", s.p).strip(); s.p = None
            if t and s.skipdate and iso(t): s.skipdate = False; return
            if t:
                if s.cur is None: s.sec("")
                s.cur["items"].append([-1, t])
    def handle_data(s, d):
        if not s.on: return
        if s.h2 is not None: s.h2 += d
        elif s.li is not None: s.li += d
        elif s.p is not None: s.p += d

def patch_detail(pid):
    h = get(f"{ACC}/community/patch_notes/{pid}")
    p = Patch(); p.feed(h)
    return [x for x in p.sections if x["items"] or x["h"]]

class Txt(HTMLParser):
    def __init__(s):
        super().__init__(); s.t = []; s.skip = 0
    def handle_starttag(s, tag, a):
        if tag in ("script", "style"): s.skip += 1
    def handle_endtag(s, tag):
        if tag in ("script", "style"): s.skip -= 1
        if tag in ("p", "li", "h1", "h2", "h3", "div", "br"): s.t.append("\n")
    def handle_data(s, d):
        if not s.skip: s.t.append(d)

def excerpt(body, n=320):
    p = Txt(); p.feed(body or "")
    parts = [re.sub(r"\s+", " ", x).strip() for x in "".join(p.t).split("\n")]
    parts = [x for x in parts if len(x) > 25]
    s = " ".join(parts)
    if len(s) > n:
        s = s[:n].rsplit(" ", 1)[0] + "..."
    return s

def posts():
    j = json.loads(get(SITE + "/updates?format=json"))
    res = []
    for it in (j.get("items") or [])[:KEEP_POSTS]:
        ms = it.get("publishOn") or it.get("addedOn") or 0
        res.append({"title": clean(it.get("title", "")), "date": datetime.fromtimestamp(ms / 1000, timezone.utc).strftime("%Y-%m-%d") if ms else "",
                    "url": SITE + (it.get("fullUrl") or ""), "ex": excerpt(it.get("body", "") or it.get("excerpt", ""))})
    return res

def main():
    old = {}
    try:
        o = json.load(open(OUT, encoding="utf-8"))
        old = {p["id"]: p for p in o.get("patches", [])}
    except Exception:
        o = {}
    res = {"updated": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "patches": [], "posts": o.get("posts", [])}
    try:
        idx = patch_index(get(ACC + "/community/patch_notes"))[:KEEP_PATCHES]
        if not idx: raise RuntimeError("patch index empty")
        for k, x in enumerate(idx):
            prev = old.get(x["id"])
            if prev and prev.get("sections") and k >= 3:
                x["sections"] = prev["sections"]
            else:
                x["sections"] = patch_detail(x["id"])
            x["url"] = f"{ACC}/community/patch_notes/{x['id']}"
            res["patches"].append(x)
    except Exception as e:
        print("patch notes failed:", e, file=sys.stderr); res["patches"] = o.get("patches", [])
    try:
        res["posts"] = posts()
    except Exception as e:
        print("posts failed:", e, file=sys.stderr)
    if not res["patches"] and not res["posts"]:
        sys.exit("nothing fetched; keeping the old file")
    new = json.dumps(res, ensure_ascii=False, separators=(",", ":"))
    try:
        if json.dumps({k: v for k, v in json.load(open(OUT, encoding="utf-8")).items() if k != "updated"}, ensure_ascii=False, separators=(",", ":")) == json.dumps({k: v for k, v in res.items() if k != "updated"}, ensure_ascii=False, separators=(",", ":")):
            print("no change"); return
    except Exception:
        pass
    open(OUT, "w", encoding="utf-8").write(new)
    print("wrote", len(new), "bytes;", len(res["patches"]), "patches,", len(res["posts"]), "posts")

if __name__ == "__main__":
    main()
