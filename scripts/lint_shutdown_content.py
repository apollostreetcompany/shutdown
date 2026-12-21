#!/usr/bin/env python3
"""Deploy A gates. Legacy research is audited. V2 and rendered safety checks always block."""
import argparse
import ast
import operator
from collections import Counter
from datetime import date, datetime, timezone
from functools import lru_cache
import hashlib
from html import unescape
from html.parser import HTMLParser
from itertools import combinations
import json
import math
import os
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import parse_qsl, urlsplit

ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)
DIST = Path("dist")
WAVE = Path("var/research/wave1")
TODAY = datetime.now(timezone.utc).date()
OFFERS = json.loads(Path("data/offers.json").read_text())
IDS = {"guide": "14A00jdmt51r6xFfh2co007", "bundle": "9B67sLdmtbpPg8fgl6co008", "agent": "9B6cN53LT1PfbRZc4Qco009"}
ERRORS = []
AUDIT = Counter()
BANNED = re.compile(r"\b(seamless|navigate the complexities|comprehensive solution|in today.s landscape|consult a qualified attorney before taking any step|sin fricciones|navegar por las complejidades|solución integral|en el panorama actual)\b", re.I)
HEDGE = re.compile(r"\b(may|might|possibly|perhaps|generally|typically|usually|podría|quizás|posiblemente|generalmente|normalmente)\b", re.I)
PRIVATE = re.compile(r"/Users[/]|(?:host|proj|thr)[_]|127[.]0[.]0[.]1:|sk[_]live|whsec[_]|gh[pousr]_|github[_]pat_|-----BEGIN [A-Z ]*PRIVATE KEY")
FORBIDDEN = re.compile(r"(^|/)(?:\.tastelab|\.mcp\.json|var|db|\.env(?:\..*)?|[^/]+\.sqlite)(?:/|$)|^data/research-runs/|^docs/(PRENTICE-TO-SHUTDOWN-SWARM-PLAN|FABLE-PLAN-REVIEW)\.md$")
NUMBER = re.compile(r"\d+(?:,\d{3})*(?:\.\d+)?")
CLAIM = re.compile(r"\$\s*[\d,.]+|§\s*[\d.-]+|\d+(?:[-–]\d+)?[- ](?:business |calendar )?(?:days?|months?|years?|hours?|días?|mes(?:es)?|años?|horas?)\b", re.I)
CLEARANCE = ("certificate_before_filing", "certificate_before_approval", "consent_with_filing", "agency_release_after_application")


def check(ok, gate, message):
    if not ok:
        ERRORS.append(f"SA-{gate:02} {message}")


def git(*args):
    return subprocess.check_output(["git", *args], text=True)


def public_diff():
    base = os.getenv("SA_BASE")
    if not base or not base.strip("0"):
        refs = git("for-each-ref", "--format=%(refname:short)").splitlines()
        target = "origin/main" if "origin/main" in refs else "main"
        base = git("merge-base", "HEAD", target).strip()
        if base == git("rev-parse", "HEAD").strip() and git("rev-list", "--count", "HEAD").strip() != "1":
            base = "HEAD^"
    # Compare the branch and current worktree, including staged files. Treat renames as additions.
    names = git("diff", "--no-renames", "--name-only", "--diff-filter=ACMT", "-z", base).split("\0")
    for name in filter(None, names):
        check(not FORBIDDEN.search(name), 13, "forbidden path " + name)
    file = "diff"
    for line in git("diff", "--no-renames", "-U0", base).splitlines():
        if line.startswith("+++ b/"):
            file = line[6:]
        elif line.startswith("+") and PRIVATE.search(line):
            check(False, 13, "private identifier in added line of " + file)


def numbers(value):
    return {float(n.replace(",", "")) for n in NUMBER.findall(str(value))}


def text_of(obj):
    if isinstance(obj, dict):
        return " ".join(text_of(x) for x in obj.values())
    if isinstance(obj, list):
        return " ".join(map(text_of, obj))
    return str(obj) if obj is not None else ""


def parity(value):
    return Counter(re.findall(r"https?://[^\s]+|\$\d+(?:,\d{3})*(?:\.\d+)?|[A-Z]{2,}[- ]\d+[\w/-]*|\d+", text_of(value)))


