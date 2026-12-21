"""Check the published local directory after build, optionally against private agency captures."""
import argparse
import csv
import hashlib
import json
import re
import unicodedata
import xml.etree.ElementTree as ET
import zipfile
from collections import Counter, defaultdict
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qsl, urldefrag, urlsplit

ROOT = Path(__file__).resolve().parents[1]
TOPICS = {"business-license", "local-tax", "dba", "permit", "payroll", "property-tax",
          "utilities", "premises", "waste", "other"}
TODAY = datetime.now(timezone.utc).date()
STATE_FIPS = "-- AL AK -- AZ AR CA -- CO CT DE DC FL GA -- HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA -- RI SC SD TN TX UT VT VA -- WA WV WI WY".split()


def check(ok, message):
    if not ok:
        raise ValueError(message)


def clean(text):
    return " ".join(text.split())


def folded(text):
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub("[^a-z0-9]+", " ", text.lower()).strip()


def facts(text):
    return Counter(re.findall(r"\$?\d+(?:[.,]\d+)?|[a-z0-9_.%+-]+@[a-z0-9.-]+\.[a-z]+", text.lower()))


def fields(record, expected, label):
    check(record.keys() == set(expected.split()), f"{label} unexpected or missing fields")
    for key, value in record.items():
        if isinstance(value, str):
            check(value and clean(value) == value, f"{label} blank or malformed {key}")


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def principal_places(path, metros):
    """Read List 2 as published. The metro title names only a subset of its principal places."""
    with zipfile.ZipFile(path) as workbook:
        strings = ["".join(s.itertext()) for s in ET.fromstring(workbook.read("xl/sharedStrings.xml"))]
        sheet = ET.fromstring(workbook.read("xl/worksheets/sheet1.xml"))
    places = {}
    for row in list(sheet.find("{*}sheetData"))[3:]:
        values = [strings[int(c.findtext("{*}v"))] if c.get("t") == "s" else c.findtext("{*}v") for c in row]
        if values[0] in metros:
            cbsa, title, _, name, state, place = values
            check(metros[cbsa] == title, f"Conflicting Census references for {cbsa}")
            places[state + place] = (cbsa, name)
    return places


def check_source(source, label, evidence):
    fields(source, "url title retrievedAt sha256 quote", label)
    url, quote = source["url"], source["quote"]
    link = urlsplit(url)
    check(link.scheme == "https" and re.fullmatch(r"[\w.-]+\.[a-z]{2,}", link.netloc, re.I)
          and not re.search(r"\s|\\", url), f"{label} use a public HTTPS URL")
    check(not re.search(r"(^|[.-])(staging|preview|test|internal|localhost)([.-]|$)", link.netloc, re.I)
          and not any(k.lower() in {"token", "apikey", "sessionid", "auth", "password", "signature",
                                    "access_token", "secret", "x-amz-signature"} for k, _ in parse_qsl(link.query)),
          f"{label} private or temporary link")
    retrieved = datetime.fromisoformat(source["retrievedAt"])
    check(retrieved.utcoffset() is not None and 0 <= (TODAY - retrieved.astimezone(timezone.utc).date()).days <= 120,
          f"{label} stale or future citation")
    check(re.fullmatch("[0-9a-f]{64}", source["sha256"]), f"{label} invalid content digest")
    check(4 <= len(folded(quote).split()) and len(quote.split()) <= 25, f"{label} invalid excerpt length")
    if evidence is None:
        return
    key = hashlib.sha256(urldefrag(url).url.encode()).hexdigest()[:20]
    prefix = evidence / "snapshots" / key
    meta = json.loads(prefix.with_suffix(".json").read_text())
    check(meta["status"] == 200 and not meta.get("error") and meta["url"] == urldefrag(url).url
          and meta["checked"] == source["retrievedAt"], f"{label} source metadata mismatch")
    check(digest(prefix.with_suffix(".bin")) == source["sha256"] == meta["sha256"], f"{label} changed capture")
    body = folded(prefix.with_suffix(".txt").read_text())
    check(folded(quote) in body, f"{label} excerpt missing from captured text")
    return body.replace(" ", "")


class Directory(HTMLParser):
    """Read visible text and destinations from each disclosure, ignoring the client script."""

    def __init__(self, path):
        super().__init__()
        self.active = None
        self.rows = {}
        self.feed(path.read_text())

    def handle_starttag(self, tag, attrs):
        attr = dict(attrs)
        if tag == "details" and "data-state" in attr:
            key = attr["id"]
            check(key not in self.rows, f"Duplicate location #{key}")
            self.active = self.rows[key] = {"links": [], "text": [], "state": attr["data-state"]}
        if tag == "a" and self.active:
            self.active["links"].append(attr.get("href"))

    def handle_endtag(self, tag):
        if tag == "details":
            self.active = None

    def handle_data(self, data):
        if self.active:
            self.active["text"].append(data)


