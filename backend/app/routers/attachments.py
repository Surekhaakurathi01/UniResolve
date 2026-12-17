from pathlib import Path
from uuid import uuid4
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app.config import settings
from app.database import get_db
from app.deps import current_user
from app.models import User, Attachment, StudentCase, DepartmentRequest

router=APIRouter(prefix="/attachments",tags=["Attachments"])
ALLOWED={"application/pdf","image/png","image/jpeg"}
MAX_BYTES=10*1024*1024

@router.post("",status_code=201)
async def upload(file:UploadFile=File(...),caseNumber:str|None=Form(None),requestId:int|None=Form(None),
                 db:Session=Depends(get_db),user:User=Depends(current_user)):
    if file.content_type not in ALLOWED: raise HTTPException(415,"Only PDF, PNG and JPEG files are accepted")
    case=None; req=None
    if caseNumber:
        case=db.query(StudentCase).filter_by(case_number=caseNumber).first()
        if not case: raise HTTPException(404,"Case not found")
        if user.role=="student" and case.student_id!=user.id: raise HTTPException(403,"Not your case")
    if requestId:
        req=db.query(DepartmentRequest).filter_by(id=requestId).first()
        if not req: raise HTTPException(404,"Request not found")
        if user.role=="student" and req.case.student_id!=user.id: raise HTTPException(403,"Not your request")
        if user.role=="officer" and (not user.department or req.department_id!=user.department.id): raise HTTPException(403,"Wrong department")
    if not case and not req: raise HTTPException(422,"caseNumber or requestId is required")
    if case and req and req.case_id!=case.id: raise HTTPException(422,"Request does not belong to this case")
    if user.role=="officer" and not req: raise HTTPException(403,"Officers must upload against a requestId")
    data=await file.read(MAX_BYTES+1)
    if not data: raise HTTPException(422,"File is empty")
    if len(data)>MAX_BYTES: raise HTTPException(413,"Maximum upload size is 10 MB")
    suffix=Path(file.filename or "upload").suffix.lower()
    if suffix not in {".pdf",".png",".jpg",".jpeg"}: raise HTTPException(415,"Unsupported file extension")
    folder=Path(settings.upload_dir); folder.mkdir(parents=True,exist_ok=True)
    stored=f"{uuid4().hex}{suffix}"; target=folder/stored; target.write_bytes(data)
    record=Attachment(request_id=req.id if req else None,case_id=case.id if case else req.case_id,uploaded_by=user.id,
      filename=Path(file.filename or stored).name[-255:],content_type=file.content_type,storage_path=str(target),size_bytes=len(data))
    db.add(record); db.commit(); db.refresh(record)
    return {"id":str(record.id),"filename":record.filename,"contentType":record.content_type,"sizeBytes":record.size_bytes,"downloadUrl":f"/api/v1/attachments/{record.id}"}

@router.get("/{attachment_id}")
def download(attachment_id:int,db:Session=Depends(get_db),user:User=Depends(current_user)):
    a=db.get(Attachment,attachment_id)
    if not a: raise HTTPException(404,"Attachment not found")
    if user.role=="student":
        case=db.get(StudentCase,a.case_id) if a.case_id else None
        req=db.get(DepartmentRequest,a.request_id) if a.request_id else None
        owner=case.student_id if case else (req.case.student_id if req else None)
        if owner!=user.id: raise HTTPException(403,"Not your attachment")
    if user.role=="officer":
        req=db.get(DepartmentRequest,a.request_id) if a.request_id else None
        if not req or not user.department or req.department_id!=user.department.id: raise HTTPException(403,"Not your department attachment")
    path=Path(a.storage_path)
    if not path.is_file(): raise HTTPException(404,"Stored file is unavailable")
    return FileResponse(path,media_type=a.content_type,filename=a.filename)

