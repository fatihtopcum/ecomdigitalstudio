#!/usr/bin/env python3
"""Uploads the built site to the Plesk Node.js app over FTP, then restarts it.

What goes up (into FTP_REMOTE_DIR, the Node app's root, e.g. /httpdocs):
  dist/            the build (dist/client = static files, dist/server = Node server)
  package.json     so Plesk's "NPM install" knows the runtime dependencies
  tmp/restart.txt  touched on every deploy: Plesk (Phusion Passenger)
                   restarts the Node app when this file changes

Usage:
  FTP_HOST=... FTP_USER=... FTP_PASS=... [FTP_PORT=21] [FTP_REMOTE_DIR=/httpdocs] \
    python3 scripts/ftp-deploy.py

Credentials are read only from the environment or a local .env.ftp file
(git-ignored); they are never written or printed.

Unchanged files are skipped (their hash is kept in .ftp-upload-progress.txt),
and a dropped connection reconnects and carries on where it stopped.
"""
import ftplib
import hashlib
import os
import socket
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ENV_FILE = ROOT / ".env.ftp"
PROGRESS_FILE = ROOT / ".ftp-upload-progress.txt"
RESTART_FILE = ROOT / "tmp" / "restart.txt"
MAX_RETRIES = 5


def load_env_file(path: Path) -> None:
    if not path.exists():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


def files_to_upload() -> list[tuple[Path, Path]]:
    """(local path, path relative to the app root), restart.txt last."""
    files = [(p, p.relative_to(ROOT)) for p in sorted((ROOT / "dist").rglob("*")) if p.is_file()]
    files.append((ROOT / "package.json", Path("package.json")))
    RESTART_FILE.parent.mkdir(exist_ok=True)
    RESTART_FILE.write_text(datetime.now(timezone.utc).isoformat() + "\n", encoding="utf-8")
    files.append((RESTART_FILE, Path("tmp/restart.txt")))
    return files


def file_key(path: Path, rel: Path) -> str:
    digest = hashlib.sha256(path.read_bytes()).hexdigest()[:16]
    return f"{rel.as_posix()}\t{digest}"


def connect(host: str, port: int, user: str, password: str) -> ftplib.FTP:
    # Explicit FTPS when the server offers it; plain FTP otherwise.
    try:
        ftp: ftplib.FTP = ftplib.FTP_TLS()
        ftp.connect(host, port, timeout=60)
        ftp.login(user, password)
        ftp.prot_p()
    except ftplib.all_errors:
        ftp = ftplib.FTP()
        ftp.connect(host, port, timeout=60)
        ftp.login(user, password)
    ftp.set_pasv(True)
    return ftp


def ensure_remote_dirs(ftp: ftplib.FTP, remote_root: str, rel_dir: Path) -> None:
    ftp.cwd("/")
    for part in [p for p in remote_root.strip("/").split("/") if p] + list(rel_dir.parts):
        try:
            ftp.cwd(part)
        except ftplib.error_perm:
            ftp.mkd(part)
            ftp.cwd(part)


def main() -> None:
    load_env_file(ENV_FILE)
    host = os.environ.get("FTP_HOST")
    user = os.environ.get("FTP_USER")
    password = os.environ.get("FTP_PASS")
    port = int(os.environ.get("FTP_PORT") or "21")
    remote_root = os.environ.get("FTP_REMOTE_DIR") or "/httpdocs"

    if not host or not user or not password:
        print("ERROR: set FTP_HOST, FTP_USER and FTP_PASS (.env.ftp or environment).", file=sys.stderr)
        sys.exit(1)
    if not (ROOT / "dist" / "server" / "entry.mjs").exists():
        print("ERROR: dist/ not found. Run the build first.", file=sys.stderr)
        sys.exit(1)

    done = set(PROGRESS_FILE.read_text(encoding="utf-8").splitlines()) if PROGRESS_FILE.exists() else set()
    files = files_to_upload()
    keys = {rel: file_key(p, rel) for p, rel in files}
    remaining = [(p, rel) for p, rel in files if keys[rel] not in done]
    print(f"Files: {len(files)} | unchanged: {len(files) - len(remaining)} | to upload: {len(remaining)}")

    print(f"Connecting to {host}:{port} ...")
    ftp = connect(host, port, user, password)
    current_dir = None
    i = 0
    while i < len(remaining):
        local, rel = remaining[i]
        try:
            if rel.parent != current_dir:
                ensure_remote_dirs(ftp, remote_root, rel.parent)
                current_dir = rel.parent
            with local.open("rb") as f:
                ftp.storbinary(f"STOR {local.name}", f)
            with PROGRESS_FILE.open("a", encoding="utf-8") as f:
                f.write(keys[rel] + "\n")
            print(f"  {rel.as_posix()}")
            i += 1
        except (*ftplib.all_errors, socket.error, EOFError, OSError) as exc:
            print(f"  ! {exc}; reconnecting...", file=sys.stderr)
            try:
                ftp.close()
            except Exception:
                pass
            for attempt in range(1, MAX_RETRIES + 1):
                time.sleep(min(5 * attempt, 30))
                try:
                    ftp = connect(host, port, user, password)
                    current_dir = None
                    break
                except Exception as again:
                    print(f"  reconnect failed ({again})", file=sys.stderr)
            else:
                print("ERROR: could not reconnect. Run again; it resumes where it stopped.", file=sys.stderr)
                sys.exit(1)
    try:
        ftp.quit()
    except Exception:
        pass
    print("Done. The Node app restarts on its next request (tmp/restart.txt).")


if __name__ == "__main__":
    main()
