#!/usr/bin/env python3
"""
PooPal — Colorful Poo Tracker Web App Server
Zero-dependency Python 3 server with SQLite storage for tracking with friends.
Run with: python3 server.py
"""

import json
import os
import socket
import sqlite3
import sys
import uuid
from datetime import datetime
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PUBLIC_DIR = os.path.join(BASE_DIR, "docs")
DB_PATH = os.path.join(BASE_DIR, "poopal.db")
PORT = int(os.environ.get("PORT", "8080"))


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db():
    conn = get_db()
    with conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS friends (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                emoji TEXT NOT NULL DEFAULT '🦄',
                color TEXT NOT NULL DEFAULT '#FF6B6B',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS logs (
                id TEXT PRIMARY KEY,
                friend_id TEXT NOT NULL,
                timestamp TEXT NOT NULL,
                location_name TEXT NOT NULL,
                location_category TEXT NOT NULL DEFAULT 'Home',
                latitude REAL,
                longitude REAL,
                rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
                consistency INTEGER NOT NULL CHECK(consistency >= 1 AND consistency <= 7),
                note TEXT DEFAULT '',
                created_at TEXT NOT NULL,
                FOREIGN KEY (friend_id) REFERENCES friends(id) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_logs_friend ON logs(friend_id);
            CREATE INDEX IF NOT EXISTS idx_logs_timestamp ON logs(timestamp);
            """
        )
        # Seed a default friend if empty
        count = conn.execute("SELECT COUNT(*) FROM friends").fetchone()[0]
        if count == 0:
            now = datetime.now().isoformat(timespec="seconds")
            conn.execute(
                "INSERT INTO friends (id, name, emoji, color, created_at) VALUES (?, ?, ?, ?, ?)",
                ("friend-me", "Me", "👑", "#FF6B6B", now),
            )
    conn.close()


class PooPalHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=PUBLIC_DIR, **kwargs)

    def log_message(self, format, *args):
        # Cleaner console logs
        sys.stderr.write(f"[PooPal] {self.address_string()} - {format % args}\n")

    def _send_json(self, data, status=200):
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self):
        length = int(self.headers.get("Content-Length", 0))
        if length <= 0:
            return {}
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/api/health":
            return self._send_json({"ok": True, "storage": "sqlite"})

        if path == "/api/state":
            conn = get_db()
            friends = [
                dict(row)
                for row in conn.execute(
                    "SELECT id, name, emoji, color, created_at FROM friends ORDER BY created_at ASC"
                ).fetchall()
            ]
            logs = [
                dict(row)
                for row in conn.execute(
                    """
                    SELECT id, friend_id, timestamp, location_name, location_category,
                           latitude, longitude, rating, consistency, note, created_at
                    FROM logs
                    ORDER BY timestamp DESC
                    """
                ).fetchall()
            ]
            conn.close()
            return self._send_json({"friends": friends, "logs": logs})

        if path == "/api/friends":
            conn = get_db()
            friends = [
                dict(row)
                for row in conn.execute(
                    "SELECT id, name, emoji, color, created_at FROM friends ORDER BY created_at ASC"
                ).fetchall()
            ]
            conn.close()
            return self._send_json({"friends": friends})

        if path == "/api/logs":
            qs = parse_qs(parsed.query)
            friend_id = qs.get("friend_id", [None])[0]
            conn = get_db()
            if friend_id:
                rows = conn.execute(
                    "SELECT * FROM logs WHERE friend_id = ? ORDER BY timestamp DESC",
                    (friend_id,),
                ).fetchall()
            else:
                rows = conn.execute(
                    "SELECT * FROM logs ORDER BY timestamp DESC"
                ).fetchall()
            conn.close()
            return self._send_json({"logs": [dict(r) for r in rows]})

        # Serve static files; SPA fallback to index.html
        if path == "/" or not os.path.exists(os.path.join(PUBLIC_DIR, path.lstrip("/"))):
            if not path.startswith("/api/"):
                self.path = "/index.html"
        return super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        path = parsed.path

        try:
            payload = self._read_json()
        except Exception:
            return self._send_json({"error": "Invalid JSON body"}, status=400)

        if path == "/api/friends":
            name = str(payload.get("name", "")).strip()
            if not name:
                return self._send_json({"error": "Name is required"}, status=400)
            emoji = str(payload.get("emoji", "🦄")).strip() or "🦄"
            color = str(payload.get("color", "#FF6B6B")).strip() or "#FF6B6B"
            fid = payload.get("id") or f"friend-{uuid.uuid4().hex[:8]}"
            now = datetime.now().isoformat(timespec="seconds")

            conn = get_db()
            with conn:
                conn.execute(
                    "INSERT INTO friends (id, name, emoji, color, created_at) VALUES (?, ?, ?, ?, ?)",
                    (fid, name[:40], emoji[:8], color[:20], now),
                )
            row = conn.execute("SELECT * FROM friends WHERE id = ?", (fid,)).fetchone()
            conn.close()
            return self._send_json({"friend": dict(row)}, status=201)

        if path == "/api/logs":
            friend_id = str(payload.get("friend_id", "")).strip()
            timestamp = str(payload.get("timestamp", "")).strip()
            location_name = str(payload.get("location_name", "")).strip() or "Home"
            location_category = str(payload.get("location_category", "Home")).strip() or "Home"
            latitude = payload.get("latitude")
            longitude = payload.get("longitude")
            note = str(payload.get("note", "")).strip()[:240]

            try:
                rating = int(payload.get("rating", 3))
                consistency = int(payload.get("consistency", 4))
            except (TypeError, ValueError):
                return self._send_json({"error": "Invalid rating or consistency"}, status=400)

            if not friend_id or not timestamp:
                return self._send_json({"error": "friend_id and timestamp are required"}, status=400)
            if not (1 <= rating <= 5) or not (1 <= consistency <= 7):
                return self._send_json({"error": "Rating (1-5) or consistency (1-7) out of range"}, status=400)

            lid = payload.get("id") or f"log-{uuid.uuid4().hex[:10]}"
            now = datetime.now().isoformat(timespec="seconds")

            conn = get_db()
            try:
                with conn:
                    conn.execute(
                        """
                        INSERT INTO logs
                        (id, friend_id, timestamp, location_name, location_category,
                         latitude, longitude, rating, consistency, note, created_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            lid,
                            friend_id,
                            timestamp,
                            location_name[:80],
                            location_category[:40],
                            float(latitude) if latitude is not None else None,
                            float(longitude) if longitude is not None else None,
                            rating,
                            consistency,
                            note,
                            now,
                        ),
                    )
                row = conn.execute("SELECT * FROM logs WHERE id = ?", (lid,)).fetchone()
            except sqlite3.IntegrityError as exc:
                conn.close()
                return self._send_json({"error": f"Database error: {exc}"}, status=400)
            conn.close()
            return self._send_json({"log": dict(row)}, status=201)

        if path == "/api/bulk-import":
            friends = payload.get("friends", [])
            logs = payload.get("logs", [])
            replace = bool(payload.get("replace", False))
            conn = get_db()
            with conn:
                if replace:
                    conn.execute("DELETE FROM logs")
                    conn.execute("DELETE FROM friends")
                for f in friends:
                    conn.execute(
                        """
                        INSERT OR REPLACE INTO friends (id, name, emoji, color, created_at)
                        VALUES (?, ?, ?, ?, ?)
                        """,
                        (
                            f["id"],
                            str(f["name"])[:40],
                            str(f.get("emoji", "🦄"))[:8],
                            str(f.get("color", "#FF6B6B"))[:20],
                            f.get("created_at") or datetime.now().isoformat(timespec="seconds"),
                        ),
                    )
                for l in logs:
                    conn.execute(
                        """
                        INSERT OR REPLACE INTO logs
                        (id, friend_id, timestamp, location_name, location_category,
                         latitude, longitude, rating, consistency, note, created_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            l["id"],
                            l["friend_id"],
                            l["timestamp"],
                            str(l.get("location_name", "Home"))[:80],
                            str(l.get("location_category", "Home"))[:40],
                            l.get("latitude"),
                            l.get("longitude"),
                            int(l["rating"]),
                            int(l["consistency"]),
                            str(l.get("note", ""))[:240],
                            l.get("created_at") or datetime.now().isoformat(timespec="seconds"),
                        ),
                    )
            conn.close()
            return self._send_json({"ok": True, "friends": len(friends), "logs": len(logs)})

        return self._send_json({"error": "Not found"}, status=404)

    def do_DELETE(self):
        parsed = urlparse(self.path)
        path = parsed.path

        if path.startswith("/api/logs/"):
            lid = path[len("/api/logs/") :]
            conn = get_db()
            with conn:
                cur = conn.execute("DELETE FROM logs WHERE id = ?", (lid,))
            conn.close()
            if cur.rowcount == 0:
                return self._send_json({"error": "Log not found"}, status=404)
            return self._send_json({"deleted": lid})

        if path.startswith("/api/friends/"):
            fid = path[len("/api/friends/") :]
            conn = get_db()
            count = conn.execute("SELECT COUNT(*) FROM friends").fetchone()[0]
            if count <= 1:
                conn.close()
                return self._send_json({"error": "Cannot delete the last friend profile"}, status=400)
            with conn:
                cur = conn.execute("DELETE FROM friends WHERE id = ?", (fid,))
            conn.close()
            if cur.rowcount == 0:
                return self._send_json({"error": "Friend not found"}, status=404)
            return self._send_json({"deleted": fid})

        return self._send_json({"error": "Not found"}, status=404)


def get_local_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"


def main():
    os.makedirs(PUBLIC_DIR, exist_ok=True)
    init_db()
    server = ThreadingHTTPServer(("0.0.0.0", PORT), PooPalHandler)
    local_ip = get_local_ip()
    print(f"💩 PooPal server running!")
    print(f"   Local:   http://localhost:{PORT}")
    print(f"   Friends: http://{local_ip}:{PORT} (same Wi-Fi)")
    print(f"   Database: {DB_PATH}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down PooPal server.")
        server.server_close()


if __name__ == "__main__":
    main()
