"""Read only the audited local files, without extracting paths or executing text."""
import hashlib
import json
import pathlib
import sys
import zipfile

source = pathlib.Path("data/twiggy_genie_v1.zip")
audit = json.loads(pathlib.Path("docs/dataset-audit.json").read_text(encoding="utf8"))
with source.open("rb") as handle:
    if hashlib.file_digest(handle, "sha256").hexdigest() != audit["dataset_sha256"]:
        sys.exit("Unexpected catalogue digest")
    with zipfile.ZipFile(handle) as archive:
        json.dump({
            name: json.loads(archive.read(f"twiggy_genie_v1/{name}.json"))
            for name in ("restaurants", "dishes")
        }, sys.stdout)
