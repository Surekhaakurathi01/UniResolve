from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import roles
from app.models import User, DepartmentRequest, RequestUpdate, Notification
from app.schemas import StatusIn, ClarificationIn, RemarkIn, AssignIn
from app.routers.cases import request_out, calculate_case_status, INTERNAL_PREFIX

router = APIRouter(prefix="/department", tags=["Department officer"])


def officer_dept(user):
    if not user.department:
        raise HTTPException(400, "Officer account has no department assigned")
    return user.department


def own_request(request_id, user, db):
    dept = officer_dept(user)
    r = db.query(DepartmentRequest).filter_by(id=request_id, department_id=dept.id).first()
    if not r:
        raise HTTPException(404, "Request not found")
    return r


def officer_view(r):
    d = request_out(r, include_internal=True)
    student = r.case.student
    d.update({
        "studentName": student.full_name,
        "studentId": student.student_id or str(student.id),
        "parentCaseNumber": r.case.case_number,
        "concernSummary": r.concern_description,
        "hasAttachment": bool(r.attachments),
    })
    return d


def add_update(db, r, user, message, old_status):
    db.add(RequestUpdate(request_id=r.id, updated_by=user.id, old_status=old_status,
                         new_status=r.status, update_message=message))


def notify(db, r, title, message):
    db.add(Notification(user_id=r.case.student_id, request_id=r.id, title=title,
                        message=message, is_read=False))


def finish(db, r):
    r.case.overall_status = calculate_case_status(r.case.requests)
    db.commit()
    db.refresh(r)
    return officer_view(r)


@router.get("/officers")
def list_officers(db: Session = Depends(get_db), user: User = Depends(roles("officer"))):
    dept = officer_dept(user)
    rows = db.query(User).filter_by(role="officer", department_id=dept.id, is_active=True).all()
    return [{"id": o.id, "fullName": o.full_name} for o in rows]


@router.get("/requests")
def list_requests(status: str | None = None, db: Session = Depends(get_db),
                  user: User = Depends(roles("officer"))):
    q = db.query(DepartmentRequest).filter_by(department_id=officer_dept(user).id)
    if status:
        q = q.filter(DepartmentRequest.status == status)
    return [officer_view(r) for r in q.order_by(desc(DepartmentRequest.submitted_at)).all()]


@router.get("/requests/{request_id}")
def get_request(request_id: int, db: Session = Depends(get_db),
                user: User = Depends(roles("officer"))):
    return officer_view(own_request(request_id, user, db))


@router.patch("/requests/{request_id}/status")
def update_status(request_id: int, payload: StatusIn, db: Session = Depends(get_db),
                  user: User = Depends(roles("officer"))):
    r = own_request(request_id, user, db)
    allowed = {"ACKNOWLEDGED", "IN_PROGRESS", "NEEDS_INFORMATION", "RESOLVED",
               "REJECTED", "CLOSED", "SUBMITTED"}
    if payload.status not in allowed:
        raise HTTPException(422, "Invalid status")
    old = r.status
    r.status = payload.status
    add_update(db, r, user, payload.remark or f"Status updated to {payload.status}", old)
    notify(db, r, "Request status updated", f"{r.request_number}: {payload.status}")
    return finish(db, r)


@router.post("/requests/{request_id}/clarifications")
def ask_clarification(request_id: int, payload: ClarificationIn, db: Session = Depends(get_db),
                      user: User = Depends(roles("officer"))):
    r = own_request(request_id, user, db)
    old = r.status
    r.status = "NEEDS_INFORMATION"
    add_update(db, r, user, payload.question, old)
    notify(db, r, "More information required", payload.question)
    return finish(db, r)


@router.post("/requests/{request_id}/remarks")
def add_remark(request_id: int, payload: RemarkIn, db: Session = Depends(get_db),
               user: User = Depends(roles("officer"))):
    r = own_request(request_id, user, db)
    message = (INTERNAL_PREFIX if payload.isInternal else "") + payload.remark
    # new_status stays empty: a remark is not a status change.
    db.add(RequestUpdate(request_id=r.id, updated_by=user.id, update_message=message))
    return finish(db, r)


@router.post("/requests/{request_id}/assign")
def assign_officer(request_id: int, payload: AssignIn, db: Session = Depends(get_db),
                   user: User = Depends(roles("admin", "officer"))):
    r = db.query(DepartmentRequest).filter_by(id=request_id).first()
    if not r or (user.role == "officer" and r.department_id != user.department_id):
        raise HTTPException(404, "Request not found")
    target = db.query(User).filter_by(id=payload.officerId, role="officer",
                                      department_id=r.department_id, is_active=True).first()
    if not target:
        raise HTTPException(422, "Officer must belong to the request department")
    r.assigned_to = target.id
    db.add(RequestUpdate(request_id=r.id, updated_by=user.id,
                         update_message=f"Assigned to {target.full_name}"))
    db.commit()
    return {"message": "Officer assigned", "officerId": target.id}
