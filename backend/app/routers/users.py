from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.auth import AuthUserOut, UserProfileUpdate
from app.security import get_current_customer

router = APIRouter(prefix="/api/users", tags=["Users"])


@router.get("/profile", response_model=AuthUserOut)
def get_profile(current_user: User = Depends(get_current_customer)):
    return AuthUserOut(
        id=current_user.id,
        full_name=current_user.full_name,
        email=current_user.email,
        phone=current_user.phone,
        role="customer",
        created_at=current_user.created_at,
    )


@router.put("/profile", response_model=AuthUserOut)
def update_profile(
    payload: UserProfileUpdate,
    current_user: User = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    current_user.full_name = payload.full_name.strip()
    current_user.phone = payload.phone.strip()
    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return AuthUserOut(
        id=current_user.id,
        full_name=current_user.full_name,
        email=current_user.email,
        phone=current_user.phone,
        role="customer",
        created_at=current_user.created_at,
    )