def language_pairs(row):
    es = row.get("es", {})
    pairs = [("llc", "llc"), ("corp", "corporation")]
    if row.get("schemaVersion") == 2:
        pairs += [("nonprofit", "nonprofit"), ("foreignEntity", "foreignEntity")]
    for key, entity in pairs:
        for field in ("steps", "notes"):
            yield key + "_" + field, row["entities"][entity].get(field), es.get(key + "_" + field)
        if row.get("schemaVersion") == 2:
            yield key + "_feeBasis", row["entities"][entity]["fee"]["basis"], es.get(key + "_feeBasis")
            yield key + "_fieldTraps", row["entities"][entity]["fieldTraps"], es.get(key + "_fieldTraps", [])
    yield "tax_notes", row["tax"].get("notes"), es.get("tax_notes")
    for key, value in row["requirements"].items():
        if isinstance(value, str):
            yield key, value, es.get(key)
    if row.get("schemaVersion") == 2:
        yield "standardProcessingDays", row["timeline"]["standardProcessingDays"], es.get("standardProcessingDays")
        for key in ("stateTraps", "taxAccounts", "expedite"):
            yield key, row[key], es.get(key)


@lru_cache(maxsize=16)
def pdf_text(body, layout):
    # Cache the exact verified bytes per extraction mode within this run.
    # Large statute books can take over 30 seconds on a busy machine.
    options = ["-layout"] if layout else []
    return subprocess.check_output(["pdftotext", *options, "-", "-"],
                                   input=body, timeout=120).decode("utf-8", "replace")


def verify_snapshot(source, raw, label):
    if Path(source["snapshot"]).name != source["snapshot"]:
        check(False, 13, label + " snapshot must be a basename")
        return
    check(re.fullmatch(r"[0-9a-f]{64}", source["sha256"]) and source["quote"].strip(), 15, label + " invalid public evidence")
    if args.public:
        return
    path = (raw / source["snapshot"]).resolve()
    check(path.parent == raw.resolve() and path.is_file(), 15, label + " missing or unsafe snapshot")
    if path.parent != raw.resolve() or not path.is_file():
        return
    body = path.read_bytes()
    if hashlib.sha256(body).hexdigest() != source["sha256"]:
        check(False, 15, label + " SHA-256 mismatch")
        return
    quote = source["quote"].strip()
    if body.startswith(b"%PDF-"):
        # Fee tables sometimes need layout preservation. Try the second mode
        # only if the excerpt is absent from ordinary text.
        found = any(quote in pdf_text(body, layout) for layout in (False, True))
    else:
        found = quote in body.decode("utf-8", "replace")
    check(quote and found, 15, label + " quote absent")


def valid_amount(amount):
    return amount is None or (type(amount) in (int, float) and math.isfinite(amount) and amount >= 0)


def derived_amount(item):
    """Only arithmetic on declared inputs. Packet formulas are never executable code."""
    derived = item["derived"]
    inputs = derived["inputs"]
    formula = derived["formula"]
    if not inputs or formula != item["formula"] or set(inputs) != set(item["inputs"]):
        raise ValueError("inconsistent derived inputs")
    ops = {ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul, ast.Div: operator.truediv}

    def calculate(node):
        if isinstance(node, ast.Name) and type(inputs[node.id]) in (int, float):
            return float(inputs[node.id])
        if isinstance(node, ast.Constant) and type(node.value) in (int, float):
            return float(node.value)
        if isinstance(node, ast.IfExp):
            test = node.test
            if isinstance(test, ast.Compare) and len(test.ops) == 1 and isinstance(test.ops[0], ast.Gt):
                return calculate(node.body if calculate(test.left) > calculate(test.comparators[0]) else node.orelse)
        if isinstance(node, ast.Call) and isinstance(node.func, ast.Name) and not node.keywords:
            if node.func.id == "ceil" and len(node.args) == 1:
                return math.ceil(calculate(node.args[0]))
            if node.func.id == "min" and len(node.args) == 2:
                return min(map(calculate, node.args))
        if isinstance(node, ast.BinOp) and type(node.op) in ops:
            return ops[type(node.op)](calculate(node.left), calculate(node.right))
        raise ValueError("unsupported expression in derived amount")
    result = calculate(ast.parse(formula, mode="eval").body)
    if not math.isfinite(result) or result != item["amount"]:
        raise ValueError("derived amount mismatch")
    return result


