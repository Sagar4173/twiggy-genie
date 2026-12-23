"""Private v1 source for M6. Never import evaluation inputs into the application."""
import hashlib
import json
import sys
import zipfile

with open("data/twiggy_genie_v1.zip", "rb") as handle:
    if hashlib.file_digest(handle, "sha256").hexdigest() != sys.argv[1]:
        sys.exit("Unexpected archive")
    with zipfile.ZipFile(handle) as archive:
        def read(name):
            return json.loads(archive.read(f"twiggy_genie_v1/{name}.json"))

        json.dump({"intents": read("intents"), "dishes": read("dishes"),
                   "restaurants": {r["id"]: {k: r[k] for k in ("name", "rating", "city", "lat", "lng", "is_open", "cuisine")}
                                   for r in read("restaurants")}}, sys.stdout)
