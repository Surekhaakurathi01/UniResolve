import httpx

from app.config import settings
from app.services import ai_client

AI_REPLY = {
    "engine_used": "gemini",
    "status": "needs_clarification",
    "summary": "Detected 2 concern(s).",
    "concerns": [
        {"concern_id": "concern_1", "description": "My attendance in DBMS is low",
         "recommended_department": "ACADEMIC", "reason": "attendance", "confidence": 0.8},
        {"concern_id": "concern_2", "description": "I did not get my hall ticket urgently",
         "recommended_department": "EXAMINATION", "reason": "hall ticket", "confidence": 0.9},
    ],
    "missing_information": ["Examination name or subject"],
    "follow_up_questions": ["Which examination is this regarding?"],
}


class FakeResponse:
    def __init__(self, data):
        self._data = data

    def raise_for_status(self):
        pass

    def json(self):
        return self._data


def test_maps_ai_schema_to_frontend_schema(monkeypatch):
    monkeypatch.setattr(settings, "ai_agent_url", "http://ai.test")
    monkeypatch.setattr(ai_client.httpx, "post", lambda *a, **k: FakeResponse(AI_REPLY))
    out = ai_client.analyze_with_ai("some text")
    assert [c["departmentCode"] for c in out["concerns"]] == ["ACADEMIC", "EXAM"]  # EXAMINATION -> EXAM
    assert out["confidence"] == 85  # mean(0.8, 0.9) as 0-100
    assert out["concerns"][1]["priority"] == "high"  # "urgently"
    assert out["missingInfo"] == [{"id": "missing_1", "label": "Examination name or subject", "required": True}]
    assert out["engineUsed"] == "gemini"


def test_falls_back_to_rules_when_ai_unreachable(monkeypatch):
    def boom(*a, **k):
        raise httpx.ConnectError("down")

    monkeypatch.setattr(settings, "ai_agent_url", "http://ai.test")
    monkeypatch.setattr(ai_client.httpx, "post", boom)
    out = ai_client.analyze_with_ai("my hall ticket is missing")
    assert out["engineUsed"] == "rules-fallback"
    assert out["concerns"][0]["departmentCode"] == "EXAM"


def test_falls_back_when_ai_reports_error(monkeypatch):
    monkeypatch.setattr(settings, "ai_agent_url", "http://ai.test")
    monkeypatch.setattr(ai_client.httpx, "post",
                        lambda *a, **k: FakeResponse({"status": "error", "error": "rate limited", "concerns": []}))
    assert ai_client.analyze_with_ai("attendance is low")["engineUsed"] == "rules-fallback"


def test_no_url_configured_uses_rules(monkeypatch):
    monkeypatch.setattr(settings, "ai_agent_url", "")
    assert ai_client.analyze_with_ai("attendance is low")["engineUsed"] == "rules-fallback"
