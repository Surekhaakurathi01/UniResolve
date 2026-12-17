import re
from app.models import Department, DepartmentRule

DEFAULT_DEPARTMENTS = [
    ("Academic Affairs", "ACADEMIC"),
    ("Examination Cell", "EXAM"),
    ("Student Welfare", "WELFARE"),
]

RULES = {
    "ACADEMIC": ["course", "faculty", "class", "attendance", "academic", "marks", "syllabus", "project"],
    "EXAM": ["exam", "examination", "hall ticket", "result", "grade", "revaluation", "certificate"],
    "WELFARE": ["stress", "wellbeing", "well-being", "harassment", "hostel", "financial", "health", "safety", "counselling", "counseling"],
}

def seed_departments(db):
    for name, code in DEFAULT_DEPARTMENTS:
        if not db.query(Department).filter_by(code=code).first():
            db.add(Department(name=name, code=code, description=f"{name} support"))
    db.commit()

def analyze_text(text: str):
    lowered = text.lower()
    matches = []
    for code, keywords in RULES.items():
        found = [word for word in keywords if word in lowered]
        if found:
            name = dict(DEFAULT_DEPARTMENTS)[code] if False else next(n for n,c in DEFAULT_DEPARTMENTS if c == code)
            matches.append({
                "id": code.lower(),
                "title": f"{name} concern",
                "description": text[:500],
                "department": name,
                "departmentCode": code,
                "routingReason": "Matched concern keywords: " + ", ".join(found[:5]),
                "icon": "📌",
                "priority": "high" if any(x in lowered for x in ["urgent", "immediately", "unsafe", "emergency"]) else "medium",
            })
    if not matches:
        name, code = DEFAULT_DEPARTMENTS[0]
        matches.append({
            "id": "general", "title": "General student concern", "description": text[:500],
            "department": name, "departmentCode": code,
            "routingReason": "No specific routing keywords matched; manual review is recommended.",
            "icon": "📄", "priority": "medium"
        })
    urgent = any(x in lowered for x in ["urgent", "immediately", "unsafe", "emergency"])
    return {
        "originalConcern": text,
        "aiSummary": text[:220] + ("…" if len(text) > 220 else ""),
        "concerns": matches,
        "missingInfo": [],
        "confidence": 55 if len(matches) == 1 else 68,
        "engineUsed": "rules",
        "notice": "This is a rule-based routing suggestion, not an AI diagnosis or emergency service. Human review is required."
    }
