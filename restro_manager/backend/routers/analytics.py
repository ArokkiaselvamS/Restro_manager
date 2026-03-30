from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, extract
from datetime import datetime, timedelta, timezone
from database import get_db
import models
from auth import require_admin

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/summary")
def get_summary(db: Session = Depends(get_db), _=Depends(require_admin)):
    today = datetime.now(timezone.utc).date()
    orders = db.query(models.Order).all()
    bills = db.query(models.Bill).all()

    total_revenue = sum(b.grand_total for b in bills
                        if db.query(models.Order).filter(
                            models.Order.id == b.order_id,
                            models.Order.status == "paid"
                        ).first())

    today_orders = [o for o in orders if o.created_at and o.created_at.date() == today]
    today_revenue = sum(
        b.grand_total for o in today_orders
        if o.status == "paid"
        for b in [db.query(models.Bill).filter(models.Bill.order_id == o.id).first()]
        if b
    )

    return {
        "total_orders": len(orders),
        "total_revenue": total_revenue,
        "today_orders": len(today_orders),
        "today_revenue": today_revenue,
        "paid_orders": len([o for o in orders if o.status == "paid"]),
        "pending_orders": len([o for o in orders if o.status == "pending"]),
        "avg_order_value": round(total_revenue / max(len([o for o in orders if o.status == "paid"]), 1), 2),
    }


@router.get("/top-items")
def top_items(limit: int = 10, db: Session = Depends(get_db), _=Depends(require_admin)):
    results = (
        db.query(
            models.OrderItem.name,
            func.sum(models.OrderItem.quantity).label("total_qty"),
            func.sum(models.OrderItem.price * models.OrderItem.quantity).label("total_revenue"),
        )
        .join(models.Order)
        .filter(models.Order.status == "paid")
        .group_by(models.OrderItem.name)
        .order_by(func.sum(models.OrderItem.quantity).desc())
        .limit(limit)
        .all()
    )
    return [{"name": r.name, "qty": int(r.total_qty), "revenue": float(r.total_revenue)} for r in results]


@router.get("/revenue-by-category")
def revenue_by_category(db: Session = Depends(get_db), _=Depends(require_admin)):
    results = (
        db.query(
            models.MenuItem.category,
            func.sum(models.OrderItem.price * models.OrderItem.quantity).label("revenue"),
        )
        .join(models.OrderItem, models.OrderItem.menu_item_id == models.MenuItem.id)
        .join(models.Order, models.Order.id == models.OrderItem.order_id)
        .filter(models.Order.status == "paid")
        .group_by(models.MenuItem.category)
        .order_by(func.sum(models.OrderItem.price * models.OrderItem.quantity).desc())
        .all()
    )
    return [{"category": r.category, "revenue": float(r.revenue)} for r in results]


@router.get("/staff-performance")
def staff_performance(db: Session = Depends(get_db), _=Depends(require_admin)):
    waiters = db.query(models.User).filter(models.User.role == "waiter").all()
    chefs = db.query(models.User).filter(models.User.role == "chef").all()

    waiter_stats = []
    for w in waiters:
        orders = db.query(models.Order).filter(models.Order.waiter_id == w.id).all()
        paid = [o for o in orders if o.status == "paid"]
        revenue = sum(
            b.grand_total
            for o in paid
            for b in [db.query(models.Bill).filter(models.Bill.order_id == o.id).first()]
            if b
        )
        waiter_stats.append({"id": w.id, "name": w.name, "role": "waiter", "total_orders": len(orders), "paid_orders": len(paid), "revenue": revenue})

    chef_stats = []
    for c in chefs:
        orders = db.query(models.Order).filter(models.Order.chef_id == c.id).all()
        items_cooked = sum(
            sum(i.quantity for i in db.query(models.OrderItem).filter(models.OrderItem.order_id == o.id).all())
            for o in orders
        )
        chef_stats.append({"id": c.id, "name": c.name, "role": "chef", "orders_prepared": len(orders), "items_cooked": items_cooked})

    return {"waiters": waiter_stats, "chefs": chef_stats}


@router.get("/payment-breakdown")
def payment_breakdown(db: Session = Depends(get_db), _=Depends(require_admin)):
    bills = (
        db.query(models.Bill, models.Order)
        .join(models.Order)
        .filter(models.Order.status == "paid")
        .all()
    )
    breakdown = {"cash": {"count": 0, "total": 0}, "card": {"count": 0, "total": 0}, "upi": {"count": 0, "total": 0}}
    for bill, _ in bills:
        m = bill.payment_method
        if m in breakdown:
            breakdown[m]["count"] += 1
            breakdown[m]["total"] += bill.grand_total
    return breakdown


@router.get("/hourly-orders")
def hourly_orders(db: Session = Depends(get_db), _=Depends(require_admin)):
    orders = db.query(models.Order).all()
    hourly = {h: 0 for h in range(24)}
    for o in orders:
        if o.created_at:
            hourly[o.created_at.hour] += 1
    return [{"hour": h, "orders": c} for h, c in hourly.items()]