def verify_sources(row, wave):
    code = row["code"]
    hosts = row["officialHosts"]
    sources = {}
    dates = []
    urls = set()
    check(isinstance(hosts, list) and hosts, 10, code + " officialHosts")
    serialized = json.dumps(row, ensure_ascii=False)
    check(not PRIVATE.search(serialized) and not re.search(r'"/(?:home|private|tmp|var)/|"(?:rawPath|textPath|paidContent|kit|snapshotPath)"\s*:', serialized), 13, code + " private data")
    for path in (wave / "disputes.json", wave / code / "disputes.json"):
        if path.exists():
            check(json.loads(path.read_text()) in ([], {}), 15, code + " open disputes")
    check(not row.get("disputes"), 15, code + " open disputes")
    for source in row["sources"]:
        sid = source["id"]
        label = f"{code}/{sid}"
        check(sid and sid not in sources, 2, label + " duplicate or missing id")
        sources[sid] = source
        verify_snapshot(source, wave / code / "raw", label)
        url = urlsplit(source["url"])
        check(url.scheme == "https" and url.netloc in hosts and source.get("httpStatus") == 200, 10, label + " official HTTPS 200 required")
        urls.add(source["url"])
        check(source.get("agency") and source.get("title") and isinstance(source.get("coversFields"), list) and source["coversFields"], 2, label + " agency/title/coversFields required")
        when = datetime.fromisoformat(source["retrievedAt"].replace("Z", "+00:00"))
        check(when.tzinfo and when <= datetime.now(timezone.utc), 9, label + " timestamp")
        day = when.astimezone(timezone.utc).date()
        dates.append(day)
        check(0 <= (TODAY - day).days <= 120, 10, label + " stale or future source")
    check(bool(sources), 15, code + " no snapshots")
    if not sources:
        return sources, urls
    provenance = row.get("provenance", {})
    check(provenance.get("oldestFactDate") == min(dates).isoformat() and provenance.get("waveId") and provenance.get("verificationMethod") and provenance.get("lastVerified"), 9, code + " provenance")

    return sources, urls


def federal_checks(wave):
    record = json.loads(Path("data/federal-closeout.json").read_text())
    sources, urls = verify_sources(record, wave)
    check(record["code"] == "FEDERAL" and record["schemaVersion"] == 2 and
          record["officialHosts"] == ["www.irs.gov"], 10, "IRS identity")
    check(record["fee"]["amount"] is None, 2, "IRS fee needs explicit evidence before publication")
    form = record["form966"]
    check(form["deadlineDays"] == 30 and form["formUrl"] in urls and any(
        s["url"] == form["formUrl"] and "within 30 days" in s["quote"]
        for s in sources.values()), 2, "Form 966 deadline")
    for section in [form, *record["finalReturns"].values(), record["employerForms"],
                    record["contractorForms"], record["einLetter"]]:
        check(section["sourceIds"] and all(x in sources for x in section["sourceIds"]), 2, "IRS source IDs")
    for row in record["finalReturns"].values():
        check(any(row["form"] in sources[x]["quote"] for x in row["sourceIds"]), 2, "IRS return " + row["form"])
    check(record["einLetter"]["instructionsUrl"] in urls and record["einLetter"]["mailingAddress"] is None,
          2, "use current IRS letter instructions")


