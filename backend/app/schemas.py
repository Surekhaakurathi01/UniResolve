from pydantic import BaseModel, EmailStr, Field
from typing import Any

class RegisterIn(BaseModel):
    fullName: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    studentId: str | None = Field(default=None, max_length=30)
    program: str | None = Field(default=None, max_length=100)
    year: str | None = None
    phone: str | None = None

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class CaseSubmitIn(BaseModel):
    analysis: dict[str, Any]
    approvedDeptCodes: list[str]
    consents: dict[str, bool] = {}

class AnalyzeIn(BaseModel):
    scenarioId: str = "general"
    answers: dict[str, Any] = {}
    originalConcern: str = Field(min_length=8, max_length=10000)

class StatusIn(BaseModel):
    status: str
    remark: str = ""

class ClarificationIn(BaseModel):
    question: str = Field(min_length=3, max_length=5000)

class ClarificationAnswerIn(BaseModel):
    answer: str = Field(min_length=1, max_length=5000)
    hasAttachment: bool = False

class RemarkIn(BaseModel):
    remark: str = Field(min_length=1, max_length=5000)
    isInternal: bool = False

class AssignIn(BaseModel):
    officerId: int

class AccountStatusIn(BaseModel):
    status: str
