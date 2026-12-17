
from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.security import decode_access_token


oauth2 = OAuth2PasswordBearer(
    tokenUrl="/api/v1/auth/token",
    auto_error=False
)


def current_user(
    token: str | None = Depends(oauth2),
    db: Session = Depends(get_db)
) -> User:

    if not token:
        raise HTTPException(
            status_code=401,
            detail="Authentication required"
        )

    sub = decode_access_token(token)

    if not sub:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired access token"
        )

    try:
        user = db.get(User, int(sub))
    except (ValueError, TypeError):
        raise HTTPException(
            status_code=401,
            detail="Invalid access token"
        )

    if not user or not user.is_active:
        raise HTTPException(
            status_code=401,
            detail="Account unavailable"
        )

    return user


def roles(*allowed):
    def checker(
        user: User = Depends(current_user)
    ):
        if user.role not in allowed:
            raise HTTPException(
                status_code=403,
                detail="Insufficient permissions"
            )

        return user

    return checker
