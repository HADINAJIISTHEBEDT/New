from datetime import datetime
from typing import Generic, TypeVar

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models import PaymentMethod, StockMovementType, UserRole

T = TypeVar("T")


class PaginatedResponse(BaseModel, Generic[T]):
    items: list[T]
    total: int
    page: int
    page_size: int
    pages: int


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class LoginRequest(BaseModel):
    username: str
    password: str


class UserBase(BaseModel):
    username: str
    email: EmailStr
    full_name: str
    role: UserRole = UserRole.CASHIER
    is_active: bool = True


class UserCreate(UserBase):
    password: str = Field(min_length=6)


class UserUpdate(BaseModel):
    email: EmailStr | None = None
    full_name: str | None = None
    role: UserRole | None = None
    is_active: bool | None = None
    password: str | None = Field(default=None, min_length=6)


class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime


class CategoryBase(BaseModel):
    name: str
    description: str | None = None


class CategoryCreate(CategoryBase):
    pass


class CategoryUpdate(BaseModel):
    name: str | None = None
    description: str | None = None


class CategoryResponse(CategoryBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    product_count: int = 0


class SupplierBase(BaseModel):
    name: str
    contact_person: str | None = None
    phone: str | None = None
    email: EmailStr | None = None
    address: str | None = None


class SupplierCreate(SupplierBase):
    pass


class SupplierUpdate(BaseModel):
    name: str | None = None
    contact_person: str | None = None
    phone: str | None = None
    email: EmailStr | None = None
    address: str | None = None


class SupplierResponse(SupplierBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime


class ProductBase(BaseModel):
    sku: str
    barcode: str | None = None
    name: str
    description: str | None = None
    category_id: int | None = None
    supplier_id: int | None = None
    cost_price: float = Field(ge=0)
    selling_price: float = Field(ge=0)
    stock_quantity: int = Field(ge=0, default=0)
    reorder_level: int = Field(ge=0, default=10)
    unit: str = "pcs"
    is_active: bool = True


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    sku: str | None = None
    barcode: str | None = None
    name: str | None = None
    description: str | None = None
    category_id: int | None = None
    supplier_id: int | None = None
    cost_price: float | None = Field(default=None, ge=0)
    selling_price: float | None = Field(default=None, ge=0)
    stock_quantity: int | None = Field(default=None, ge=0)
    reorder_level: int | None = Field(default=None, ge=0)
    unit: str | None = None
    is_active: bool | None = None


class ProductResponse(ProductBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    updated_at: datetime
    category_name: str | None = None
    supplier_name: str | None = None


class SaleItemCreate(BaseModel):
    product_id: int
    quantity: int = Field(gt=0)
    discount: float = Field(ge=0, default=0)


class SaleCreate(BaseModel):
    items: list[SaleItemCreate]
    discount_amount: float = Field(ge=0, default=0)
    payment_method: PaymentMethod
    amount_paid: float = Field(ge=0)
    customer_name: str | None = None
    notes: str | None = None


class SaleItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    product_name: str
    quantity: int
    unit_price: float
    discount: float
    line_total: float


class SaleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    receipt_number: str
    cashier_id: int
    cashier_name: str
    subtotal: float
    tax_amount: float
    discount_amount: float
    total_amount: float
    amount_paid: float
    change_amount: float
    payment_method: PaymentMethod
    customer_name: str | None
    notes: str | None
    created_at: datetime
    items: list[SaleItemResponse]


class StockAdjustment(BaseModel):
    product_id: int
    quantity: int
    movement_type: StockMovementType
    reference: str | None = None
    notes: str | None = None


class StockMovementResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    product_name: str
    movement_type: StockMovementType
    quantity: int
    previous_stock: int
    new_stock: int
    reference: str | None
    notes: str | None
    created_at: datetime


class DashboardStats(BaseModel):
    today_sales: float
    today_transactions: int
    total_products: int
    low_stock_count: int
    inventory_value: float
    weekly_sales: list[dict]
    top_products: list[dict]
    recent_sales: list[SaleResponse]


class SalesReport(BaseModel):
    period: str
    total_sales: float
    total_transactions: int
    total_tax: float
    total_discount: float
    average_transaction: float
    payment_breakdown: dict[str, float]
