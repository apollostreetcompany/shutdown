"""Exercise the real importer in isolation. These are parser fixtures, never state facts."""
from datetime import datetime, timezone
from hashlib import sha256
import json
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]


def run(root, *args, expected=0):
    result = subprocess.run(["node", "scripts/import-wave1-states.mjs", "OH", *args],
                            cwd=root, capture_output=True, text=True)
    assert result.returncode == expected, result.stdout + result.stderr
    return result.stderr


with TemporaryDirectory() as directory:
    root = Path(directory)
    for relative in ("scripts/lint_shutdown_content.py", "scripts/import-wave1-states.mjs", "data/offers.json"):
        target = root / relative
        target.parent.mkdir(exist_ok=True)
        shutil.copyfile(ROOT / relative, target)
    data = root / "data/states"
    data.mkdir()
    seed = {"code": "OH", "name": "Test", "slug": "test", "guide": {},
            "entities": {"llc": {"fee": 1}, "corporation": {"fee": 1}}}
    original = json.dumps(seed)
    (data / "OH.json").write_text(original)
    (data / "index.json").write_text(json.dumps({"OH": seed}))
    directory = root / "var/research/wave1/OH"
    raw = directory / "raw/example.html"
    raw.parent.mkdir(parents=True)
    quote = "No fee. An additional copy costs $5."
    raw.write_text(quote)
    now = datetime.now(timezone.utc).isoformat()
    url = "https://agency.example/fees"
    entities = {}
    fields = []
    for kind in ("llc", "corporation", "nonprofit", "foreignEntity"):
        entities[kind] = {
            "formName": "Example " + kind, "formNumber": None, "formUrl": url,
            "fee": {"amount": 0, "basis": "filing", "sourceId": "a"},
            "taxGate": {"type": "none", "agency": None, "form": None, "typicalWait": None},
            "steps": ["Test"], "fieldTraps": [], "sourceIds": ["a"], "notes": None,
            "onlineFiling": False, "onlineFilingUrl": None,
        }
        fields.append("entities." + kind + ".fee.amount")
    accounts = {key: "Example" for key in ("incomeFranchise", "salesTax", "payrollWithholding", "unemploymentSUTA")}
    accounts["sourceIds"] = ["a"]
    traps = [{"id": "copies", "title": "Copies", "description": "Extra copies",
              "amount": 10, "deadline": None, "formula": "copies * 5", "inputs": ["copies"],
              "derived": {"formula": "copies * 5", "inputs": {"copies": 2}}, "sourceIds": ["a"]}]
    requirements = dict.fromkeys(("publicationDetails", "employeeNotification", "creditorNotification",
                                  "registeredAgentNotes", "windingUpPeriod", "boardOrMemberApproval",
                                  "creditorNoticePeriod", "warnAct", "registeredAgentCutoff", "localPermitsAndDBA"), "Test")
    packet = {
        **seed, "agency": "Test", "website": url, "agencyAbbr": "T", "onlinePortal": None,
        "phone": None, "email": None, "address": None,
        "entities": entities, "officialHosts": ["agency.example"], "filingChannel": "mail_only",
        "tax": {"taxAgency": "Test", "clearanceRequired": False, "finalReturnRequired": True,
                "notes": None, "taxAgencyUrl": url, "taxAgencyPhone": None},
        "taxAccounts": accounts, "requirements": {**requirements, "publicationRequired": False},
        "timeline": {"standardProcessingDays": "Varies", "expeditedAvailable": False,
                     "expeditedProcessingDays": None, "expeditedFee": None},
        "stateTraps": traps, "expedite": [],
        "es": {**requirements, **{key + "_steps": ["Prueba"] for key in ("llc", "corp", "nonprofit", "foreignEntity")},
               **{key + "_feeBasis": "presentación" for key in ("llc", "corp", "nonprofit", "foreignEntity")},
               "standardProcessingDays": "Varía",
               "stateTraps": traps, "expedite": [], "taxAccounts": accounts},
        "provenance": {"oldestFactDate": now[:10], "lastVerified": now, "waveId": "test", "verificationMethod": "test"},
        "sources": [{"id": "a", "agency": "Test", "title": "Test", "url": url, "rawPath": str(raw),
                     "sourceSnapshotId": sha256(raw.read_bytes()).hexdigest(), "httpStatus": 200,
                     "retrievedAt": now, "quote": quote, "coversFields": fields}],
    }
    file = directory / "packet.json"
    file.write_text(json.dumps(packet))
    run(root)
    source = packet["sources"][0]
    for excerpt, expected in (("Voluntary termination    No Charge. Copies $5.", 0),
                              ("Eligible filers do not pay a fee. Copies $5.", 0),
                              ("Fee not published. Copies $5.", 1), (quote, 0)):
        raw.write_text(excerpt)
        source.update(quote=excerpt, sourceSnapshotId=sha256(raw.read_bytes()).hexdigest())
        file.write_text(json.dumps(packet))
        error = run(root, expected=expected)
        if expected:
            assert "fee.amount untraced value" in error
    for bad_code in ("ZZ", "../OH", "constructor"):
        assert "Unknown state code" in run(root, bad_code, "--write", expected=1)
        assert (data / "OH.json").read_text() == original
    raw.write_text("Changed")
    assert "SHA-256 mismatch" in run(root, "--write", expected=1)
    raw.write_text(quote)
    packet["filingChannel"] = "online"
    file.write_text(json.dumps(packet))
    assert "missing verified online route" in run(root, "--write", expected=1)
    assert (data / "OH.json").read_text() == original
    packet["filingChannel"] = "mail_only"
    gate = entities["corporation"]["taxGate"]
    gate.update(type=None, agency="Test")
    file.write_text(json.dumps(packet))
    assert "undocumented tax uncertainty" in run(root, "--write", expected=1)
    gate["unverifiedReason"] = "Filing instructions do not specify a clearance rule."
    entities["corporation"]["notes"] = packet["tax"]["notes"] = "Verify clearance before filing."
    packet["es"]["corp_notes"] = packet["es"]["tax_notes"] = "Confirma el requisito fiscal."
    file.write_text(json.dumps(packet))
    assert "summary must be null" in run(root, expected=1)
    packet["tax"]["clearanceRequired"] = None
    file.write_text(json.dumps(packet))
    run(root)
    gate.update(type="none", agency=None)
    gate.pop("unverifiedReason")
    packet["tax"]["clearanceRequired"] = False
    entities["corporation"]["notes"] = packet["tax"]["notes"] = None
    packet["es"]["corp_notes"] = packet["es"]["tax_notes"] = None
    entities["llc"]["fee"]["amount"] = 7
    file.write_text(json.dumps(packet))
    assert "untraced value" in run(root, "--write", expected=1)
    entities["llc"]["fee"]["amount"] = 0
    packet["es"]["llc_steps"] = ["$9"]
    file.write_text(json.dumps(packet))
    assert "SA-11" in run(root, "--write", expected=1)
    assert (data / "OH.json").read_text() == original
    packet["es"]["llc_steps"] = ["Prueba"]
    packet["es"]["foreignEntity_steps"] = []
    file.write_text(json.dumps(packet))
    assert "missing translated steps foreignEntity_steps" in run(root, "--write", expected=1)
    packet["es"]["foreignEntity_steps"] = ["Prueba"]
    packet["es"]["nonprofit_feeBasis"] = "Cuesta $15"
    file.write_text(json.dumps(packet))
    assert "translation nonprofit_feeBasis" in run(root, "--write", expected=1)
    packet["es"]["nonprofit_feeBasis"] = "presentación"
    file.write_text(json.dumps(packet))
    run(root, "--write")
    imported = json.loads((data / "OH.json").read_text())
    assert imported == json.loads((data / "index.json").read_text())["OH"]
    assert imported["schemaVersion"] == 2 and "rawPath" not in imported["sources"][0]
    print("Wave importer verified on fixture: dry run, tamper, fee and translation rejection, clean write.")

    review = directory / "packet.reviewed.json"
    review.write_text(json.dumps({"packet": packet, "originalSha256": sha256(file.read_bytes()).hexdigest()}))
    run(root, "--write")
    file.write_text(json.dumps(packet) + "\n")
    assert "Harvest changed" in run(root, "--write", expected=1)
    file.write_text(json.dumps(packet))
    raw.write_text("Tampered")
    assert "SHA-256 mismatch" in run(root, "--write", expected=1)

