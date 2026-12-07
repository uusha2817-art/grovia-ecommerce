from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.auth import AuthUserOut, LoginRequest, RegisterRequest, TokenResponse
from app.security import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _to_user_out(user: User) -> AuthUserOut:
    return AuthUserOut(
        id=user.id,
        full_name=user.full_name,
        email=user.email,
        phone=user.phone or None,
        role=user.role,
        created_at=user.created_at,
    )


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register_customer(payload: RegisterRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    existing = db.scalar(select(User).where(User.email == email))
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        full_name=payload.full_name,
        email=email,
        phone=payload.phone,
        password_hash=hash_password(payload.password),
        role="customer",
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.role, user.email)
    return TokenResponse(access_token=token, user=_to_user_out(user))


@router.post("/login", response_model=TokenResponse)
def login_customer(payload: LoginRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    user = db.scalar(
        select(User).where(User.email == email, User.role == "customer")
    )
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    token = create_access_token(user.id, user.role, user.email)
    return TokenResponse(access_token=token, user=_to_user_out(user))


@router.post("/admin/login", response_model=TokenResponse)
def login_admin(payload: LoginRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    admin = db.scalar(
        select(User).where(User.email == email, User.role == "admin")
    )
    if not admin or not verify_password(payload.password, admin.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid admin credentials.",
        )

    token = create_access_token(admin.id, admin.role, admin.email)
    return TokenResponse(access_token=token, user=_to_user_out(admin))


@router.get("/me", response_model=AuthUserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return _to_user_out(current_user)