def validate_v2(row, wave):
    code = row["code"]
    check(row["filingChannel"] in ("online", "online_only", "upload_or_mail", "mail_only", "online_or_mail", "in_person", "mail_or_in_person"), 10, code + " filing channel")
    sources, urls = verify_sources(row, wave)
    if not sources:
        return

    def trace(obj, path="", inherited=(), computed=None):
        if isinstance(obj, dict):
            ids = [obj["sourceId"]] if "sourceId" in obj else obj.get("sourceIds", inherited)
            check(all(i in sources for i in ids), 2, f"{code} {path} unknown source")
            if "derived" in obj:
                computed = derived_amount(obj)
                check(inherited or ids, 2, code + " derived source IDs")
            for key, value in obj.items():
                if key not in ("id", "sourceId", "sourceIds", "derived", "sources", "provenance", "es", "guide", "federalCloseout"):
                    trace(value, (path + "." + key).strip("."), ids, computed)
        elif isinstance(obj, list):
            for i, value in enumerate(obj):
                trace(value, f"{path}.{i}", inherited, computed)
        else:
            field = path.split(".")[-1]
            values = numbers(obj) if field in ("amount", "fee", "expeditedFee") else numbers(" ".join(CLAIM.findall(str(obj))))
            if computed is not None and field in ("amount", "title", "description"):
                values.discard(computed)
            if not values:
                return
            matched = [s["quote"] for i, s in sources.items()
                       if (not inherited or i in inherited) and path in s.get("coversFields", [])]
            quote = unescape(" ".join(matched))
            supported = numbers(quote)
            if re.search(r"\b(?:no|not a|do not pay a) (?:filing )?fee\b|\b(?:free of charge|no charge)\b", quote, re.I):
                supported.add(0)
            check(matched and values <= supported, 2, f"{code} {path} untraced value")
    trace(row)
    check(all(k in row for k in ("agency", "agencyAbbr", "website", "onlinePortal", "address", "email", "phone"))
          and row.get("agency") and row.get("website") in urls, 10, code + " missing agency or website")
    check(all(k in row.get("tax", {}) for k in ("taxAgency", "taxAgencyUrl", "taxAgencyPhone", "notes", "clearanceRequired", "finalReturnRequired")), 10, code + " missing tax summary")
    check(all(k in row.get("requirements", {}) for k in ("publicationRequired", "publicationDetails", "employeeNotification",
          "creditorNotification", "registeredAgentNotes", "windingUpPeriod", "boardOrMemberApproval",
          "creditorNoticePeriod", "warnAct", "registeredAgentCutoff", "localPermitsAndDBA")), 10, code + " missing requirements")
    check(all(k in row.get("timeline", {}) for k in ("standardProcessingDays", "expeditedAvailable",
          "expeditedProcessingDays", "expeditedFee")), 10, code + " missing processing information")
    for kind in ("llc", "corporation", "nonprofit", "foreignEntity"):
        entity = row["entities"][kind]
        label = f"{code} {kind}"
        gate = entity["taxGate"]
        if gate["type"] is None:
            # Withhold a determination when the official instructions don't resolve it.
            # Require the uncertainty to reach both sets of filing instructions.
            prefix = "corp" if kind == "corporation" else kind
            check(isinstance(gate.get("unverifiedReason"), str) and gate["unverifiedReason"].strip()
                  and gate.get("agency") and gate["form"] is None and gate["typicalWait"] is None
                  and entity["notes"] and row["es"].get(prefix + "_notes")
                  and row["tax"]["notes"] and row["es"].get("tax_notes"), 10, label + " undocumented tax uncertainty")
        else:
            check(gate["type"] in (*CLEARANCE, "taxes_current_no_certificate", "none")
                  and all(k in gate for k in ("agency", "form", "typicalWait")), 10, label + " tax gate")
            if gate["type"] == "certificate_before_approval":
                check(gate["agency"] and gate["form"] and gate.get("formUrl") in urls,
                      10, label + " missing certificate issuer or request form")
        check("onlineFilingUrl" in entity and "notes" in entity and isinstance(entity.get("steps"), list)
              and isinstance(entity.get("sourceIds"), list), 10, label + " filing instructions")
        check(entity.get("formName") and "formNumber" in entity and entity.get("steps") and entity.get("sourceIds")
              and isinstance(entity.get("fieldTraps"), list) and isinstance(entity.get("onlineFiling"), bool), 10, label + " incomplete entity")
        for key in ("fee", "shortFormFee", "handlingFee"):
            if key in entity or key == "fee":
                fee = entity[key]
                check(valid_amount(fee["amount"]) and fee["basis"] and fee["sourceId"] in sources, 2, label + " fee")
        if entity["formUrl"] is None:
            check(entity.get("portalUrl") in urls and entity.get("portalInstruction") and any(
                s["url"] == entity["portalUrl"] and entity["portalInstruction"] in s["quote"]
                for s in sources.values()), 10, label + " portal instruction")
        else:
            check(entity["formUrl"] in urls, 10, label + " form URL not harvested")
        for link in (entity.get("shortFormUrl"), gate.get("formUrl")):
            if link:
                check(link in urls, 10, label + " alternate form URL not harvested")
        if entity.get("onlineFilingUrl"):
            check(entity["onlineFilingUrl"] in urls, 10, label + " online URL not harvested")
        if row["filingChannel"] == "online":
            check(entity["onlineFiling"] and entity["onlineFilingUrl"] in urls and row["onlinePortal"] in urls,
                  10, label + " missing verified online route")
    gate_types = (row["entities"][kind]["taxGate"]["type"] for kind in ("llc", "corporation"))
    gates = {None if key is None else key in CLEARANCE for key in gate_types}
    check(row["tax"]["clearanceRequired"] is (next(iter(gates)) if len(gates) == 1 else None),
          10, code + " summary must be null for different or unverified clearance rules")
    accounts = row["taxAccounts"] if isinstance(row.get("taxAccounts"), dict) else {}
    check(all(accounts.get(key) for key in ("incomeFranchise", "salesTax", "payrollWithholding", "unemploymentSUTA", "sourceIds")), 10, code + " incomplete tax accounts")
    for tier in row["expedite"]:
        check(tier["tier"] and tier["turnaround"] and valid_amount(tier["fee"]) and tier["sourceId"] in sources, 10, code + " expedite")
    for trap in row["stateTraps"]:
        if trap.get("derived"):
            sources_text = " ".join(sources[key]["quote"] for key in trap["sourceIds"])
            check(numbers(trap["formula"]) <= numbers(sources_text), 2, code + " untraced formula constants")
        check(trap["id"] and trap["title"] and trap["description"] and trap["sourceIds"] and valid_amount(trap["amount"])
              and "deadline" in trap and bool(trap["formula"]) == bool(trap["inputs"]), 2, code + " trap")
    check(row["stateTraps"] and row.get("requirements") and row.get("timeline", {}).get("standardProcessingDays"), 10, code + " incomplete facts")
    if not row.get("es"):
        check(False, 11, code + " missing Spanish facts")
        return
    for key, en, es in language_pairs(row):
        check((not en or es) and parity(en) == parity(es), 11, code + " translation " + key)
        if key.endswith(("_steps", "_fieldTraps")):
            check(isinstance(es, list) and len(es) == len(en) and all(isinstance(s, str) and s.strip() for s in es),
                  11, code + " missing translated steps " + key)


