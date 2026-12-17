from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from app.database import get_db
from app.deps import roles
from app.models import User, Department, StudentCase, DepartmentRequest, AuditLog
from app.schemas import AccountStatusIn

router=APIRouter(prefix="/admin",tags=["Administration"])

@router.get("/stats")
def stats(db:Session=Depends(get_db),user:User=Depends(roles("admin"))):
    total_students=db.query(User).filter_by(role="student").count()
    total_officers=db.query(User).filter_by(role="officer").count()
    total_cases=db.query(StudentCase).count()
    total_requests=db.query(DepartmentRequest).count()
    resolved=db.query(DepartmentRequest).filter(DepartmentRequest.status.in_(["RESOLVED","CLOSED"])).count()
    pending=db.query(DepartmentRequest).filter(~DepartmentRequest.status.in_(["RESOLVED","REJECTED","CLOSED"])).count()
    departments=[]
    for d in db.query(Department).all():
        rows=db.query(DepartmentRequest).filter_by(department_id=d.id).all()
        counts={s:sum(1 for x in rows if x.status==s) for s in ["SUBMITTED","ACKNOWLEDGED","IN_PROGRESS","NEEDS_INFORMATION","RESOLVED","REJECTED"]}
        departments.append({"code":d.code,"name":d.name,"total":len(rows),"submitted":counts["SUBMITTED"],
          "acknowledged":counts["ACKNOWLEDGED"],"inProgress":counts["IN_PROGRESS"],"needsInfo":counts["NEEDS_INFORMATION"],
          "resolved":counts["RESOLVED"],"rejected":counts["REJECTED"],"overdue":0,"avgResolutionDays":0,
          "resolutionRate":round((counts["RESOLVED"]+sum(1 for x in rows if x.status=="CLOSED"))/len(rows)*100,1) if rows else 0})
    now=datetime.now(timezone.utc).replace(tzinfo=None)
    open_requests=db.query(DepartmentRequest).filter(~DepartmentRequest.status.in_(["RESOLVED","REJECTED","CLOSED"])).all()
    overdue=sum(1 for x in open_requests if x.due_at and x.due_at.replace(tzinfo=None)<now)
    labels={"SUBMITTED":("Submitted","#38bdf8"),"ACKNOWLEDGED":("Acknowledged","#818cf8"),"IN_PROGRESS":("In Progress","#f59e0b"),
      "NEEDS_INFORMATION":("Needs Info","#f97316"),"RESOLVED":("Resolved","#14B8A6"),"REJECTED":("Rejected","#ef4444"),"CLOSED":("Closed","#64748b")}
    all_requests=db.query(DepartmentRequest).all()
    breakdown=[{"status":lab,"count":sum(1 for x in all_requests if x.status==code),"color":col} for code,(lab,col) in labels.items()]
    months={}
    for c in db.query(StudentCase).all():
        if c.created_at:
            key=(c.created_at.year,c.created_at.month)
            row=months.setdefault(key,{"cases":0,"resolved":0})
            row["cases"]+=1
            if c.overall_status in ("RESOLVED","CLOSED"): row["resolved"]+=1
    trend=[{"month":datetime(y,m,1).strftime("%b"),"cases":v["cases"],"resolved":v["resolved"]} for (y,m),v in sorted(months.items())][-7:]
    for d in departments:
        d["overdue"]=sum(1 for x in open_requests if x.department and x.department.code==d["code"] and x.due_at and x.due_at.replace(tzinfo=None)<now)
    return {"totalStudents":total_students,"totalOfficers":total_officers,"totalCases":total_cases,
      "totalRequests":total_requests,"resolvedCases":resolved,"pendingCases":pending,"overdueRequests":overdue,
      "departments":departments,"monthlyTrend":trend,"statusBreakdown":breakdown}

@router.get("/accounts")
def accounts(db:Session=Depends(get_db),user:User=Depends(roles("admin"))):
    return [{"id":str(u.id),"fullName":u.full_name,"email":u.email,"role":u.role,"status":"active" if u.is_active else "inactive",
      "department":u.department.name if u.department else None,"createdAt":u.created_at.isoformat()} for u in db.query(User).order_by(desc(User.created_at)).all()]

@router.patch("/accounts/{user_id}/status")
def set_account_status(user_id:int,payload:AccountStatusIn,db:Session=Depends(get_db),user:User=Depends(roles("admin"))):
    if payload.status not in ("active","inactive","suspended"): raise HTTPException(422,"Invalid account status")
    target=db.get(User,user_id)
    if not target: raise HTTPException(404,"Account not found")
    if target.id==user.id: raise HTTPException(400,"You cannot deactivate your own account")
    target.is_active=payload.status=="active"
    db.add(AuditLog(user_id=user.id,action="account.status_changed",entity_type="user",entity_id=target.id,details={"status":payload.status}))
    db.commit()
    return {"id":str(target.id),"status":payload.status}

@router.get("/activity")
def activity(db:Session=Depends(get_db),user:User=Depends(roles("admin"))):
    rows=db.query(AuditLog).order_by(desc(AuditLog.created_at)).limit(200).all()
    out=[]
    for a in rows:
        actor=db.get(User,a.actor_id) if a.actor_id else None
        out.append({"id":str(a.id),"timestamp":a.created_at.isoformat(),"actor":actor.full_name if actor else "System",
          "actorRole":actor.role if actor else "admin","action":a.action,"entity":a.entity_type,"entityId":a.entity_id})
    return out
