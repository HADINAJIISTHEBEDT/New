from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.auth import get_current_user, require_roles
from app.config import settings
from app.database import get_db
from app.models import PaymentMethod, Product, Sale, SaleItem, StockMovement, StockMovementType, User, UserRole
from app.schemas import PaginatedResponse, SaleCreate, SaleResponse, SalesReport

router = APIRouter(prefix="/sales", tags=["Sales"])


def generate_receipt_number(db: Session) -> str:
    today = datetime.now().strftime("%Y%m%d")
    count = (
        db.query(Sale)
        .filter(Sale.receipt_number.like(f"RCP-{today}-%"))
        .count()
    )
    return f"RCP-{today}-{count + 1:04d}"


def sale_to_response(sale: Sale) -> SaleResponse:
    return SaleResponse(
        id=sale.id,
        receipt_number=sale.receipt_number,
        cashier_id=sale.cashier_id,
        cashier_name=sale.cashier.full_name,
        subtotal=sale.subtotal,
        tax_amount=sale.tax_amount,
        discount_amount=sale.discount_amount,
        total_amount=sale.total_amount,
        amount_paid=sale.amount_paid,
        change_amount=sale.change_amount,
        payment_method=sale.payment_method,
        customer_name=sale.customer_name,
        notes=sale.notes,
        created_at=sale.created_at,
        items=[
            {
                "id": item.id,
                "product_id": item.product_id,
                "product_name": item.product.name,
                "quantity": item.quantity,
                "unit_price": item.unit_price,
                "discount": item.discount,
                "line_total": item.line_total,
            }
            for item in sale.items
        ],
    )


@router.get("", response_model=PaginatedResponse[SaleResponse])
def list_sales(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    start_date: datetime | None = None,
    end_date: datetime | None = None,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    query = db.query(Sale).options(
        joinedload(Sale.items).joinedload(SaleItem.product),
        joinedload(Sale.cashier),
    )
    if start_date:
        query = query.filter(Sale.created_at >= start_date)
    if end_date:
        query = query.filter(Sale.created_at <= end_date)

    total = query.count()
    sales = (
        query.order_by(Sale.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return PaginatedResponse(
        items=[sale_to_response(s) for s in sales],
        total=total,
        page=page,
        page_size=page_size,
        pages=max(1, (total + page_size - 1) // page_size),
    )


@router.get("/{sale_id}", response_model=SaleResponse)
def get_sale(
    sale_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    sale = (
        db.query(Sale)
        .options(
            joinedload(Sale.items).joinedload(SaleItem.product),
            joinedload(Sale.cashier),
        )
        .filter(Sale.id == sale_id)
        .first()
    )
    if not sale:
        raise HTTPException(status_code=404, detail="Sale not found")
    return sale_to_response(sale)


@router.post("", response_model=SaleResponse, status_code=status.HTTP_201_CREATED)
def create_sale(
    payload: SaleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.CASHIER)),
):
    if not payload.items:
        raise HTTPException(status_code=400, detail="Sale must have at least one item")

    subtotal = 0.0
    sale_items: list[SaleItem] = []
    stock_updates: list[tuple[Product, int]] = []

    for item_data in payload.items:
        product = db.query(Product).filter(Product.id == item_data.product_id).first()
        if not product or not product.is_active:
            raise HTTPException(status_code=400, detail=f"Product {item_data.product_id} not found")
        if product.stock_quantity < item_data.quantity:
            raise HTTPException(
                status_code=400,
                detail=f"Insufficient stock for {product.name}. Available: {product.stock_quantity}",
            )

        line_total = (product.selling_price * item_data.quantity) - item_data.discount
        subtotal += line_total
        sale_items.append(
            SaleItem(
                product_id=product.id,
                quantity=item_data.quantity,
                unit_price=product.selling_price,
                discount=item_data.discount,
                line_total=line_total,
            )
        )
        stock_updates.append((product, item_data.quantity))

    taxable = max(subtotal - payload.discount_amount, 0)
    tax_amount = round(taxable * settings.tax_rate, 2)
    total_amount = round(taxable + tax_amount, 2)

    if payload.amount_paid < total_amount:
        raise HTTPException(status_code=400, detail="Amount paid is less than total")

    sale = Sale(
        receipt_number=generate_receipt_number(db),
        cashier_id=current_user.id,
        subtotal=round(subtotal, 2),
        tax_amount=tax_amount,
        discount_amount=payload.discount_amount,
        total_amount=total_amount,
        amount_paid=payload.amount_paid,
        change_amount=round(payload.amount_paid - total_amount, 2),
        payment_method=payload.payment_method,
        customer_name=payload.customer_name,
        notes=payload.notes,
        items=sale_items,
    )
    db.add(sale)
    db.flush()

    for product, qty in stock_updates:
        previous = product.stock_quantity
        product.stock_quantity -= qty
        db.add(
            StockMovement(
                product_id=product.id,
                movement_type=StockMovementType.SALE,
                quantity=-qty,
                previous_stock=previous,
                new_stock=product.stock_quantity,
                reference=sale.receipt_number,
                user_id=current_user.id,
            )
        )

    db.commit()
    db.refresh(sale)
    sale = (
        db.query(Sale)
        .options(
            joinedload(Sale.items).joinedload(SaleItem.product),
            joinedload(Sale.cashier),
        )
        .filter(Sale.id == sale.id)
        .first()
    )
    return sale_to_response(sale)


@router.get("/reports/summary", response_model=SalesReport)
def sales_report(
    days: int = Query(7, ge=1, le=365),
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.ADMIN, UserRole.MANAGER)),
):
    start = datetime.now() - timedelta(days=days)
    sales = db.query(Sale).filter(Sale.created_at >= start).all()

    payment_breakdown: dict[str, float] = {m.value: 0.0 for m in PaymentMethod}
    total_sales = 0.0
    total_tax = 0.0
    total_discount = 0.0

    for sale in sales:
        total_sales += sale.total_amount
        total_tax += sale.tax_amount
        total_discount += sale.discount_amount
        payment_breakdown[sale.payment_method.value] += sale.total_amount

    count = len(sales)
    return SalesReport(
        period=f"Last {days} days",
        total_sales=round(total_sales, 2),
        total_transactions=count,
        total_tax=round(total_tax, 2),
        total_discount=round(total_discount, 2),
        average_transaction=round(total_sales / count, 2) if count else 0,
        payment_breakdown=payment_breakdown,
    )
