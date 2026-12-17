from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.deps import current_user
from app.models import User, Notification

router=APIRouter(prefix="/notifications",tags=["Notifications"])
def out(n):
    # The table stores no category / case reference, so both are derived here.
    category={"Concern submitted":"case","Request status updated":"status","More information required":"action",
              "New request received":"new_request","Clarification received":"clarification_reply"}.get(n.title,"system")
    reference=n.request.case.case_number if n.request and n.request.case else None
    return {"id":str(n.id),"userId":str(n.user_id),"title":n.title,"body":n.message,"category":category,
            "caseReference":reference,"read":n.is_read,"createdAt":n.created_at.isoformat()}

@router.get("")
def list_notifications(db:Session=Depends(get_db),user:User=Depends(current_user)):
    return [out(n) for n in db.query(Notification).filter_by(user_id=user.id).order_by(Notification.created_at.desc()).all()]

@router.get("/unread-count")
def unread_count(db:Session=Depends(get_db),user:User=Depends(current_user)):
    return {"count":db.query(Notification).filter_by(user_id=user.id,is_read=False).count()}

@router.patch("/{notification_id}/read")
def mark_read(notification_id:int,db:Session=Depends(get_db),user:User=Depends(current_user)):
    n=db.query(Notification).filter_by(id=notification_id,user_id=user.id).first()
    if not n: raise HTTPException(404,"Notification not found")
    n.is_read=True; db.commit(); return out(n)

@router.post("/read-all")
def read_all(db:Session=Depends(get_db),user:User=Depends(current_user)):
    db.query(Notification).filter_by(user_id=user.id,is_read=False).update({"is_read":True})
    db.commit(); return {"message":"All notifications marked as read"}
