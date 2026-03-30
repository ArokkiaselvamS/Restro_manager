from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from database import get_db
import models, schemas
from auth import require_admin, get_current_user, hash_password, verify_password

router = APIRouter(prefix="/users", tags=["Users"])

def _auto_password(role: str, username: str, seq: int) -> str:
    base = (username or "").strip()[:4].upper()
    prefix_map = {
        "waiter": "WA",
        "chef": "CF",
        "housekeeping": "HK",
        "cashier": "CA",
    }
    prefix = prefix_map.get(role, (role or "")[:2].upper())
    return f"{prefix}{base}{seq:03d}"


@router.get("/", response_model=List[schemas.UserOut])
def list_users(
    role: Optional[str] = None,
    db: Session = Depends(get_db),
    _: models.User = Depends(require_admin),
):
    query = db.query(models.User).filter(models.User.role != "admin")
    if role:
        query = query.filter(models.User.role == role)
    return query.all()


@router.post("/", response_model=schemas.UserCreateResponse, status_code=status.HTTP_201_CREATED)
def create_user(
    payload: schemas.UserCreate,
    db: Session = Depends(get_db),
    _: models.User = Depends(require_admin),
):
    if db.query(models.User).filter(models.User.username == payload.username).first():
        raise HTTPException(status_code=400, detail="Username already exists")
    if payload.role == schemas.RoleEnum.admin and not payload.email:
        raise HTTPException(status_code=400, detail="Email is required for admin users")
    if payload.email and db.query(models.User).filter(models.User.email == str(payload.email)).first():
        raise HTTPException(status_code=400, detail="Email already exists")

    uname = (payload.username or "").strip()
    if len(uname) < 4:
        raise HTTPException(status_code=400, detail="Username must be at least 4 characters")

    if str(payload.role) == "admin":
        raw_password = payload.password
        if not raw_password:
            raise HTTPException(status_code=400, detail="Password is required for admin users")
    else:
        staff_seq = db.query(models.User).filter(models.User.role != "admin").count() + 1
        raw_password = _auto_password(str(payload.role), uname, staff_seq)

    avatar = "".join(w[0].upper() for w in payload.name.split()[:2])
    user = models.User(
        name=payload.name,
        username=payload.username,
        email=str(payload.email) if payload.email else None,
        hashed_password=hash_password(raw_password),
        role=payload.role,
        avatar=avatar,
        status="free" if payload.role in ("waiter", "chef") else None,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"user": user, "app_password": None if str(payload.role) == "admin" else raw_password}


@router.get("/{user_id}", response_model=schemas.UserOut)
def get_user(
    user_id: int,
    db: Session = Depends(get_db),
    _: models.User = Depends(require_admin),
):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/{user_id}", response_model=schemas.UserOut)
def update_user(
    user_id: int,
    payload: schemas.UserUpdate,
    db: Session = Depends(get_db),
    _: models.User = Depends(require_admin),
):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    for field, value in payload.model_dump(exclude_none=True).items():
        setattr(user, field, value)
    db.commit()
    db.refresh(user)
    return user


@router.post("/{user_id}/reset-password")
def reset_password(
    user_id: int,
    new_password: str,
    db: Session = Depends(get_db),
    _: models.User = Depends(require_admin),
):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.hashed_password = hash_password(new_password)
    db.commit()
    return {"message": "Password reset successfully"}


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    _: models.User = Depends(require_admin),
):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.role == "admin":
        raise HTTPException(status_code=400, detail="Cannot delete admin user")
    db.delete(user)
    db.commit()


@router.get("/staff/chefs", response_model=List[schemas.UserOut])
def list_chefs(db: Session = Depends(get_db), _: models.User = Depends(get_current_user)):
    return db.query(models.User).filter(models.User.role == "chef", models.User.active == True).all()


@router.put("/me/status", response_model=schemas.UserOut)
def update_my_status(
    payload: schemas.UserStatusUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    if current_user.role != "chef":
        raise HTTPException(status_code=403, detail="Only chefs can change break status")

    next_status = (payload.status or "").strip().lower()
    if next_status not in ("free", "break"):
        raise HTTPException(status_code=400, detail="Invalid status. Allowed: free, break")

    if next_status == "break":
        active = db.query(models.Order).filter(
            models.Order.chef_id == current_user.id,
            models.Order.status == "preparing",
        ).count()
        if active > 0:
            raise HTTPException(status_code=400, detail="Cannot go on break while preparing an order")

    current_user.status = next_status
    db.commit()
    db.refresh(current_user)
    return current_user


@router.put("/me/account", response_model=schemas.UserOut)
def update_my_account(
    payload: schemas.AdminAccountUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admins can update admin account details")

    changed = False

    if payload.email and str(payload.email).strip() and str(payload.email) != (current_user.email or ""):
        existing = db.query(models.User).filter(models.User.email == str(payload.email)).first()
        if existing and existing.id != current_user.id:
            raise HTTPException(status_code=400, detail="Email already exists")
        current_user.email = str(payload.email)
        changed = True

    if payload.new_password is not None:
        if not verify_password(payload.current_password or "", current_user.hashed_password):
            raise HTTPException(status_code=400, detail="Current password is incorrect")
        current_user.hashed_password = hash_password(payload.new_password)
        changed = True

    if not changed:
        raise HTTPException(status_code=400, detail="No changes to update")

    db.commit()
    db.refresh(current_user)
    return current_user