def check_pages(places, states, locale):
    prefix = "/es" if locale == "es" else ""
    root = ROOT / "dist" / prefix.lstrip("/")
    rows = Directory(root / "cities/index.html").rows
    links = defaultdict(set)
    for place in places:
        code, city = place["state"], place["city"]
        slug = folded(city.replace("'", "")).replace(" ", "-") + "-" + code.lower()
        row = rows.pop(slug, None)
        check(row and row["state"] == code, f"{locale} missing or misplaced #{slug}")
        text = clean("".join(row["text"]))
        check(f"{city}, {code}" in text, f"{locale} #{slug} city label")
        destinations = []
        for action in place["actions"]:
            for phrase in [*action[locale].values(), action["agency"], action["jurisdiction"]]:
                check(phrase in text, f"{locale} #{slug} missing {phrase[:65]}")
            for key in ("source", "support"):
                if key in action:
                    destinations.append(action[key]["url"])
        if code in states:
            destinations.append(f"{prefix}/states/{states[code]['slug']}/")
            links[code].add(f"{prefix}/cities/#{slug}")
        check(row["links"] == destinations, f"{locale} #{slug} wrong agency or state links")
    check(not rows, f"{locale} unexpected places {list(rows)}")
    for code, expected in links.items():
        html = (root / "states" / states[code]["slug"] / "index.html").read_text()
        found = set(re.findall(r'href="(/(?:es/)?cities/#[^"]+)"', html))
        check(found == expected, f"{locale} {code} incorrect state-to-local links")


def validate(evidence):
    registry = json.loads((ROOT / "data/local-closeout.json").read_text())
    states = json.loads((ROOT / "data/states/index.json").read_text())
    fields(registry, "schemaVersion metroSource metroSourceSha256 principalSource principalSourceSha256 places", "directory")
    check(registry["schemaVersion"] == 1, "Invalid directory version")
    for name in ["metroSource", "principalSource"]:
        check(registry[name].startswith("https://www2.census.gov/") and
              re.fullmatch("[0-9a-f]{64}", registry[name + "Sha256"]), f"Invalid {name}")
    if evidence:
        path = evidence / "census.csv"
        check(digest(path) == registry["metroSourceSha256"], "Census file changed")
        with path.open(encoding="latin-1") as source:
            metros = {r["CBSA"]: r["NAME"] for r in csv.DictReader(source)
                      if r["LSAD"] == "Metropolitan Statistical Area" and not r["MDIV"] and not r["STCOU"]}
        path = evidence / "principal.xlsx"
        check(digest(path) == registry["principalSourceSha256"], "Principal city file changed")
        principal = principal_places(path, metros)
    codes, locations, geoids, urls = {}, set(), set(), set()
    steps = 0
    for place in registry["places"]:
        fields(place, "cbsa metro geoid city state actions" + (" censusName" if "censusName" in place else ""), "location")
        cbsa, city, code = place["cbsa"], place["city"], place["state"]
        label = f"{city}, {code}"
        geoid = place["geoid"]
        name = place.get("censusName", city)
        check(re.fullmatch(r"\d{5}", cbsa) and codes.setdefault(cbsa, place["metro"]) == place["metro"], f"{label} metro")
        check(re.fullmatch(r"\d{7}", geoid) and geoid not in geoids and label not in locations, f"Duplicate or invalid {label}")
        region = place["metro"].rsplit(", ", 1)[1]
        check(city in name and code in region.split("-") and (code in states or code == "DC")
              and STATE_FIPS.index(code) == int(geoid[:2]), f"{label} geography")
        if evidence:
            check(metros.get(cbsa) == place["metro"] and principal.get(geoid) == (cbsa, name),
                  f"{label} does not match Census geography")
        geoids.add(geoid)
        locations.add(label)
        check(place["actions"], f"{label} missing local instructions")
        seen = set()
        for action in place["actions"]:
            steps += 1
            fields(action, "jurisdiction agency category en es source" + (" support" if "support" in action else ""), label)
            check(action["category"] in TOPICS, f"{label} unknown topic")
            for locale in ("en", "es"):
                fields(action[locale], "applies action", f"{label} {locale}")
            en, es = action["en"], action["es"]
            check(all(en[k] != es[k] for k in en), f"{label} missing translation")
            check(en["action"] not in seen, f"{label} repeated action")
            seen.add(en["action"])
            numbers = facts(en["applies"] + " " + en["action"])
            check(numbers == facts(es["applies"] + " " + es["action"]), f"{label} numbers or contacts differ")
            for key in ("source", "support"):
                if key not in action:
                    continue
                urls.add(action[key]["url"])
                body = check_source(action[key], f"{label} {key}", evidence)
                if body and key == "source":
                    for token in numbers:
                        check(folded(token).replace(" ", "") in body, f"{label} {token} absent from primary source")
    # Both published Census inputs are fixed releases. Losing a row in both
    # the data and the generated page would otherwise pass all link checks.
    check(len(geoids) == 717 and len(codes) == 387, "Expected 717 principal places in 387 metros")
    if evidence:
        check(geoids == set(principal) and codes == metros, "Incomplete Census coverage")
    for locale in ("en", "es"):
        check_pages(registry["places"], states, locale)
    print(f"{len(locations)} locations in {len(codes)} metros, {steps} bilingual steps, {len(urls)} distinct source URLs.")
    print("Both directories and state links verified.")
    if evidence:
        print(f"Rehashed Census and agency captures. Matched excerpts and {len(geoids)} of {len(principal)} principal places in {len(codes)} of {len(metros)} metros.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--evidence", type=Path, help="Private directory containing census.csv and snapshots/")
    validate(parser.parse_args().evidence)
