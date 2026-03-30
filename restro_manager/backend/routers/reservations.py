from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from database import get_db
import models, schemas
from auth import require_admin, get_current_user

router = APIRouter(prefix="/reservations", tags=["Reservations"])


@router.get("/", response_model=List[schemas.ReservationOut])
def list_reservations(
    db: Session = Depends(get_db),
    _: models.User = Depends(require_admin),
):
    return db.query(models.Reservation).order_by(models.Reservation.date, models.Reservation.time).all()


@router.post("/", response_model=schemas.ReservationOut, status_code=status.HTTP_201_CREATED)
def create_reservation(
    payload: schemas.ReservationCreate,
    db: Session = Depends(get_db),
    _: models.User = Depends(require_admin),
):
    reservation = models.Reservation(**payload.model_dump())
    db.add(reservation)
    db.commit()
    db.refresh(reservation)
    return reservation


@router.put("/{res_id}/cancel", response_model=schemas.ReservationOut)
def cancel_reservation(
    res_id: int,
    db: Session = Depends(get_db),
    _: models.User = Depends(require_admin),
):
    res = db.query(models.Reservation).filter(models.Reservation.id == res_id).first()
    if not res:
        raise HTTPException(status_code=404, detail="Reservation not found")
    res.status = "cancelled"
    db.commit()
    db.refresh(res)
    return res


@router.delete("/{res_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_reservation(
    res_id: int,
    db: Session = Depends(get_db),
    _: models.User = Depends(require_admin),
):
    res = db.query(models.Reservation).filter(models.Reservation.id == res_id).first()
    if not res:
        raise HTTPException(status_code=404, detail="Reservation not found")
    db.delete(res)
    db.commit()
