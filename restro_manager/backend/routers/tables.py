from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from database import get_db
import models, schemas
from auth import require_admin, get_current_user

router = APIRouter(prefix="/tables", tags=["Tables Management"])

@router.get("/", response_model=List[schemas.TableOut])
def list_tables(db: Session = Depends(get_db)):
    """List all available tables."""
    return db.query(models.Table).order_by(models.Table.number.asc()).all()

@router.post("/", response_model=schemas.TableOut, status_code=status.HTTP_201_CREATED)
def create_table(
    table: schemas.TableCreate, 
    db: Session = Depends(get_db),
    admin: models.User = Depends(require_admin)
):
    """Add a new table (Admin only)."""
    # Check if table number already exists
    existing = db.query(models.Table).filter(models.Table.number == table.number).first()
    if existing:
        raise HTTPException(
            status_code=400,
            detail=f"Table number {table.number} already exists."
        )
    
    db_table = models.Table(**table.model_dump())
    db.add(db_table)
    db.commit()
    db.refresh(db_table)
    return db_table

@router.put("/{table_id}", response_model=schemas.TableOut)
def update_table(
    table_id: int,
    table_update: schemas.TableUpdate,
    db: Session = Depends(get_db),
    admin: models.User = Depends(require_admin)
):
    """Update table info (Admin only)."""
    db_table = db.query(models.Table).filter(models.Table.id == table_id).first()
    if not db_table:
        raise HTTPException(status_code=404, detail="Table not found")
    
    update_data = table_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_table, key, value)
    
    db.commit()
    db.refresh(db_table)
    return db_table

@router.delete("/{table_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_table(
    table_id: int,
    db: Session = Depends(get_db),
    admin: models.User = Depends(require_admin)
):
    """Remove a table (Admin only)."""
    db_table = db.query(models.Table).filter(models.Table.id == table_id).first()
    if not db_table:
        raise HTTPException(status_code=404, detail="Table not found")
    
    db.delete(db_table)
    db.commit()
    return None
