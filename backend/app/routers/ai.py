from fastapi import APIRouter, Depends

from app.deps import roles
from app.models import User
from app.schemas import AnalyzeIn
from app.services.ai_client import analyze_with_ai

router = APIRouter(prefix="/ai", tags=["AI analysis"])


@router.post("/analyze")
def analyze(payload: AnalyzeIn, user: User = Depends(roles("student"))):
    # Nothing is stored here: ai_conversations rows require a case,
    # so the conversation is saved when the student submits the case.
    # Runs in a worker thread (sync def) so a slow AI call does not block the event loop.
    return analyze_with_ai(payload.originalConcern)