def prose_checks(text, label, strict):
    if BANNED.search(text):
        check(False, 8, label + " banned phrase")
    if len(HEDGE.findall(text)) * 1000 > 6 * len(text.split()):
        if strict:
            check(False, 8, label + " hedge density")
        else:
            AUDIT["SA-08 legacy hedge density"] += 1


def state_checks(rows, wave):
    shingles, tokens = {}, {}
    for code, row in rows.items():
        check(row.get("code") == code, 10, code + " identity")
        if row.get("schemaVersion", 1) == 1:
            check(not any(k in row for k in ("sources", "provenance", "stateTraps", "taxAccounts"))
                  and all(valid_amount(row["entities"][kind]["fee"]) for kind in ("llc", "corporation")),
                  10, code + " mixed or undeclared schema")
            AUDIT["SA-02/07/09/10/15 legacy unsourced"] += 1
            for key, en, es in language_pairs(row):
                if en and not es:
                    AUDIT["SA-11 untranslated legacy fields"] += 1
                elif es and parity(en) != parity(es):
                    AUDIT[f"SA-11 {code} {key}"] += 1
            continue
        check(row["schemaVersion"] == 2, 10, code + " unknown schema")
        try:
            before = len(ERRORS)
            validate_v2(row, wave)
            if len(ERRORS) > before:
                continue
            entities = list(row["entities"].values())
            prose = text_of([row["requirements"], row["stateTraps"], row["taxAccounts"],
                             *[[e["steps"], e["fieldTraps"], e.get("notes")] for e in entities]])
            prose_checks(prose, code, True)
            prose_checks(text_of(row["es"]), code + " ES", True)
            words = re.findall(r"\w+", prose.lower())
            shingles[code] = set(zip(*(words[i:] for i in range(5))))
            # Include the agencies named in the public tax and source sections.
            # Some states issue unnumbered forms with identical statutory titles.
            tokens[code] = {x for e in entities for x in (e["formNumber"], e["formName"], e["taxGate"]["agency"]) if x}
            tokens[code].update([row["agency"], row["tax"]["taxAgency"]])
            tokens[code].update(s["agency"] for s in row["sources"])
        except (KeyError, ValueError, TypeError, AttributeError, OSError, SyntaxError, ArithmeticError, subprocess.SubprocessError) as error:
            check(False, 10, f"{code} invalid v2 packet or missing evidence: {error}")
    for code, names in tokens.items():
        others = set().union(*(v for k, v in tokens.items() if k != code))
        check(len(names - others) >= 3, 7, code + " needs three distinct agency/form names")
    for a, b in combinations(shingles, 2):
        x, y = shingles[a], shingles[b]
        ratio = len(x & y) / max(1, min(len(x), len(y)))
        check(ratio <= .10, 7, f"{a}/{b} overlap {ratio:.1%}")
        if .05 < ratio <= .10:
            print(f"SA-07 warning {a}/{b} overlap {ratio:.1%}")


