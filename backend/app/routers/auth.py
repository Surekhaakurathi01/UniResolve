
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.schemas import RegisterIn, LoginIn
from app.security import (
    hash_password,
    verify_password,
    create_access_token
)
from app.deps import current_user


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


def user_out(u):
    return {
        "id": str(u.id),
        "fullName": u.full_name,
        "email": u.email,
        "role": u.role,
        "avatarInitials": "".join(
            x[0] for x in u.full_name.split()[:2]
        ).upper(),
        "studentId": u.student_id,
        "className": u.class_name,
        "program": None,
        "year": None,
        "phone": None,
        "emailVerified": u.email_verified,
        "department": u.department.name if u.department else None,
        "departmentCode": u.department.code if u.department else None,
        "title": None
    }


# STUDENT REGISTRATION
@router.post("/register", status_code=201)
def register(
    payload: RegisterIn,
    db: Session = Depends(get_db)
):
    email = payload.email.lower()

    existing_user = db.query(User).filter_by(
        email=email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists"
        )

    u = User(
        full_name=payload.fullName.strip(),
        email=email,
        password_hash=hash_password(payload.password),
        role="student",
        student_id=payload.studentId,
        class_name=payload.program
    )

    try:
        db.add(u)
        db.commit()
        db.refresh(u)
    except Exception:
        db.rollback()
        raise

    return user_out(u)


# NORMAL JSON LOGIN
@router.post("/login")
def login(
    payload: LoginIn,
    db: Session = Depends(get_db)
):
    u = db.query(User).filter_by(
        email=payload.email.lower()
    ).first()

    if (
        not u
        or not verify_password(payload.password, u.password_hash)
        or not u.is_active
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    token = create_access_token(str(u.id))

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user_out(u)
    }


# SWAGGER OAUTH2 LOGIN
@router.post("/token")
def token_login(
    payload: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):
    u = db.query(User).filter_by(
        email=payload.username.lower()
    ).first()

    if (
        not u
        or not verify_password(payload.password, u.password_hash)
        or not u.is_active
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    token = create_access_token(str(u.id))

    return {
        "access_token": token,
        "token_type": "bearer"
    }


# CURRENT LOGGED-IN USER
@router.get("/me")
def me(
    user: User = Depends(current_user)
):
    return user_out(user)


# LOGOUT
@router.post("/logout")
def logout(
    user: User = Depends(current_user)
):
    return {
        "message": "Logged out. Discard the access token on the client."
    }


# FORGOT PASSWORD
@router.post("/forgot-password")
def forgot_password(
    payload: dict,
    db: Session = Depends(get_db)
):
    return {
        "message": "If the account exists, password reset instructions will be sent when email delivery is configured."
    }
