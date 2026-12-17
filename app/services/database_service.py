import sqlite3
from pathlib import Path
from datetime import datetime

BASE_DIR = Path(__file__).resolve().parent.parent.parent
DB_PATH = BASE_DIR / "incidentmind.db"


def get_connection():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_database():
    with get_connection() as connection:
        connection.execute("""
            CREATE TABLE IF NOT EXISTS incidents (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                error_log TEXT NOT NULL,
                diagnosis TEXT NOT NULL,
                resolution TEXT,
                successful INTEGER DEFAULT 0,
                created_at TEXT NOT NULL,
                resolved_at TEXT
            )
        """)


def save_incident(error_log, diagnosis):
    created_at = datetime.now().astimezone().isoformat(timespec="seconds")

    with get_connection() as connection:
        cursor = connection.execute("""
            INSERT INTO incidents (
                error_log, diagnosis, created_at
            )
            VALUES (?, ?, ?)
        """, (error_log, diagnosis, created_at))

        return cursor.lastrowid


def save_resolution(incident_id, resolution, successful):
    resolved_at = datetime.now().astimezone().isoformat(timespec="seconds")

    with get_connection() as connection:
        connection.execute("""
            UPDATE incidents
            SET resolution = ?,
                successful = ?,
                resolved_at = ?
            WHERE id = ?
        """, (resolution, int(successful), resolved_at, incident_id))


def get_all_incidents():
    with get_connection() as connection:
        rows = connection.execute("""
            SELECT * FROM incidents
            ORDER BY id DESC
        """).fetchall()

        return [dict(row) for row in rows]