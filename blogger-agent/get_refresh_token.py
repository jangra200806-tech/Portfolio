"""
One-time helper: get a Google OAuth refresh token for the Blogger API.

Usage
-----
1. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to .env
   (Google Cloud Console -> APIs & Services -> Credentials ->
    Create credentials -> OAuth client ID -> Desktop app)
2. In Google Cloud Console, add this Authorised redirect URI:
       http://localhost:8080/
3. Run:
       python get_refresh_token.py
4. Copy the printed refresh token into .env as GOOGLE_REFRESH_TOKEN

The token is printed to the console only. It is never written to disk
and never logged anywhere else.
"""

from __future__ import annotations

import os
import sys
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
SCOPE = "https://www.googleapis.com/auth/blogger"
REDIRECT_PORT = 8080


def _client_config() -> dict:
    load_dotenv(BASE_DIR / ".env")

    client_id = os.getenv("GOOGLE_CLIENT_ID", "").strip()
    client_secret = os.getenv("GOOGLE_CLIENT_SECRET", "").strip()

    if client_id and client_secret:
        return {
            "installed": {
                "client_id": client_id,
                "client_secret": client_secret,
                "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                "token_uri": "https://oauth2.googleapis.com/token",
                "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
                "redirect_uris": [f"http://localhost:{REDIRECT_PORT}/"],
            }
        }

    # fall back to a downloaded client_secret.json
    secret_file = BASE_DIR / "client_secret.json"
    if secret_file.exists():
        return None  # signal: use file

    print("ERROR: GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET missing.")
    print("Add them to blogger-agent/.env, or place client_secret.json next to this script.")
    sys.exit(1)


def main() -> None:
    from google_auth_oauthlib.flow import InstalledAppFlow

    config = _client_config()
    secret_file = BASE_DIR / "client_secret.json"

    if config is None:
        flow = InstalledAppFlow.from_client_secrets_file(str(secret_file), [SCOPE])
    else:
        flow = InstalledAppFlow.from_client_config(config, [SCOPE])

    print("Opening the browser for Google sign-in...")
    print("If it does not open, visit the URL shown in the terminal.")
    print(f"Make sure http://localhost:{REDIRECT_PORT}/ is an authorised redirect URI.\n")

    credentials = flow.run_local_server(
        port=REDIRECT_PORT,
        access_type="offline",
        prompt="consent",
        authorization_prompt_message="Sign in with the Google account that owns the blog.",
        success_message="Done. You can close this tab and return to the terminal.",
    )

    refresh_token = getattr(credentials, "refresh_token", None)
    if not refresh_token:
        print("\nNo refresh token was returned.")
        print("Remove the app's access at https://myaccount.google.com/permissions")
        print("and run this script again (Google only sends it on first consent).")
        sys.exit(1)

    print("\n" + "=" * 62)
    print("GOOGLE_REFRESH_TOKEN")
    print("=" * 62)
    print(refresh_token)
    print("=" * 62)
    print("Paste the line above into blogger-agent/.env and keep it secret.")


if __name__ == "__main__":
    main()
