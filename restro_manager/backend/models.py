from sqlalchemy import Column, Integer, String, Float, Boolean, ForeignKey, DateTime, Text, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base
import enum


class RoleEnum(str, enum.Enum):
    admin = "admin"
    waiter = "waiter"
    chef = "chef"
    cashier = "cashier"
    housekeeping = "housekeeping"


class TableSizeEnum(str, enum.Enum):
    small = "small"   # 2 pax
    medium = "medium" # 4 pax
    queen = "queen"   # 6 pax
    king = "king"     # 8 pax


class OrderStatusEnum(str, enum.Enum):
    pending = "pending"
    preparing = "preparing"
    ready = "ready"
    billed = "billed"
    paid = "paid"
    cancelled = "cancelled"


class OrderItemStatusEnum(str, enum.Enum):
    pending = "pending"
    preparing = "preparing"
    ready = "ready"
    cancelled = "cancelled"


class PaymentMethodEnum(str, enum.Enum):
    cash = "cash"
    card = "card"
    upi = "upi"
    cash_card = "cash+card"
    cash_upi = "cash+upi"
    upi_card = "upi+card"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    username = Column(String(50), unique=True, index=True, nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=True)
    hashed_password = Column(String(200), nullable=False)
    role = Column(Enum(RoleEnum), nullable=False)
    active = Column(Boolean, default=True)
    assigned_tables = Column(String(100), nullable=True)  # e.g. "1,2"
    status = Column(String(20), default="free")   # free | busy | preparing
    avatar = Column(String(5), default="U")
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    orders_as_waiter = relationship("Order", foreign_keys="Order.waiter_id", back_populates="waiter")
    orders_as_chef = relationship("Order", foreign_keys="Order.chef_id", back_populates="chef")
    order_items_as_chef = relationship("OrderItem", foreign_keys="OrderItem.chef_id", back_populates="chef")


class MenuItem(Base):
    __tablename__ = "menu_items"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    category = Column(String(50), nullable=False)
    price = Column(Float, nullable=False)
    description = Column(String(255), default="")
    is_veg = Column(Boolean, default=True)
    active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    order_items = relationship("OrderItem", back_populates="menu_item")


class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    table_no = Column(Integer, nullable=False)
    waiter_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    chef_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    status = Column(Enum(OrderStatusEnum), default=OrderStatusEnum.pending)
    subtotal = Column(Float, default=0)
    note = Column(String(500), default="")
    sent_to_cashier = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    started_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    waiter = relationship("User", foreign_keys=[waiter_id], back_populates="orders_as_waiter")
    chef = relationship("User", foreign_keys=[chef_id], back_populates="orders_as_chef")
    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")
    bill = relationship("Bill", back_populates="order", uselist=False, cascade="all, delete-orphan")


class OrderItem(Base):
    __tablename__ = "order_items"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=False)
    menu_item_id = Column(Integer, ForeignKey("menu_items.id"), nullable=False)
    name = Column(String(100), nullable=False)   # snapshot at time of order
    price = Column(Float, nullable=False)         # snapshot at time of order
    quantity = Column(Integer, nullable=False, default=1)
    status = Column(Enum(OrderItemStatusEnum), default=OrderItemStatusEnum.pending, nullable=False)
    chef_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    started_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    order = relationship("Order", back_populates="items")
    menu_item = relationship("MenuItem", back_populates="order_items")
    chef = relationship("User", foreign_keys=[chef_id], back_populates="order_items_as_chef")


class Bill(Base):
    __tablename__ = "bills"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), unique=True, nullable=False)
    subtotal = Column(Float, nullable=False)
    discount_pct = Column(Float, default=0)
    discount_amt = Column(Float, default=0)
    service_charge = Column(Float, default=0)
    cgst = Column(Float, default=0)
    sgst = Column(Float, default=0)
    grand_total = Column(Float, nullable=False)
    payment_method = Column(Enum(PaymentMethodEnum), default=PaymentMethodEnum.cash)
    bill_no = Column(String(20), unique=True, nullable=False)
    generated_at = Column(DateTime(timezone=True), server_default=func.now())

    order = relationship("Order", back_populates="bill")


class Reservation(Base):
    __tablename__ = "reservations"

    id = Column(Integer, primary_key=True, index=True)
    guest_name = Column(String(100), nullable=False)
    phone = Column(String(20), default="")
    date = Column(String(20), nullable=False)
    time = Column(String(10), nullable=False)
    guests = Column(Integer, default=2)
    table_no = Column(Integer, nullable=False)
    notes = Column(String(500), default="")
    status = Column(String(20), default="confirmed")  # confirmed | cancelled
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class Attendance(Base):
    __tablename__ = "attendance"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    clock_in = Column(DateTime(timezone=True), server_default=func.now())
    clock_out = Column(DateTime(timezone=True), nullable=True)

    user = relationship("User")


class Table(Base):
    __tablename__ = "tables"

    id = Column(Integer, primary_key=True, index=True)
    number = Column(Integer, unique=True, nullable=False, index=True)
    capacity = Column(Integer, nullable=False)
    size = Column(Enum(TableSizeEnum), nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