class Page(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.words, self.anchors, self.schemas, self.stack = [], [], [], []
        self.json = None
        self.feed(html)
        self.close()
        self.text = " ".join(" ".join(self.words).split())

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "script" and attrs.get("type") == "application/ld+json":
            self.json = ""
        if tag in ("meta", "link", "img", "br", "input", "hr", "source", "wbr", "area", "col", "embed", "param", "track", "base"):
            return
        hide = (tag in ("style", "script", "head", "template") or "hidden" in attrs
                or "display:none" in attrs.get("style", "").replace(" ", "")
                or "hidden" in attrs.get("class", "").split() and ":" not in attrs["class"])
        self.stack.append((tag, hide))
        if tag == "a" and not any(hidden for _, hidden in self.stack):
            self.anchors.append(attrs.get("href", ""))

    def handle_endtag(self, tag):
        if tag == "script" and self.json is not None:
            self.schemas.append(json.loads(self.json))
            self.json = None
        if self.stack and self.stack[-1][0] == tag:
            self.stack.pop()

    def handle_data(self, data):
        if self.json is not None:
            self.json += data
        elif not any(hidden for _, hidden in self.stack):
            self.words.append(data)


def schema(obj, page, links, label):
    if isinstance(obj, list):
        for value in obj:
            schema(value, page, links, label)
    elif isinstance(obj, dict):
        kind = obj.get("@type")
        check(kind not in ("HowTo", "HowToStep", "AggregateRating", "Review"), 5, label + " retired or deceptive schema")
        if kind == "Product":
            check(links and obj.get("offers"), 5, label + " missing checkout or offer")
        if kind == "Offer":
            expiry = date.fromisoformat(obj["priceValidUntil"])
            check((expiry - TODAY).days >= 30 and float(obj["price"]) == OFFERS["guide"]["price"] and obj["priceCurrency"] == "USD", 5, label + " invalid offer")
        if kind == "FAQPage":
            check(obj.get("mainEntity") and not re.search(r"\bnull\b", json.dumps(obj), re.I), 5, label + " invalid FAQ")
            for faq in obj["mainEntity"]:
                for text in (faq["name"], faq["acceptedAnswer"]["text"]):
                    check(text and " ".join(text.split()) in page.text, 5, label + " hidden FAQ")
        for value in obj.values():
            schema(value, page, links, label)


def checkout(link, label):
    url = urlsplit(unescape(link))
    keys = parse_qsl(url.query, keep_blank_values=True)
    check(url.scheme == "https" and url.netloc == "buy.stripe.com" and url.path[1:] in IDS.values()
          and not url.fragment and all(k in ("client_reference_id", "locale") or k.startswith("utm_") for k, _ in keys),
          4, label + " invalid checkout")
    return url.path[1:]


def built_checks(rows):
    files = list(DIST.rglob("*.html"))
    check(files, 6, "build required")
    by_slug = {row["slug"]: row for row in rows.values()}
    inventory, guides, print_pages = set(), 0, 0
    source = "\n".join(p.read_text() for p in Path("src").rglob("*") if p.suffix in (".astro", ".ts", ".tsx"))
    check(not re.search(r"fee\s*\|\|", source, re.I), 1, "falsy fee fallback")
    check(not re.search(r"offerEnds|hero(?:Hrs|Min|Sec)\s*:|testimonialsTitle|urgencyItems|CHECKOUT_NAVIGATION_DELAY|allStates=\{", source), 4, "dead sales controls or registry props")
    check("import.meta.glob" not in Path("src/pages/sitemap.xml.ts").read_text(), 6, "sitemap glob")
    for p in Path("src/pages").rglob("*.astro"):
        if p.name != "pricing.astro":
            check(not re.search(r"\b(?:all 50|50 states|50 estados)\b", p.read_text(), re.I), 3, str(p) + " literal count")
        for line in p.read_text().splitlines():
            if "new Date(" in line:
                check("priceValidUntil" in line, 9, str(p) + " synthetic date")
    for p in [*Path("src/pages").rglob("[[]slug].astro"), Path("src/components/StateGuidePage.tsx"),
              Path("src/lib/guide-translations.ts"), Path("src/lib/guide-helpers.ts")]:
        claims = CLAIM.findall(p.read_text())
        check(all(price in ("$49", "$1,000") for price in claims), 2, str(p) + " unbound template claim")
    for key, price in zip(IDS, (49, 99, 1000)):
        check(OFFERS[key]["price"] == price and OFFERS[key]["id"] == IDS[key], 4, key + " offer inventory")
    rendered = {}
    print_css = []
    printed = set()
    for path in files:
        label = str(path)
        html = path.read_text()
        page = Page(html)
        language = "es" if path.parts[1] == "es" else "en"
        name = path.parent.name
        row = by_slug.get(name)
        guide = path.parent.parent.name == "guides"
        strict = bool(row and row.get("schemaVersion") == 2)
        check(not re.search(r"\$(?:—|null|undefined|NaN|\[object Object\])", unescape(html)), 1, label)
        check(not re.search(r"500\+ (?:forms|formularios)|100% (?:official|fuentes)|(?:verified in|verificada en) 20\d\d", page.text, re.I), 3, label + " unsupported claims")
        check(not re.search(r"\b51 (?:states|estados)\b", page.text, re.I), 3, label + " counts DC as a state")
        if name not in ("states", "pricing"):
            check(not re.search(r"\b(?:all 50|50 states|50 estados)\b", page.text, re.I), 3, label + " hardcoded count")
        if path in (DIST / "index.html", DIST / "es/index.html"):
            filing_links = {e.get("formUrl") or e.get("portalUrl")
                            for r in rows.values() for e in r["entities"].values()}
            count = len(filing_links - {None, ""})
            check(f"{len(rows)} " in page.text and f"{count} " in page.text, 3, label + " registry totals")
        check(not re.search(r"order confirmed|pedido confirmado|most popular|más popular|countdown|offer ends|limited time only|testimonial|\$4,200\+|23 (?:states|estados)|payment collected after|pago se cobra después|★\s*verifi|money.back guarantee|\$2,450|oferta termina|por tiempo limitado", page.text, re.I), 4, label + " deceptive copy")
        if guide:
            for control in re.findall(r"<button\b[^>]*>(.*?)</button>", html, re.I | re.S):
                check(not re.search(r"buy|checkout|comprar|obtener|\$49", control, re.I), 4, label + " guide buy button")
        check(not re.search(r"(?:line-through|<(?:del|s)>)[^$]{0,100}\$|<button\b[^>]*>.*?(?:buy now|comprar ahora|get the guide)", html, re.I), 4, label + " buy button or strikeout")
        for phrase in re.findall(r"instant (?:access|delivery|pdf download)|(?:acceso|entrega|descarga) inmediat[ao]", page.text, re.I):
            check(phrase in OFFERS["guide"]["delivery"], 4, label + " unsupported delivery")
        links = [href for href in page.anchors if "buy.stripe.com" in href]
        ids = {checkout(link, label) for link in links}
        inventory |= ids
        for url in re.findall(r'https?://buy\.stripe\.com/[A-Za-z0-9_?&=.-]+', unescape(html)):
            checkout(url, label)
        if name == "pricing":
            check(ids == {IDS["guide"], IDS["bundle"]} and set(re.findall(r"\$[\d,]+", page.text)) == {"$0", "$49", "$99", "$1,000"}, 4, label + " pricing")
        if name == "shutdown-agent":
            check(ids == {IDS["agent"]} and "$1,000" in page.text, 4, label + " agent")
        if guide:
            guides += 1
            expected = f'https://buy.stripe.com/{IDS["guide"]}?client_reference_id={row["code"]}-{language}'
            check(links and set(links) == {expected} and "$49" in page.text and '"Product"' in html, 4, label + " state checkout")
            check(not re.search(r'"allStates":\[0,\{|"sourceSnapshotId"|"(?:[A-Z]{2})":\[0,\{"code"', unescape(html)), 4, label + " registry leak")
        for obj in page.schemas:
            schema(obj, page, links, label)
        if strict:
            for kind, filing in row["entities"].items():
                if guide and kind not in ("llc", "corporation"):
                    continue
                link = filing["formUrl"] or filing["portalUrl"]
                check(link in page.anchors, 10, f"{label} missing {kind} filing route")
                if not guide and not filing["formUrl"]:
                    hint = " ".join(filing["portalInstruction"].split())
                    check(hint in page.text, 10, f"{label} missing {kind} portal instructions")
                if filing["fee"]["amount"] is None:
                    check(("No publicada" if language == "es" else "Not published") in page.text,
                          1, f"{label} missing {kind} unpublished fee")
            if not guide and "print" not in path.parts:
                for source in row["sources"]:
                    check(source["url"] in page.anchors and " ".join(source["agency"].split()) in page.text,
                          10, f"{label} missing official source {source['id']}")
                expected_sources = len({(source["url"], source["agency"]) for source in row["sources"]})
                attr_match = re.search(r'data-editorial-sources="(\d+)"', html)
                byline_match = re.search(
                    r"con (\d+) fuentes gubernamentales oficiales" if language == "es" else r"against (\d+) official government sources",
                    page.text,
                )
                list_match = re.search(
                    r"Fuentes oficiales verificadas \((\d+)\)" if language == "es" else r"Verified official sources \((\d+)\)",
                    page.text,
                )
                check(
                    bool(attr_match and byline_match and list_match)
                    and int(attr_match.group(1)) == int(byline_match.group(1)) == int(list_match.group(1)) == expected_sources,
                    10,
                    f"{label} authorship source count mismatch (expected {expected_sources})",
                )
        if row and 'print' not in path.parts:
            rendered[(row["code"], guide, language)] = page
            for entity in ("llc", "corporation"):
                fee = row["entities"][entity]["fee"]
                if isinstance(fee, dict):
                    fee = fee["amount"]
                if fee in (None, 0):
                    expected = "$0" if fee == 0 else ("No publicada" if language == "es" else "Not published")
                    check(expected in page.text, 1, label + " missing fee")
            if strict:
                check(row["provenance"]["oldestFactDate"] in page.text, 9, label + " date")
            if guide and strict and row["expedite"]:
                for tier in row["expedite"]:
                    fee = tier["fee"]
                    expected = ("No publicada" if language == "es" else "Not published") if fee is None else f"${fee:,}"
                    check(expected in page.text, 1, label + " missing expedite tier " + expected)
            elif guide and row["timeline"]["expeditedAvailable"] and row["timeline"]["expeditedFee"] is None:
                check(("No publicada" if language == "es" else "Not published") in page.text, 1, label + " unknown expedite fee")
            check(len(re.findall(r"(?:not (?:constitute )?legal advice|no constituye asesoramiento legal)", page.text, re.I)) <= 1, 8, label + " duplicate disclaimer")
            prose_checks(page.text, label, strict)
        if "print" in path.parts:
            print_pages += 1
            printed.add((name, language))
            print_css.extend(re.findall(r"<style[^>]*>(.*?)</style>", html, re.S))
            check("noindex" in html, 14, label)
    for row in rows.values():
        if row.get("schemaVersion") != 2:
            continue
        for lang in ("en", "es"):
            check((row["slug"], lang) in printed, 14, row["code"] + " missing " + lang + " print checklist")
        for guide in (False, True):
            en, es = (rendered[row["code"], guide, lang] for lang in ("en", "es"))
            def facts(page):
                urls = [re.sub(r"-(en|es)$", "", link).replace("https://shutdownassistant.com/es/", "https://shutdownassistant.com/")
                        for link in page.anchors if link.startswith("https://")]
                # Preserve DOM text boundaries. Chapter numbers next to uppercase labels are not form identifiers.
                return parity("\n".join(page.words)), Counter(urls)
            check(facts(en) == facts(es), 11, row["code"] + " rendered parity")
    for path in (DIST / "_astro").glob("*.js"):
        js = path.read_text()
        for url in re.findall(r'https?://buy\.stripe\.com/[A-Za-z0-9_?&=.-]+', js):
            checkout(url, str(path))
        check(not re.search(r"order confirmed|offerEnds|testimonialsTitle|urgencyItems|aggregateRating", js, re.I), 4, str(path))
    check(inventory == set(IDS.values()) and guides == 2 * len(rows), 4, "checkout coverage")
    css = "\n".join(print_css) + "\n".join(p.read_text() for p in DIST.rglob("*.css"))
    if print_pages or any(row.get("schemaVersion") == 2 for row in rows.values()):
        check(print_pages and "@page" in css and re.search(r"@media\s+print", css), 14, "missing print route or stylesheet")
    else:
        AUDIT["SA-14 print pending"] += 1
    print(f"Built {len(files)} HTML files, {guides} guides, {len(inventory)} Stripe IDs, {print_pages} print pages.")
    for gate, cmd in [(6, "scripts/validate-sitemap.mjs"), (12, "tests/worker-invariants.mjs")]:
        check(subprocess.run(["node", cmd]).returncode == 0, gate, cmd)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--candidates", action="store_true", help="validate proposed registry on stdin before import")
    parser.add_argument("--public", action="store_true", help="validate published evidence without access to private snapshots")
    parser.add_argument("--wave", type=Path, default=WAVE)
    args = parser.parse_args()
    if args.public and args.candidates:
        parser.error("imports require private snapshots")
    if args.public:
        print("SA-15 public metadata only. Raw bytes and quotes must be verified at import.")
    rows = json.load(sys.stdin) if args.candidates else json.loads(Path("data/states/index.json").read_text())
    state_checks(rows, args.wave)
    if not args.candidates:
        public_diff()
        federal_checks(args.wave)
        individual = {p.stem: json.loads(p.read_text()) for p in Path("data/states").glob("??.json")}
        check(rows == individual, 10, "index and state files differ")
        built_checks(rows)
    print("Audit:", dict(AUDIT))
    print(f"V2 jurisdictions: {sum(r.get('schemaVersion') == 2 for r in rows.values())}. Blocking errors: {len(ERRORS)}")
    for error in ERRORS:
        print(error, file=sys.stderr)
    sys.exit(bool(ERRORS))
