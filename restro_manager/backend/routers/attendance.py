from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime
from typing import List
from database import get_db
import models, schemas
from auth import get_current_user, require_admin

router = APIRouter(prefix="/attendance", tags=["Attendance"])


@router.get("/status", response_model=schemas.AttendanceOut)
def get_attendance_status(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    # Find the latest attendance record that hasn't been clocked out
    record = (
        db.query(models.Attendance)
        .filter(models.Attendance.user_id == current_user.id, models.Attendance.clock_out == None)
        .order_by(models.Attendance.clock_in.desc())
        .first()
    )
    if not record:
         raise HTTPException(status_code=404, detail="No active attendance session")
    return record


@router.post("/clock-in", response_model=schemas.AttendanceOut)
def clock_in(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    # Check if already clocked in
    existing = (
        db.query(models.Attendance)
        .filter(models.Attendance.user_id == current_user.id, models.Attendance.clock_out == None)
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="Already clocked in")

    new_record = models.Attendance(user_id=current_user.id, clock_in=datetime.utcnow())
    db.add(new_record)
    db.commit()
    db.refresh(new_record)
    return new_record


@router.post("/clock-out", response_model=schemas.AttendanceOut)
def clock_out(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    record = (
        db.query(models.Attendance)
        .filter(models.Attendance.user_id == current_user.id, models.Attendance.clock_out == None)
        .first()
    )
    if not record:
        raise HTTPException(status_code=400, detail="Not clocked in")

    record.clock_out = datetime.utcnow()
    db.commit()
    db.refresh(record)
    return record


@router.get("/logs", response_model=List[schemas.AttendanceOut])
def get_attendance_logs(
    db: Session = Depends(get_db),
    admin: models.User = Depends(require_admin),
):
    return db.query(models.Attendance).order_by(models.Attendance.clock_in.desc()).all()
