"""Run with python -m connectors from the repository root."""

import argparse
import csv
import json
import mimetypes
import os
from datetime import date, datetime, timezone
from http.client import HTTPException
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

from engine.build import analyze
from . import hubspot
from .importer import collect, csv_rows

ROOT = Path(__file__).resolve().parents[1]


def serve(payload):
    public = ROOT / "public"

    class Preview(BaseHTTPRequestHandler):
        def do_GET(self):
            if self.headers.get("Host") != f"127.0.0.1:{self.server.server_port}":
                return self.send_error(403)
            path = urlsplit(self.path).path
            if path == "/data.json":
                body, mime = payload, "application/json"
            else:
                file = (public / ("index.html" if path == "/" else path.lstrip("/"))).resolve()
                if not file.is_relative_to(public) or not file.is_file():
                    return self.send_error(404)
                body = file.read_bytes()
                mime = mimetypes.guess_type(str(file))[0] or "application/octet-stream"
            self.send_response(200)
            self.send_header("Content-Type", mime)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("Cross-Origin-Resource-Policy", "same-origin")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; form-action 'none'; object-src 'none'")
            self.end_headers()
            self.wfile.write(body)

    with ThreadingHTTPServer(("127.0.0.1", 0), Preview) as http:
        print(f"Private local preview http://127.0.0.1:{http.server_port}/ (Ctrl+C to stop)")
        try:
            http.serve_forever()
        except KeyboardInterrupt:
            pass


def main():
    parser = argparse.ArgumentParser(description="Analyze a USD deal snapshot locally.")
    sub = parser.add_subparsers(dest="source", required=True)
    local = sub.add_parser("csv")
    local.add_argument("path", type=Path)
    local.add_argument("--as-of", type=date.fromisoformat, required=True)
    crm = sub.add_parser("hubspot")
    crm.add_argument("--pipeline", default="default")
    crm.add_argument("--stages", type=Path)
    crm.add_argument("--confirm-usd", required=True, action="store_true")
    for command in (local, crm):
        command.add_argument("--target", type=int, required=True)
        command.add_argument("--allow-partial", action="store_true")
        command.add_argument("--output", type=Path)
        command.add_argument("--serve", action="store_true")
    args = parser.parse_args()
    if args.target <= 0:
        parser.error("Quarterly target must be positive.")
    try:
        if args.source == "csv":
            as_of = args.as_of
            rows = csv_rows(args.path)
        else:
            as_of = datetime.now(timezone.utc).date()
            stages = hubspot.STAGES if not args.stages else json.loads(args.stages.read_text("utf-8"))
            if not isinstance(stages, dict) or any(
                not isinstance(pair, (tuple, list)) or len(pair) != 2
                or not all(isinstance(v, str) and v.strip() for v in pair)
                or pair[1] not in ("open", "won", "lost") for pair in stages.values()
            ):
                raise ValueError("Expected stage IDs mapped to pairs of stage label and status.")
            rows = hubspot.rows(args.pipeline, as_of, stages)
        deals, audit = collect(rows, as_of, args.allow_partial)
        report = analyze(deals, as_of, args.target)
        report.update(private=True, importAudit=audit)
        print(json.dumps(audit))
        print(json.dumps({k: report[k] for k in ("asOf", "target", "won", "pipeline", "forecast")}))
        payload = json.dumps(report, allow_nan=False).encode()
        if args.output:
            dest = args.output.resolve()
            if dest.is_relative_to(ROOT):
                parser.error("Choose an output file outside this repository.")
            with os.fdopen(os.open(dest, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600), "wb") as f:
                f.write(payload)
        if args.serve:
            serve(payload)
    except (OSError, HTTPException, csv.Error, ValueError, KeyError) as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    main()
