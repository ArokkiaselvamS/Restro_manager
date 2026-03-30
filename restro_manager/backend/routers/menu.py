from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from database import get_db
import models, schemas
from auth import require_admin, get_current_user

router = APIRouter(prefix="/menu", tags=["Menu"])


@router.get("/", response_model=List[schemas.MenuItemOut])
def list_menu(
    category: Optional[str] = None,
    active_only: bool = True,
    db: Session = Depends(get_db),
    _: models.User = Depends(get_current_user),
):
    query = db.query(models.MenuItem)
    if active_only:
        query = query.filter(models.MenuItem.active == True)
    if category:
        query = query.filter(models.MenuItem.category == category)
    return query.order_by(models.MenuItem.category, models.MenuItem.name).all()


@router.get("/categories")
def list_categories(
    db: Session = Depends(get_db),
    _: models.User = Depends(get_current_user),
):
    items = db.query(models.MenuItem.category).distinct().all()
    return [i[0] for i in items]


@router.get("/{item_id}", response_model=schemas.MenuItemOut)
def get_item(
    item_id: int,
    db: Session = Depends(get_db),
    _: models.User = Depends(get_current_user),
):
    item = db.query(models.MenuItem).filter(models.MenuItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Menu item not found")
    return item


@router.post("/", response_model=schemas.MenuItemOut, status_code=status.HTTP_201_CREATED)
def create_item(
    payload: schemas.MenuItemCreate,
    db: Session = Depends(get_db),
    _: models.User = Depends(require_admin),
):
    item = models.MenuItem(**payload.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.put("/{item_id}", response_model=schemas.MenuItemOut)
def update_item(
    item_id: int,
    payload: schemas.MenuItemUpdate,
    db: Session = Depends(get_db),
    _: models.User = Depends(require_admin),
):
    item = db.query(models.MenuItem).filter(models.MenuItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Menu item not found")
    for field, value in payload.model_dump(exclude_none=True).items():
        setattr(item, field, value)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_item(
    item_id: int,
    db: Session = Depends(get_db),
    _: models.User = Depends(require_admin),
):
    item = db.query(models.MenuItem).filter(models.MenuItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Menu item not found")
    db.delete(item)
    db.commit()
