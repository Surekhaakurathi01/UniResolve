
from datetime import datetime, timedelta, timezone
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import desc

from app.database import get_db
from app.deps import current_user, roles
from app.models import (
    User,
    StudentCase,
    CaseConcern,
    DepartmentRequest,
    Department,
    RequestUpdate,
    RequestConsent,
    Notification,
    AuditLog,
    RequestConcern,
    AIConversation,
)
from app.schemas import CaseSubmitIn, ClarificationAnswerIn


router = APIRouter(prefix="/cases", tags=["Student cases"])


# request_updates has no "internal" / "answer" columns, so these are marked in the message text.
INTERNAL_PREFIX = "[INTERNAL] "
ANSWER_PREFIX = "Student clarification answer: "


def dt(value):
    return value.isoformat() if value else None


def sorted_updates(r):
    return sorted(r.updates, key=lambda u: (u.created_at, u.id))


def is_question(update):
    return (
        update.new_status == "NEEDS_INFORMATION"
        and update.old_status is not None
        and update.user is not None
        and update.user.role == "officer"
    )


def build_clarifications(updates):
    items = []
    for u in updates:
        if is_question(u):
            items.append({
                "id": str(u.id),
                "question": u.update_message,
                "questionDate": dt(u.created_at),
                "answer": None,
                "answerDate": None,
                "hasAttachment": False,
            })
        elif u.update_message.startswith(ANSWER_PREFIX):
            for item in items:
                if item["answer"] is None:
                    item["answer"] = u.update_message[len(ANSWER_PREFIX):]
                    item["answerDate"] = dt(u.created_at)
    return items


# --------------------------------------------------
# CALCULATE OVERALL CASE STATUS
# --------------------------------------------------

def calculate_case_status(requests):
    statuses = [
        (r.status or "SUBMITTED").upper()
        for r in requests
    ]

    if not statuses:
        return "SUBMITTED"

    # Rejected requests are finished, so they do not hold the case open.
    statuses = [s for s in statuses if s != "REJECTED"]

    if not statuses:
        return "CLOSED"

    if all(status == "CLOSED" for status in statuses):
        return "CLOSED"

    if all(status in ("CLOSED", "RESOLVED") for status in statuses):
        return "RESOLVED"

    if "NEEDS_INFORMATION" in statuses:
        return "ACTION_REQUIRED"

    if any(status in ("RESOLVED", "CLOSED") for status in statuses):
        return "PARTIALLY_RESOLVED"

    if any(status in ("ACKNOWLEDGED", "IN_PROGRESS") for status in statuses):
        return "UNDER_REVIEW"

    return "SUBMITTED"


# --------------------------------------------------
# FORMAT DEPARTMENT REQUEST
# --------------------------------------------------

def request_out(r, include_internal=False):

    updates = [
        u for u in sorted_updates(r)
        if include_internal or not u.update_message.startswith(INTERNAL_PREFIX)
    ]

    clarifications = build_clarifications(updates)
    answered = {c["id"] for c in clarifications if c["answer"] is not None}

    timeline = [
        {
            "id": str(update.id),
            "date": dt(update.created_at),
            "actor": update.user.full_name if update.user else None,
            "actorRole": update.user.role if update.user else None,
            "action": update.new_status or "UPDATE",
            "detail": update.update_message,
            "isQuestion": is_question(update),
            "questionAnswered": (
                str(update.id) in answered if is_question(update) else None
            ),
        }
        for update in updates
    ]

    titles = [link.concern.title for link in r.concern_links if link.concern]

    resolution = next(
        (u.update_message for u in reversed(updates) if u.new_status == "RESOLVED"),
        None,
    ) if r.status in ("RESOLVED", "CLOSED") else None

    internal = [
        u.update_message[len(INTERNAL_PREFIX):]
        for u in updates
        if u.update_message.startswith(INTERNAL_PREFIX)
    ]

    approved_information = r.shared_information or {}

    return {
        "id": str(r.id),
        "requestNumber": r.request_number,
        "parentCaseId": str(r.case_id),
        "parentCaseNumber": r.case.case_number if r.case else None,
        "department": r.department.name if r.department else None,
        "departmentCode": r.department.code if r.department else None,
        "concernTitle": (
            titles[0] if titles else r.request_summary
        ),
        "concernDescription": r.request_summary,
        "status": r.status,
        "priority": r.urgency,
        "assignedOfficer": (
            r.assigned_officer.full_name
            if r.assigned_officer else None
        ),
        "submittedAt": dt(r.submitted_at),
        "updatedAt": dt(r.updated_at),
        "timeline": timeline,
        "clarifications": clarifications,
        "resolutionSummary": resolution,
        "studentConfirmedResolution": True if r.status == "CLOSED" else None,
        "internalNote": internal[-1] if internal else None,
        "targetDate": dt(r.due_at),
        "approvedInfo": [
            {"label": key, "value": value}
            for key, value in approved_information.items()
        ] if isinstance(approved_information, dict) else [],
    }