# Check the reviewed batch against the cross-entity and fee-column errors found at intake.
import sys
sys.dont_write_bytecode = True
sys.path.insert(0, str(ROOT / "scripts"))
from lint_shutdown_content import derived_amount

states = json.loads((ROOT / "data/states/index.json").read_text())
de, ca, wa = (states[code] for code in ("DE", "CA", "WA"))
for row, expected in ((de, (220, 224, 224, 200)), (ca, (0, 0, 0, 0)), (wa, (0, 0, 0, 0))):
    sources = {item["id"]: item for item in row["sources"]}
    forms = set()
    for kind, amount in zip(("llc", "corporation", "nonprofit", "foreignEntity"), expected):
        entity = row["entities"][kind]
        assert entity["fee"]["amount"] == amount, (row["code"], kind)
        assert sources[entity["fee"]["sourceId"]]["url"] == entity["formUrl"]
        forms.add(entity["formUrl"])
    assert len(forms) == 4
assert de["entities"]["corporation"]["shortFormFee"]["amount"] == 50
assert [option["fee"] for option in de["expedite"]] == [100, 200]
shares = next(t for t in de["stateTraps"] if t["id"] == "authorized_shares")
assert derived_amount(shares) == 85165
for count, expected in [(5000, 175), (5001, 250), (10000, 250), (10005, 335), (100000, 1015), (100000000, 200000)]:
    shares["derived"]["inputs"]["authorized_shares"] = count
    shares["amount"] = expected
    assert derived_amount(shares) == expected
