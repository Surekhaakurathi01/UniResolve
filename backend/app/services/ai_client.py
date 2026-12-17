"""Client for the UniResolve AI service (FastAPI, /analyze).

The AI service speaks its own schema (snake_case, 0-1 confidence, departments
ACADEMIC / EXAMINATION / WELFARE). The frontend expects the AIAnalysisResult shape
(camelCase, 0-100 confidence, department codes that exist in this database).
This module translates between the two and falls back to the local rule-based
analyser whenever the AI service is unconfigured, unreachable or returns junk,
so the student flow keeps working.
"""
import logging

import httpx

from app.config import settings
from app.services.analysis import analyze_text

log = logging.getLogger("uniresolve.ai")

# AI-service department code -> code seeded in this backend's `departments` table
DEPT_CODE_MAP = {"ACADEMIC": "ACADEMIC", "EXAMINATION": "EXAM", "EXAM": "EXAM", "WELFARE": "WELFARE"}
DEPT_NAMES = {"ACADEMIC": "Academic Affairs", "EXAM": "Examination Cell", "WELFARE": "Student Welfare"}
DEPT_ICONS = {"ACADEMIC": "\U0001F4DA", "EXAM": "\U0001F4DD", "WELFARE": "\U0001F91D"}
URGENT_WORDS = ("urgent", "immediately", "unsafe", "emergency", "asap", "deadline")


class AIServiceError(Exception):
    pass


def _title(description: str) -> str:
    text = " ".join(description.split())
    return text if len(text) <= 70 else text[:67].rstrip() + "..."


def _priority(text: str) -> str:
    lowered = text.lower()
    return "high" if any(word in lowered for word in URGENT_WORDS) else "medium"


def _to_frontend(data: dict, original: str) -> dict:
    if data.get("status") == "error":
        raise AIServiceError(data.get("error") or "AI service reported an error")
    raw = data.get("concerns") or []
    if not raw:
        raise AIServiceError("AI service returned no concerns")

    concerns, scores = [], []
    for i, c in enumerate(raw, 1):
        code = DEPT_CODE_MAP.get(str(c.get("recommended_department", "")).upper())
        if not code:
            raise AIServiceError(f"Unknown department from AI service: {c.get('recommended_department')}")
        description = str(c.get("description") or original)
        scores.append(float(c.get("confidence", 0.5)))
        concerns.append({
            "id": str(c.get("concern_id") or f"concern_{i}"),
            "title": _title(description),
            "description": description,
            "department": DEPT_NAMES[code],
            "departmentCode": code,
            "routingReason": str(c.get("reason") or "Routed by AI analysis."),
            "icon": DEPT_ICONS[code],
            "priority": _priority(description),
            "confidenceScore": round(scores[-1] * 100, 1),
        })

    missing = [
        {"id": f"missing_{i}", "label": str(label), "required": True}
        for i, label in enumerate(data.get("missing_information") or [], 1)
    ]
    return {
        "originalConcern": original,
        "aiSummary": data.get("summary") or original[:220],
        "concerns": concerns,
        "missingInfo": missing,
        "followUpQuestions": data.get("follow_up_questions") or [],
        "confidence": round(sum(scores) / len(scores) * 100),
        "engineUsed": data.get("engine_used", "gemini"),
        "notice": "AI-generated routing suggestion. Human review is required before action is taken.",
    }


def analyze_with_ai(text: str) -> dict:
    """Analyse via the AI service; fall back to local rules if it cannot answer."""
    if settings.ai_agent_url:
        try:
            headers = {"Authorization": f"Bearer {settings.ai_agent_api_key}"} if settings.ai_agent_api_key else {}
            resp = httpx.post(
                settings.ai_agent_url.rstrip("/") + "/analyze",
                json={"message": text, "mode": settings.ai_mode},
                headers=headers,
                timeout=settings.ai_timeout_seconds,
            )
            resp.raise_for_status()
            return _to_frontend(resp.json(), text)
        except (httpx.HTTPError, ValueError, KeyError, TypeError, AIServiceError) as exc:
            log.warning("AI service unavailable, using rule-based fallback: %s", exc)
    result = analyze_text(text)
    result["engineUsed"] = "rules-fallback"
    return result