# --------------------------------------------------
# FORMAT PARENT CASE
# --------------------------------------------------

def parent_out(case, include_internal=False, department_id=None):

    visible = [
        r for r in case.requests
        if department_id is None or r.department_id == department_id
    ]

    requests = [
        request_out(r, include_internal)
        for r in visible
    ]

    priority_order = {
        "low": 0,
        "medium": 1,
        "high": 2,
        "urgent": 3,
    }

    priorities = [
        r.urgency.lower()
        for r in visible
        if r.urgency
    ]

    priority = (
        max(
            priorities,
            key=lambda p: priority_order.get(p, 1)
        )
        if priorities else "medium"
    )

    return {
        "id": str(case.id),
        "caseNumber": case.case_number,
        "studentId": str(case.student_id),
        "originalConcern": case.original_concern,
        "aiSummary": case.ai_summary,
        "overallStatus": case.overall_status,
        "priority": priority,
        "createdAt": dt(case.created_at),
        "updatedAt": dt(case.updated_at),
        "childRequests": requests,
    }


# --------------------------------------------------
# LOAD CASE WITH RELATIONSHIPS
# --------------------------------------------------

def load_case_query(db):

    return db.query(StudentCase).options(

        joinedload(StudentCase.requests).joinedload(
            DepartmentRequest.updates
        ).joinedload(RequestUpdate.user),

        joinedload(StudentCase.requests).joinedload(
            DepartmentRequest.department
        ),

        joinedload(StudentCase.requests).joinedload(
            DepartmentRequest.assigned_officer
        ),

        joinedload(StudentCase.requests).joinedload(
            DepartmentRequest.concern_links
        ).joinedload(RequestConcern.concern),

        joinedload(StudentCase.requests).joinedload(
            DepartmentRequest.case
        ),
    )


# --------------------------------------------------
# SUBMIT A NEW CASE
# --------------------------------------------------

