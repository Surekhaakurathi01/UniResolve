"""Create an admin or officer account from a local terminal; never expose this as a public API."""
import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.database import Base, engine, SessionLocal
from app.models import User, Department
from app.security import hash_password

p=argparse.ArgumentParser()
p.add_argument('--name',required=True); p.add_argument('--email',required=True); p.add_argument('--password',required=True)
p.add_argument('--role',choices=['admin','officer'],required=True); p.add_argument('--department-code')
a=p.parse_args(); Base.metadata.create_all(bind=engine); db=SessionLocal()
try:
    if db.query(User).filter_by(email=a.email.lower()).first(): raise SystemExit('Email already exists')
    dept=None
    if a.role=='officer':
        if not a.department_code: raise SystemExit('--department-code is required for officer')
        dept=db.query(Department).filter_by(code=a.department_code.upper()).first()
        if not dept: raise SystemExit('Department code not found; start the API once to seed default departments')
    u=User(full_name=a.name,email=a.email.lower(),password_hash=hash_password(a.password),role=a.role,department_id=dept.id if dept else None)
    db.add(u); db.commit(); print(f'Created {a.role} account: {u.email} (id={u.id})')
finally: db.close()
