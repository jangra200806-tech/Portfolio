"""
Safely save ANTHROPIC_API_KEY into blogger-agent/.env.

Run:
    .venv\\Scripts\\python.exe set_api_key.py

* input is hidden (getpass)
* rejects the masked key shown in the Anthropic Console list (sk-ant-...)
* never prints the key, only its length
* writes .env atomically
"""

from __future__ import annotations

import getpass
import os
import re
from pathlib import Path

ENV = Path(__file__).resolve().parent / ".env"
FULL_KEY = re.compile(r"^sk-ant-[A-Za-z0-9_\-]{80,}$")


def main() -> int:
    print("Anthropic API key setup")
    print("Get a FULL key: https://console.anthropic.com/settings/keys")
    print("(the list shows a masked key - open 'Create Key' and copy the full one once)")
    print("")

    key = getpass.getpass("Paste FULL key (hidden): ").strip().strip('"').strip("'")

    if "..." in key:
        print("\nERROR: that is the masked key from the list ('...' present).")
        print("Create a new key and copy the full value shown in the dialog.")
        return 1
    if not FULL_KEY.match(key):
        print(f"\nERROR: not a full Anthropic key (length {len(key)}, expected 90+).")
        print("Copy the entire key from the create-key dialog, not the list view.")
        return 1

    lines = ENV.read_text(encoding="utf-8").splitlines() if ENV.exists() else []
    out: list[str] = []
    replaced = False
    for line in lines:
        if line.strip().startswith("ANTHROPIC_API_KEY="):
            if not replaced:
                out.append(f"ANTHROPIC_API_KEY={key}")
                replaced = True
            continue
        out.append(line)
    if not replaced:
        out.append(f"ANTHROPIC_API_KEY={key}")

    tmp = ENV.parent / (ENV.name + ".tmp")
    tmp.write_text("\n".join(out).rstrip() + "\n", encoding="utf-8")
    os.replace(tmp, ENV)

    print(f"\nSaved ANTHROPIC_API_KEY to .env ({len(key)} chars, hidden).")
    return 0


if __name__ == "__main__":
    code = main()
    try:
        input("\nPress Enter to close...")
    except EOFError:
        pass
    raise SystemExit(code)
