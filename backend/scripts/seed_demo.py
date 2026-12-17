"""Create the demo accounts the frontend login page advertises (local/dev use only).

    python scripts/seed_demo.py

Never run this against a shared or production database: the passwords are public.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.database import Base, engine, SessionLocal
from app.models import User, Department
from app.security import hash_password
from app.services.analysis import seed_departments

DEMO = [
    ("Amara Okonkwo", "student@uniresolve.edu", "student123", "student", None),
    ("Prof. Chidi Okafor", "academic@uniresolve.edu", "academic123", "officer", "ACADEMIC"),
    ("Mrs. Ngozi Eze", "exam@uniresolve.edu", "exam123", "officer", "EXAM"),
    ("Mr. Taiwo Adebayo", "welfare@uniresolve.edu", "welfare123", "officer", "WELFARE"),
    ("Dr. Grace Adeyemi", "admin@uniresolve.edu", "admin123", "admin", None),
]

Base.metadata.create_all(bind=engine)
db = SessionLocal()
try:
    seed_departments(db)
    for name, email, password, role, dept_code in DEMO:
        if db.query(User).filter_by(email=email).first():
            print(f"exists  {email}")
            continue
        dept = db.query(Department).filter_by(code=dept_code).first() if dept_code else None
        db.add(User(full_name=name, email=email, password_hash=hash_password(password), role=role,
                    department_id=dept.id if dept else None, email_verified=True,
                    roll_number="STU/2022/0147" if role == "student" else None))
        print(f"created {email}  ({role}{' / ' + dept_code if dept_code else ''})")
    db.commit()
finally:
    db.close()