assert ca["entities"]["llc"]["handlingFee"]["amount"] == 15
assert ca["entities"]["llc"]["shortFormFee"]["amount"] == 0
assert ca["entities"]["corporation"]["formNumber"] == "DISS STK"
assert wa["tax"]["clearanceRequired"] is None
assert wa["entities"]["llc"]["taxGate"]["type"] == "none"
for kind in ("corporation", "nonprofit", "foreignEntity"):
    gate = wa["entities"][kind]["taxGate"]
    assert gate["type"] == "certificate_before_filing" and "31 0037" in gate["form"]
print("Reviewed batch verified: independent filing URLs and rates, share thresholds, clearance by entity.")

# Real cases where the wrong column or a similarly named form gives a plausible fee.
for code, fees in {
    "TX": (40, 40, 5, 15), "NY": (60, 60, 30, 60), "FL": (25, 35, 35, 35),
    "IL": (5, 5, 5, 5), "NJ": (100, 95, 75, 95), "GA": (0, 0, 0, 0),
    "WY": (60, 60, 25, 60), "ID": (0, 0, 0, 20), "MA": (100, 100, 0, 100),
    "AZ": (35, 25, 25, 10), "CO": (10, 10, 10, 10), "NV": (100, 100, 50, 100),
}.items():
    for key, fee in zip(("llc", "corporation", "nonprofit", "foreignEntity"), fees):
        assert states[code]["entities"][key]["fee"]["amount"] == fee, (code, key)
assert states["FL"]["entities"]["llc"]["formNumber"] == "CR2E048"
assert states["TX"]["entities"]["llc"]["taxGate"]["form"].startswith("Form 05-305")
assert states["TX"]["entities"]["nonprofit"]["taxGate"]["type"] == "none"
assert states["NJ"]["entities"]["llc"]["portalInstruction"] == "Close a Business"
utah = states["UT"]
assert utah["filingChannel"] == "online"
for kind, entity in utah["entities"].items():
    assert entity["onlineFiling"] and entity["formUrl"] is None
    assert entity["portalUrl"] == "https://businessregistration.utah.gov/"
    assert entity["onlineFilingUrl"].startswith("https://commerce.utah.gov/corporations/business-entities/")
    key = "corp" if kind == "corporation" else kind
    for steps in (entity["steps"], utah["es"][key + "_steps"]):
        assert any("File On An Existing Business" in step for step in steps)
    if kind != "foreignEntity":
        assert "2026" in entity["fee"]["basis"] and "2026" in utah["es"][key + "_feeBasis"]
