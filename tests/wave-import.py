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
    result = subprocess.run(["node", "scripts/import-wave1-states.mjs", "CA", *args],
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
    seed = {"code": "CA", "name": "Test", "slug": "test", "guide": {},
            "entities": {"llc": {"fee": 1}, "corporation": {"fee": 1}}}
    original = json.dumps(seed)
    (data / "CA.json").write_text(original)
    (data / "index.json").write_text(json.dumps({"CA": seed}))
    directory = root / "var/research/wave1/CA"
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
        "es": {**requirements, "llc_steps": ["Prueba"], "corp_steps": ["Prueba"], "standardProcessingDays": "Varía",
               "stateTraps": traps, "expedite": [], "taxAccounts": accounts},
        "provenance": {"oldestFactDate": now[:10], "lastVerified": now, "waveId": "test", "verificationMethod": "test"},
        "sources": [{"id": "a", "agency": "Test", "title": "Test", "url": url, "rawPath": str(raw),
                     "sourceSnapshotId": sha256(raw.read_bytes()).hexdigest(), "httpStatus": 200,
                     "retrievedAt": now, "quote": quote, "coversFields": fields}],
    }
    file = directory / "packet.json"
    file.write_text(json.dumps(packet))
    run(root)
    raw.write_text("Changed")
    assert "SHA-256 mismatch" in run(root, "--write", expected=1)
    raw.write_text(quote)
    entities["llc"]["fee"]["amount"] = 7
    file.write_text(json.dumps(packet))
    assert "untraced value" in run(root, "--write", expected=1)
    entities["llc"]["fee"]["amount"] = 0
    packet["es"]["llc_steps"] = ["$9"]
    file.write_text(json.dumps(packet))
    assert "SA-11" in run(root, "--write", expected=1)
    assert (data / "CA.json").read_text() == original
    packet["es"]["llc_steps"] = ["Prueba"]
    file.write_text(json.dumps(packet))
    run(root, "--write")
    imported = json.loads((data / "CA.json").read_text())
    assert imported == json.loads((data / "index.json").read_text())["CA"]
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
