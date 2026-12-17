"""Read-only check: compare app/models.py with the database in DATABASE_URL.

Run from the project folder:  python scripts/check_schema.py
It only reads table and column names. It does not create or change anything.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sqlalchemy import inspect

from app import models  # noqa: F401  (registers the tables)
from app.database import Base, engine

inspector = inspect(engine)
existing = set(inspector.get_table_names())
problems = 0

for table in Base.metadata.sorted_tables:
    if table.name not in existing:
        print(f"MISSING TABLE  {table.name}")
        problems += 1
        continue
    db_columns = {c["name"]: c for c in inspector.get_columns(table.name)}
    for column in table.columns:
        if column.name not in db_columns:
            print(f"MISSING COLUMN {table.name}.{column.name}")
            problems += 1
    for name, info in db_columns.items():
        if name not in table.columns and not info["nullable"] and info.get("default") is None:
            print(f"EXTRA REQUIRED COLUMN {table.name}.{name} (inserts will fail)")
            problems += 1
    for name, info in db_columns.items():
        if "ENUM" in str(info["type"]).upper():
            print(f"CHECK VALUES   {table.name}.{name}: {info['type']}")

print("Schema matches." if problems == 0 else f"{problems} problem(s) found.")
