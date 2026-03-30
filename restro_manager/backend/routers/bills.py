from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from typing import List
from database import get_db
import models, schemas
from auth import get_current_user, require_waiter

router = APIRouter(prefix="/bills", tags=["Bills"])

GST_RATE = 0.05
SERVICE_CHARGE_RATE = 0.10


def _calculate_bill(subtotal: float, discount_pct: float, payment_method: str) -> dict:
    discount_amt = round(subtotal * (discount_pct / 100))
    after_discount = subtotal - discount_amt
    service_charge = round(after_discount * SERVICE_CHARGE_RATE)
    taxable = after_discount + service_charge
    cgst = round(taxable * (GST_RATE / 2))
    sgst = round(taxable * (GST_RATE / 2))
    grand_total = taxable + cgst + sgst
    return {
        "subtotal": subtotal,
        "discount_pct": discount_pct,
        "discount_amt": discount_amt,
        "service_charge": service_charge,
        "cgst": cgst,
        "sgst": sgst,
        "grand_total": grand_total,
        "payment_method": payment_method,
    }


@router.post("/generate/{order_id}", response_model=schemas.BillOut)
def generate_bill(
    order_id: int,
    payload: schemas.BillCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_waiter),
):
    order = (
        db.query(models.Order)
        .options(joinedload(models.Order.items))
        .filter(models.Order.id == order_id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.status != "ready":
        raise HTTPException(status_code=400, detail="Order must be 'ready' before generating a bill")
    if order.bill:
        raise HTTPException(status_code=400, detail="Bill already generated for this order")

    calc = _calculate_bill(order.subtotal, payload.discount_pct, payload.payment_method)

    bill_no = f"BILL-{str(order_id).zfill(4)}"
    bill = models.Bill(
        order_id=order.id,
        bill_no=bill_no,
        **calc,
    )
    db.add(bill)
    order.status = "billed"
    db.commit()
    db.refresh(bill)
    return bill


@router.get("/{order_id}", response_model=schemas.BillOut)
def get_bill(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    bill = db.query(models.Bill).filter(models.Bill.order_id == order_id).first()
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found for this order")
    return bill


@router.get("/", response_model=List[schemas.BillOut])
def list_bills(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_waiter),
):
    return db.query(models.Bill).order_by(models.Bill.generated_at.desc()).all()
