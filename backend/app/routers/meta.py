from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Department

router=APIRouter(prefix="/departments",tags=["Departments"])
@router.get("")
def departments(db:Session=Depends(get_db)):
    return [{"id":d.id,"name":d.name,"code":d.code,"description":d.description} for d in db.query(Department).filter_by(is_active=True).all()]