@router.post("", status_code=201)
def submit_case(
    payload: CaseSubmitIn,
    user: User = Depends(roles("student")),
    db: Session = Depends(get_db),
):

    analysis = payload.analysis or {}

    original = (
        analysis.get("originalConcern")
        or analysis.get("original_concern")
        or ""
    )

    if not original:
        raise HTTPException(
            status_code=422,
            detail="analysis.originalConcern is required",
        )

    selected = [
        code.upper()
        for code in (payload.approvedDeptCodes or [])
    ]

    concerns = analysis.get("concerns", [])

    selected_concerns = [
        concern
        for concern in concerns
        if isinstance(concern, dict)
        and concern.get("departmentCode", "").upper() in selected
    ]

    if not selected_concerns:
        raise HTTPException(
            status_code=422,
            detail="Select at least one approved department",
        )

    now = datetime.now(timezone.utc)

    case = StudentCase(
        case_number=f"UR-{now:%Y%m%d}-{uuid4().hex[:8].upper()}",
        student_id=user.id,
        original_concern=original,
        ai_summary=analysis.get("aiSummary", original[:250]),
        overall_status="SUBMITTED",
    )

    db.add(case)
    db.flush()

    for concern in selected_concerns:

        code = concern.get("departmentCode", "").upper()

        department = (
            db.query(Department)
            .filter_by(code=code, is_active=True)
            .first()
        )

        if not department:
            raise HTTPException(
                status_code=422,
                detail=f"Department not found or inactive: {code}",
            )

        concern_obj = CaseConcern(
            case_id=case.id,
            title=str(concern.get("title") or "Student concern")[:80],
            description=concern.get("description", original),
            recommended_department_id=department.id,
            confidence_score=concern.get("confidenceScore"),
            routing_reason=concern.get("routingReason", ""),
        )

        db.add(concern_obj)
        db.flush()

        urgency = concern.get("priority", "medium").lower()

        if urgency not in ("low", "medium", "high", "urgent"):
            urgency = "medium"

        by_dept = analysis.get("sharedInformationByDept")
        shared_information = (
            by_dept.get(code) if isinstance(by_dept, dict) and code in by_dept
            else analysis.get("sharedInformation", {})
        )

        if not isinstance(shared_information, dict):
            shared_information = {}

        request_obj = DepartmentRequest(
            request_number=f"REQ-{now:%Y%m%d}-{concern_obj.id}",
            case_id=case.id,
            department_id=department.id,
            request_summary=concern_obj.description,
            shared_information=shared_information,
            status="SUBMITTED",
            urgency=urgency,
            due_at=now + timedelta(days=7),
            version=1,
        )

        db.add(request_obj)
        db.flush()

        db.add(
            RequestConcern(
                request_id=request_obj.id,
                concern_id=concern_obj.id,
                case_id=case.id,
            )
        )

        db.add(
            RequestUpdate(
                request_id=request_obj.id,
                updated_by=user.id,
                old_status=None,
                new_status="SUBMITTED",
                update_message=(
                    "Student submitted concern for department review."
                ),
            )
        )

        db.add(
            Notification(
                user_id=user.id,
                request_id=request_obj.id,
                title="Concern submitted",
                message=(
                    f"Your request {request_obj.request_number} "
                    "was submitted."
                ),
                is_read=False,
            )
        )

        for officer in db.query(User).filter_by(
            role="officer", department_id=department.id, is_active=True
        ).all():
            db.add(
                Notification(
                    user_id=officer.id,
                    request_id=request_obj.id,
                    title="New request received",
                    message=f"{request_obj.request_number} was routed to your department.",
                    is_read=False,
                )
            )

        db.add(
            AuditLog(
                user_id=user.id,
                action="case.submitted",
                entity_type="student_case",
                entity_id=case.id,
                details={
                    "request_number": request_obj.request_number,
                    "department": code,
                },
            )
        )

        if (payload.consents or {}).get(code):
            db.add(
                RequestConsent(
                    request_id=request_obj.id,
                    case_id=case.id,
                    student_id=user.id,
                    approved_information=shared_information,
                    consent_given=True,
                )
            )

    db.add(AIConversation(case_id=case.id, sender_type="STUDENT", message=original))
    db.add(AIConversation(case_id=case.id, sender_type="AI", message=case.ai_summary or original[:250]))

    db.commit()

    saved_case = (
        load_case_query(db)
        .filter_by(id=case.id)
        .first()
    )

    return parent_out(saved_case)


# --------------------------------------------------
# GET MY CASES
# --------------------------------------------------

@router.get("")
def my_cases(
    user: User = Depends(roles("student")),
    db: Session = Depends(get_db),
):

    cases = (
        load_case_query(db)
        .filter_by(student_id=user.id)
        .order_by(desc(StudentCase.created_at))
        .all()
    )

    return [
        parent_out(case)
        for case in cases
    ]


# --------------------------------------------------
# GET CASE BY CASE NUMBER
# --------------------------------------------------

