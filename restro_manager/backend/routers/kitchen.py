"""
Kitchen Router — per-item preparation by individual chefs.

Flow:
  1. Waiter places order  →  each OrderItem lands in the kitchen queue with status=pending
  2. Any free chef hits GET /kitchen/queue  →  sees all pending / preparing items
  3. Chef calls PUT /kitchen/{item_id}/claim  →  claims the item (status=preparing, chef_id set)
  4. Chef calls PUT /kitchen/{item_id}/ready  →  marks item ready
  5. When ALL items of an order are ready  →  the Order status auto-flips to "ready"
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from typing import List
from datetime import datetime
from database import get_db
import models, schemas
from auth import get_current_user, require_chef

router = APIRouter(prefix="/kitchen", tags=["Kitchen"])


def _build_kitchen_item(item: models.OrderItem) -> dict:
    order = item.order
    return {
        "id": item.id,
        "order_id": item.order_id,
        "table_no": order.table_no if order else 0,
        "order_status": order.status if order else "pending",
        "order_note": order.note if order else "",
        "order_subtotal": order.subtotal if order else 0,
        "order_created_at": order.created_at if order else datetime.now(timezone.utc),
        "menu_item_id": item.menu_item_id,
        "name": item.name,
        "price": item.price,
        "quantity": item.quantity,
        "status": item.status,
        "chef_id": item.chef_id,
        "started_at": item.started_at,
        "completed_at": item.completed_at,
        "waiter": order.waiter if order else None,
        "chef": item.chef,
    }


def _load_item(db: Session, item_id: int) -> models.OrderItem:
    item = (
        db.query(models.OrderItem)
        .options(
            joinedload(models.OrderItem.order).joinedload(models.Order.waiter),
            joinedload(models.OrderItem.order).joinedload(models.Order.items),
            joinedload(models.OrderItem.chef),
        )
        .filter(models.OrderItem.id == item_id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Order item not found")
    return item


@router.get("/queue", response_model=List[schemas.KitchenItemOut])
def get_kitchen_queue(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """
    Returns all active order items (pending or preparing).
    Chefs see all items; a chef can only claim items not yet assigned.
    """
    items = (
        db.query(models.OrderItem)
        .options(
            joinedload(models.OrderItem.order).joinedload(models.Order.waiter),
            joinedload(models.OrderItem.order).joinedload(models.Order.items),
            joinedload(models.OrderItem.chef),
        )
        .filter(models.OrderItem.status.in_(["pending", "preparing"]))
        .order_by(models.OrderItem.id.asc())
        .all()
    )
    return [_build_kitchen_item(i) for i in items]


@router.get("/myitems", response_model=List[schemas.KitchenItemOut])
def my_kitchen_items(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_chef),
):
    """Items currently claimed / being prepared by this chef."""
    items = (
        db.query(models.OrderItem)
        .options(
            joinedload(models.OrderItem.order).joinedload(models.Order.waiter),
            joinedload(models.OrderItem.order).joinedload(models.Order.items),
            joinedload(models.OrderItem.chef),
        )
        .filter(
            models.OrderItem.chef_id == current_user.id,
            models.OrderItem.status == "preparing",
        )
        .all()
    )
    return [_build_kitchen_item(i) for i in items]


@router.put("/{item_id}/claim", response_model=schemas.KitchenItemOut)
def claim_item(
    item_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_chef),
):
    """
    A free chef claims a pending item.
    - Sets item status → preparing, sets chef_id
    - If this is the first item being prepared in the order, order status → preparing
    """
    item = _load_item(db, item_id)

    if item.status != "pending":
        raise HTTPException(
            status_code=400,
            detail=f"Item is already '{item.status}' — cannot claim it"
        )
    if item.chef_id and item.chef_id != current_user.id:
        raise HTTPException(status_code=400, detail="Item already claimed by another chef")

    # Claim the item
    item.status = models.OrderItemStatusEnum.preparing
    item.chef_id = current_user.id
    item.started_at = datetime.utcnow()

    # Mark chef as busy (preparing)
    current_user.status = "preparing"

    # If the parent order is still pending, bump it to preparing
    order = item.order
    if order and order.status == models.OrderStatusEnum.pending:
        order.status = models.OrderStatusEnum.preparing
        order.started_at = datetime.utcnow()
        if not order.chef_id:
            order.chef_id = current_user.id  # set first chef as responsible

    db.commit()
    db.refresh(item)
    return _build_kitchen_item(_load_item(db, item_id))


@router.put("/{item_id}/ready", response_model=schemas.KitchenItemOut)
def mark_item_ready(
    item_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_chef),
):
    """
    Chef marks their item as ready.
    - Sets item status → ready, sets completed_at
    - If ALL items in the order are now ready → order status → ready
    - Frees the chef status if they have no more preparing items
    """
    item = _load_item(db, item_id)

    if item.status != "preparing":
        raise HTTPException(
            status_code=400,
            detail=f"Item status is '{item.status}' — only 'preparing' items can be marked ready"
        )
    if item.chef_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only mark your own items as ready")

    item.status = models.OrderItemStatusEnum.ready
    item.completed_at = datetime.utcnow()

    # Check if all sibling items are now ready / cancelled
    order = item.order
    if order:
        all_done = all(
            i.status in (models.OrderItemStatusEnum.ready, models.OrderItemStatusEnum.cancelled)
            for i in order.items
        )
        if all_done:
            order.status = models.OrderStatusEnum.ready
            order.completed_at = datetime.utcnow()

    # Free chef if they have no more preparing items
    remaining = (
        db.query(models.OrderItem)
        .filter(
            models.OrderItem.chef_id == current_user.id,
            models.OrderItem.status == models.OrderItemStatusEnum.preparing,
            models.OrderItem.id != item_id,
        )
        .count()
    )
    if remaining == 0:
        current_user.status = "free"

    db.commit()
    db.refresh(item)
    return _build_kitchen_item(_load_item(db, item_id))


@router.get("/completed", response_model=List[schemas.KitchenItemOut])
def completed_items(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_chef),
):
    """Recently completed items for this chef's history view."""
    items = (
        db.query(models.OrderItem)
        .options(
            joinedload(models.OrderItem.order).joinedload(models.Order.waiter),
            joinedload(models.OrderItem.order).joinedload(models.Order.items),
            joinedload(models.OrderItem.chef),
        )
        .filter(
            models.OrderItem.chef_id == current_user.id,
            models.OrderItem.status == "ready",
        )
        .order_by(models.OrderItem.completed_at.desc())
        .limit(50)
        .all()
    )
    return [_build_kitchen_item(i) for i in items]
