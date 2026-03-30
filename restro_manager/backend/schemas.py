from pydantic import BaseModel, Field, field_validator, model_validator, EmailStr
from typing import Optional, List
from datetime import datetime
from enum import Enum


class RoleEnum(str, Enum):
    admin = "admin"
    waiter = "waiter"
    chef = "chef"
    cashier = "cashier"
    housekeeping = "housekeeping"


class TableSizeEnum(str, Enum):
    small = "small"
    medium = "medium"
    queen = "queen"
    king = "king"


class OrderStatusEnum(str, Enum):
    pending = "pending"
    preparing = "preparing"
    ready = "ready"
    billed = "billed"
    paid = "paid"
    cancelled = "cancelled"


class OrderItemStatusEnum(str, Enum):
    pending = "pending"
    preparing = "preparing"
    ready = "ready"
    cancelled = "cancelled"


class PaymentMethodEnum(str, Enum):
    cash = "cash"
    card = "card"
    upi = "upi"
    cash_card = "cash+card"
    cash_upi = "cash+upi"
    upi_card = "upi+card"


# ── Auth ──────────────────────────────────────────
class LoginRequest(BaseModel):
    password: str
    role: RoleEnum
    username: Optional[str] = None
    email: Optional[EmailStr] = None

    @model_validator(mode="after")
    def validate_identifier(self):
        if self.role == RoleEnum.admin:
            identifier = (self.email or "").strip() if self.email else ""
            if identifier == "":
                # allow old clients to send `username` containing the email
                fallback = (self.username or "").strip()
                if "@" in fallback:
                    self.email = fallback
                    return self
                raise ValueError("Email is required for admin login")
        else:
            if not (self.username or "").strip():
                raise ValueError("Username is required")
        return self


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserOut"


# ── Users ─────────────────────────────────────────
class UserCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    username: str = Field(..., min_length=2, max_length=50)
    email: Optional[EmailStr] = None
    password: Optional[str] = Field(default=None, min_length=3)
    role: RoleEnum
    assigned_tables: Optional[str] = None


class UserUpdate(BaseModel):
    name: Optional[str] = None
    active: Optional[bool] = None
    status: Optional[str] = None
    assigned_tables: Optional[str] = None


class UserStatusUpdate(BaseModel):
    status: str


class AdminAccountUpdate(BaseModel):
    email: Optional[EmailStr] = None
    current_password: Optional[str] = None
    new_password: Optional[str] = Field(default=None, min_length=3)

    @model_validator(mode="after")
    def validate_password_change(self):
        if self.new_password is not None and not (self.current_password or "").strip():
            raise ValueError("Current password is required to change password")
        return self


class UserOut(BaseModel):
    id: int
    name: str
    username: str
    email: Optional[str] = None
    role: RoleEnum
    active: bool
    status: Optional[str]
    avatar: Optional[str]
    assigned_tables: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


# ── Menu ──────────────────────────────────────────
class MenuItemCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    category: str = Field(..., min_length=1, max_length=50)
    price: float = Field(..., gt=0)
    description: Optional[str] = ""
    is_veg: Optional[bool] = True


class MenuItemUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    price: Optional[float] = None
    description: Optional[str] = None
    is_veg: Optional[bool] = None
    active: Optional[bool] = None


class MenuItemOut(BaseModel):
    id: int
    name: str
    category: str
    price: float
    description: str
    is_veg: bool
    active: bool

    class Config:
        from_attributes = True


# ── Orders ────────────────────────────────────────
class OrderItemCreate(BaseModel):
    menu_item_id: int
    quantity: int = Field(..., ge=1)


class OrderCreate(BaseModel):
    table_no: int = Field(..., ge=1)
    items: List[OrderItemCreate]
    note: Optional[str] = ""


class OrderItemOut(BaseModel):
    id: int
    menu_item_id: int
    name: str
    price: float
    quantity: int
    status: OrderItemStatusEnum = OrderItemStatusEnum.pending
    chef_id: Optional[int] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    chef: Optional[UserOut] = None

    class Config:
        from_attributes = True


class BillOut(BaseModel):
    id: int
    subtotal: float
    discount_pct: float
    discount_amt: float
    service_charge: float
    cgst: float
    sgst: float
    grand_total: float
    payment_method: PaymentMethodEnum
    bill_no: str
    generated_at: datetime

    class Config:
        from_attributes = True


class OrderOut(BaseModel):
    id: int
    table_no: int
    waiter_id: int
    chef_id: Optional[int]
    status: OrderStatusEnum
    subtotal: float
    note: str
    sent_to_cashier: Optional[bool] = False
    created_at: datetime
    started_at: Optional[datetime]
    completed_at: Optional[datetime]
    items: List[OrderItemOut] = []
    bill: Optional[BillOut] = None
    waiter: Optional[UserOut] = None
    chef: Optional[UserOut] = None

    class Config:
        from_attributes = True


class OrderStatusUpdate(BaseModel):
    status: OrderStatusEnum
    chef_id: Optional[int] = None


class OrderAddItems(BaseModel):
    items: List[OrderItemCreate]
    note: Optional[str] = None


class KitchenItemOut(BaseModel):
    id: int  # order_item_id
    order_id: int
    table_no: int
    order_status: OrderStatusEnum
    order_note: str
    order_subtotal: float
    order_created_at: datetime
    menu_item_id: int
    name: str
    price: float
    quantity: int
    status: OrderItemStatusEnum
    chef_id: Optional[int] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    waiter: Optional[UserOut] = None
    chef: Optional[UserOut] = None


class KitchenItemStatusUpdate(BaseModel):
    status: OrderItemStatusEnum


# ── Bills ─────────────────────────────────────────
class BillCreate(BaseModel):
    discount_pct: float = Field(default=0, ge=0, le=100)
    payment_method: PaymentMethodEnum = PaymentMethodEnum.cash


# ── Reservations ──────────────────────────────────
class ReservationCreate(BaseModel):
    guest_name: str = Field(..., min_length=2)
    phone: Optional[str] = ""
    date: str
    time: str
    guests: int = Field(default=2, ge=1, le=50)
    table_no: int = Field(..., ge=1)
    notes: Optional[str] = ""

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value: Optional[str]) -> str:
        text = (value or "").strip()
        if text == "":
            return ""
        if not text.isdigit() or len(text) != 10:
            raise ValueError("Phone must be exactly 10 digits")
        return text


class ReservationOut(BaseModel):
    id: int
    guest_name: str
    phone: str
    date: str
    time: str
    guests: int
    table_no: int
    notes: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


class AttendanceOut(BaseModel):
    id: int
    user_id: int
    clock_in: datetime
    clock_out: Optional[datetime] = None
    user: Optional[UserOut] = None

    class Config:
        from_attributes = True


# ── Tables ───────────────────────────────────────
class TableCreate(BaseModel):
    number: int = Field(..., ge=1)
    capacity: int = Field(..., ge=1)
    size: TableSizeEnum


class TableUpdate(BaseModel):
    capacity: Optional[int] = None
    size: Optional[TableSizeEnum] = None
    is_active: Optional[bool] = None


class TableOut(BaseModel):
    id: int
    number: int
    capacity: int
    size: TableSizeEnum
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class UserCreateResponse(BaseModel):
    user: UserOut
    # Returned only on first creation so admin can share credentials.
    # Never stored in plaintext; only hashed_password is persisted.
    app_password: Optional[str] = None


TokenResponse.model_rebuild()