@router.get("/{case_number}")
def get_case(
    case_number: str,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):

    case = (
        load_case_query(db)
        .filter_by(case_number=case_number)
        .first()
    )

    if not case:
        raise HTTPException(404, "Case not found")

    if user.role == "student" and case.student_id != user.id:
        raise HTTPException(403, "Not your case")

    if user.role == "officer":
        # Officers only see the part of the case sent to their own department.
        if not any(r.department_id == user.department_id for r in case.requests):
            raise HTTPException(403, "Not your department's case")
        return parent_out(case, include_internal=True, department_id=user.department_id)

    return parent_out(case, include_internal=user.role == "admin")


# --------------------------------------------------
# ANSWER A CLARIFICATION
# --------------------------------------------------

@router.post("/{case_number}/requests/{request_id}/clarification-answer")
def answer_clarification(
    case_number: str,
    request_id: int,
    payload: ClarificationAnswerIn,
    user: User = Depends(roles("student")),
    db: Session = Depends(get_db),
):

    case = (
        db.query(StudentCase)
        .filter_by(
            case_number=case_number,
            student_id=user.id
        )
        .first()
    )

    if not case:
        raise HTTPException(404, "Case not found")

    request_obj = (
        db.query(DepartmentRequest)
        .filter_by(id=request_id, case_id=case.id)
        .first()
    )

    if not request_obj:
        raise HTTPException(404, "Request not found")

    old_status = request_obj.status

    if old_status != "NEEDS_INFORMATION":
        raise HTTPException(409, "No clarification is pending for this request")

    request_obj.status = "IN_PROGRESS"

    db.add(
        RequestUpdate(
            request_id=request_obj.id,
            updated_by=user.id,
            old_status=old_status,
            new_status="IN_PROGRESS",
            update_message=(
                f"{ANSWER_PREFIX}{payload.answer}"
            ),
        )
    )

    case.overall_status = calculate_case_status(case.requests)

    recipients = (
        [request_obj.assigned_officer]
        if request_obj.assigned_officer
        else db.query(User).filter_by(
            role="officer", department_id=request_obj.department_id, is_active=True
        ).all()
    )
    for officer in recipients:
        db.add(
            Notification(
                user_id=officer.id,
                request_id=request_obj.id,
                title="Clarification received",
                message=f"The student answered your question on {request_obj.request_number}.",
                is_read=False,
            )
        )

    db.commit()

    saved_case = (
        load_case_query(db)
        .filter_by(id=case.id)
        .first()
    )

    return parent_out(saved_case)


# --------------------------------------------------
# CONFIRM OR REOPEN RESOLUTION
# --------------------------------------------------

@router.post("/{case_number}/requests/{request_id}/confirm-resolution")
def confirm_resolution(
    case_number: str,
    request_id: int,
    payload: dict,
    user: User = Depends(roles("student")),
    db: Session = Depends(get_db),
):

    case = (
        db.query(StudentCase)
        .filter_by(
            case_number=case_number,
            student_id=user.id
        )
        .first()
    )

    if not case:
        raise HTTPException(404, "Case not found")

    request_obj = (
        db.query(DepartmentRequest)
        .filter_by(id=request_id, case_id=case.id)
        .first()
    )

    if not request_obj:
        raise HTTPException(404, "Request not found")

    confirmed = payload.get("confirmed")

    if not isinstance(confirmed, bool):
        raise HTTPException(
            status_code=422,
            detail="'confirmed' must be true or false",
        )

    old_status = request_obj.status

    if old_status != "RESOLVED":
        raise HTTPException(409, "Only a resolved request can be confirmed or reopened")

    request_obj.status = (
        "CLOSED" if confirmed else "IN_PROGRESS"
    )

    db.add(
        RequestUpdate(
            request_id=request_obj.id,
            updated_by=user.id,
            old_status=old_status,
            new_status=request_obj.status,
            update_message=(
                "Student confirmed resolution."
                if confirmed
                else "Student reopened the issue."
            ),
        )
    )

    case.overall_status = calculate_case_status(case.requests)

    if case.overall_status == "CLOSED":
        case.student_confirmed_at = datetime.now(timezone.utc)
    else:
        case.student_confirmed_at = None

    db.commit()

    saved_case = (
        load_case_query(db)
        .filter_by(id=case.id)
        .first()
    )

    return parent_out(saved_case)