assert len({filing["onlineFilingUrl"] for filing in utah["entities"].values()}) == 4
assert all(e["portalInstruction"] == "Forms" for e in states["NM"]["entities"].values())
for traps in (states["WY"]["stateTraps"], states["WY"]["es"]["stateTraps"]):
    expedited = next(t for t in traps if t["id"] == "expedited")
    assert "expedite@wyo.gov" in expedited["description"] and "PAD" in expedited["description"]
for kind in ("corporation", "nonprofit"):
    gate = states["AZ"]["entities"][kind]["taxGate"]
    assert gate["type"] == "certificate_before_approval"
    assert gate["agency"] == "Arizona Department of Revenue" and gate["formUrl"].startswith("https://azdor.gov/")
assert states["AZ"]["entities"]["llc"]["taxGate"]["type"] == "none"
assert [item["fee"] for item in states["AZ"]["expedite"]] == [35, 100, 200, 400]
assert states["CO"]["timeline"]["expeditedAvailable"] is False and not states["CO"]["expedite"]
assert [item["fee"] for item in states["NV"]["expedite"]] == [125, 500, 1000]
assert all("LLC" in item["tier"] for item in states["NV"]["expedite"])
assert states["ID"]["entities"]["llc"]["handlingFee"]["amount"] == 20
assert states["MA"]["entities"]["nonprofit"]["fee"]["sourceId"] == "administrative_fee"
assert "$315" in states["MA"]["entities"]["nonprofit"]["notes"]
for code in ("MS", "NM"):
    for kind in ("corporation", "nonprofit", "foreignEntity"):
        assert states[code]["entities"][kind]["taxGate"]["type"] is None
    assert states[code]["tax"]["clearanceRequired"] is None
for code, kind in (("WV", "corporation"), ("LA", "foreignEntity")):
    assert states[code]["entities"][kind]["taxGate"]["type"] == "agency_release_after_application"
print("State routes verified for filing fees, handling charges, tax requests and agency releases.")

# The District uses separate forms and schedules. The $220 rate here applies
# to a foreign LLC, not a domestic dissolution or a foreign nonprofit.
dc = states["DC"]
assert dc["name"] == "District of Columbia" and dc["es"]["name"] == "Distrito de Columbia"
assert dc["slug"] == "district-of-columbia" and dc["schemaVersion"] == 2
dc_sources = {s["id"]: s for s in dc["sources"]}
for kind, form, fee, fee_row in (
    ("llc", "DLC-8", 5, "Domestic Limited Liability Company"),
    ("corporation", "DBU-7", 5, "Domestic Business Corporation"),
    ("nonprofit", "DNP-6", 5, "Domestic Nonprofit Corporation"),
    ("foreignEntity", "FN-3", 220, "Foreign Limited Liability Company"),
):
    filing = dc["entities"][kind]
    assert filing["formNumber"] == form and form in filing["formUrl"]
    assert filing["onlineFiling"] and filing["onlineFilingUrl"] == "https://boss.dc.gov/"
    assert filing["fee"]["amount"] == fee and fee_row in dc_sources[filing["fee"]["sourceId"]]["quote"]
assert [t["fee"] for t in dc["expedite"]] == [50, 100]
assert any(s["url"] == "https://oag.dc.gov/nonprofits" and "two weeks" in s["quote"]
           for s in dc["sources"] if s["id"] in dc["entities"]["nonprofit"]["sourceIds"])
print("District filings verified for the four fee rows, online portal and charitable notice.")
