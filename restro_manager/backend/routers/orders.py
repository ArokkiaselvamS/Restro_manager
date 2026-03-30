from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from datetime import datetime, timezone
from database import get_db
import models, schemas
from auth import get_current_user, require_waiter, require_chef, require_admin

router = APIRouter(prefix="/orders", tags=["Orders"])


def _load_order(db: Session, order_id: int) -> models.Order:
    order = (
        db.query(models.Order)
        .options(
            joinedload(models.Order.items),
            joinedload(models.Order.bill),
            joinedload(models.Order.waiter),
            joinedload(models.Order.chef),
        )
        .filter(models.Order.id == order_id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order


@router.get("/", response_model=List[schemas.OrderOut])
def list_all_orders(
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    query = db.query(models.Order).options(
        joinedload(models.Order.items),
        joinedload(models.Order.bill),
        joinedload(models.Order.waiter),
        joinedload(models.Order.chef),
    )

    if current_user.role == "admin":
        if status:
            query = query.filter(models.Order.status == status)
        return query.order_by(models.Order.created_at.desc()).all()

    if current_user.role == "chef":
        # Chef UI needs:
        # - all orders in 'preparing'/'ready' to power kitchen board widgets
        # - personal history when status is not provided
        if status:
            if status not in ("preparing", "ready"):
                raise HTTPException(status_code=403, detail="Chefs can only list 'preparing' or 'ready' orders")
            query = query.filter(models.Order.status == status)
        else:
            query = query.filter(models.Order.chef_id == current_user.id)
        return query.order_by(models.Order.created_at.desc()).all()

    raise HTTPException(status_code=403, detail="Not allowed to list orders")


@router.get("/my", response_model=List[schemas.OrderOut])
def my_orders(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_waiter),
):
    return (
        db.query(models.Order)
        .options(joinedload(models.Order.items), joinedload(models.Order.bill))
        .filter(models.Order.waiter_id == current_user.id)
        .order_by(models.Order.created_at.desc())
        .all()
    )


@router.get("/ready", response_model=List[schemas.OrderOut])
def ready_orders(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    return (
        db.query(models.Order)
        .options(joinedload(models.Order.items), joinedload(models.Order.waiter))
        .filter(models.Order.status == "ready")
        .order_by(models.Order.created_at)
        .all()
    )


@router.get("/pending", response_model=List[schemas.OrderOut])
def pending_orders(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_chef),
):
    return (
        db.query(models.Order)
        .options(joinedload(models.Order.items), joinedload(models.Order.waiter))
        .filter(models.Order.status == "pending")
        .order_by(models.Order.created_at)
        .all()
    )


@router.get("/{order_id}", response_model=schemas.OrderOut)
def get_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    return _load_order(db, order_id)


@router.post("/", response_model=schemas.OrderOut, status_code=status.HTTP_201_CREATED)
def create_order(
    payload: schemas.OrderCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_waiter),
):
    if not payload.items:
        raise HTTPException(status_code=400, detail="Order must have at least one item")

    order = models.Order(
        table_no=payload.table_no,
        waiter_id=current_user.id,
        note=payload.note or "",
        status="pending",
    )
    db.add(order)
    db.flush()

    subtotal = 0.0
    for item_data in payload.items:
        menu_item = db.query(models.MenuItem).filter(
            models.MenuItem.id == item_data.menu_item_id,
            models.MenuItem.active == True
        ).first()
        if not menu_item:
            raise HTTPException(status_code=404, detail=f"Menu item {item_data.menu_item_id} not found")

        order_item = models.OrderItem(
            order_id=order.id,
            menu_item_id=menu_item.id,
            name=menu_item.name,
            price=menu_item.price,
            quantity=item_data.quantity,
        )
        db.add(order_item)
        subtotal += menu_item.price * item_data.quantity

    order.subtotal = subtotal

    # Mark waiter as busy
    current_user.status = "busy"
    db.commit()
    db.refresh(order)
    return _load_order(db, order.id)


@router.put("/{order_id}/status", response_model=schemas.OrderOut)
def update_order_status(
    order_id: int,
    payload: schemas.OrderStatusUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    order = _load_order(db, order_id)

    # Role-based status transition checks
    allowed = {
        "chef": ["preparing", "ready"],
        "waiter": ["cancelled"],
        "admin": list(schemas.OrderStatusEnum),
    }
    allowed_statuses = allowed.get(current_user.role, [])

    if current_user.role != "admin" and payload.status not in allowed_statuses:
        raise HTTPException(status_code=403, detail=f"Role '{current_user.role}' cannot set status '{payload.status}'")

    old_status = order.status
    order.status = payload.status

    if payload.status == "preparing":
        if order.chef_id and order.chef_id != current_user.id:
            raise HTTPException(status_code=400, detail="Order already assigned to another chef")
        order.chef_id = current_user.id
        order.started_at = datetime.now(timezone.utc)
        current_user.status = "preparing"

    elif payload.status == "ready":
        order.completed_at = datetime.now(timezone.utc)
        order.sent_to_cashier = False
        if order.chef_id:
            chef = db.query(models.User).filter(models.User.id == order.chef_id).first()
            if chef:
                chef.status = "free"

    db.commit()
    return _load_order(db, order_id)


@router.post("/{order_id}/items", response_model=schemas.OrderOut)
def add_items_to_order(
    order_id: int,
    payload: schemas.OrderAddItems,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    order = _load_order(db, order_id)

    if current_user.role not in ("waiter", "admin"):
        raise HTTPException(status_code=403, detail="Only waiter can edit an order")
    if current_user.role == "waiter" and order.waiter_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only edit your own orders")

    if order.status not in ("pending", "preparing"):
        raise HTTPException(status_code=400, detail="Can only add items while order is pending or preparing")

    if not payload.items:
        raise HTTPException(status_code=400, detail="No items provided")

    subtotal_add = 0.0
    for item_data in payload.items:
        menu_item = db.query(models.MenuItem).filter(
            models.MenuItem.id == item_data.menu_item_id,
            models.MenuItem.active == True
        ).first()
        if not menu_item:
            raise HTTPException(status_code=404, detail=f"Menu item {item_data.menu_item_id} not found")

        order_item = models.OrderItem(
            order_id=order.id,
            menu_item_id=menu_item.id,
            name=menu_item.name,
            price=menu_item.price,
            quantity=item_data.quantity,
        )
        db.add(order_item)
        subtotal_add += menu_item.price * item_data.quantity

    order.subtotal = (order.subtotal or 0) + subtotal_add
    if payload.note is not None:
        order.note = payload.note

    db.commit()
    return _load_order(db, order_id)


@router.put("/{order_id}/send-to-cashier", response_model=schemas.OrderOut)
def send_to_cashier(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    order = _load_order(db, order_id)

    if current_user.role not in ("waiter", "admin"):
        raise HTTPException(status_code=403, detail="Only waiter can send to cashier")
    if current_user.role == "waiter" and order.waiter_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only send your own orders to cashier")

    if order.status != "ready":
        raise HTTPException(status_code=400, detail="Order must be ready before sending to cashier")

    order.sent_to_cashier = True
    db.commit()
    return _load_order(db, order_id)


@router.put("/{order_id}/paid", response_model=schemas.OrderOut)
def mark_paid(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_waiter),
):
    order = _load_order(db, order_id)
    if order.status != "billed":
        raise HTTPException(status_code=400, detail="Order must be billed before marking as paid")
    if order.waiter_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="You can only mark your own orders as paid")

    order.status = "paid"

    # Check if waiter has any other active orders
    active_orders = db.query(models.Order).filter(
        models.Order.waiter_id == current_user.id,
        models.Order.status.in_(["pending", "preparing", "ready", "billed"]),
        models.Order.id != order_id,
    ).count()

    if active_orders == 0:
        current_user.status = "free"

    db.commit()
    return _load_order(db, order_id)
