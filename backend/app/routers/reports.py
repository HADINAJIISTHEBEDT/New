from datetime import datetime, timedelta

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.auth import get_current_user
from app.database import get_db
from app.models import Product, Sale, SaleItem, User
from app.schemas import DashboardStats
from app.routers.sales import sale_to_response

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("/dashboard", response_model=DashboardStats)
def dashboard_stats(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    today_start = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)

    today_sales_query = db.query(
        func.coalesce(func.sum(Sale.total_amount), 0),
        func.count(Sale.id),
    ).filter(Sale.created_at >= today_start)
    today_sales, today_transactions = today_sales_query.one()

    total_products = db.query(Product).filter(Product.is_active.is_(True)).count()
    low_stock_count = (
        db.query(Product)
        .filter(Product.is_active.is_(True), Product.stock_quantity <= Product.reorder_level)
        .count()
    )
    inventory_value = (
        db.query(func.coalesce(func.sum(Product.cost_price * Product.stock_quantity), 0))
        .filter(Product.is_active.is_(True))
        .scalar()
    )

    weekly_sales = []
    for i in range(6, -1, -1):
        day = today_start - timedelta(days=i)
        next_day = day + timedelta(days=1)
        day_total = (
            db.query(func.coalesce(func.sum(Sale.total_amount), 0))
            .filter(Sale.created_at >= day, Sale.created_at < next_day)
            .scalar()
        )
        weekly_sales.append({"date": day.strftime("%a"), "amount": float(day_total or 0)})

    top_products_raw = (
        db.query(
            Product.name,
            func.sum(SaleItem.quantity).label("qty"),
            func.sum(SaleItem.line_total).label("revenue"),
        )
        .join(SaleItem, SaleItem.product_id == Product.id)
        .join(Sale, Sale.id == SaleItem.sale_id)
        .filter(Sale.created_at >= today_start - timedelta(days=30))
        .group_by(Product.id)
        .order_by(func.sum(SaleItem.quantity).desc())
        .limit(5)
        .all()
    )
    top_products = [
        {"name": name, "quantity": int(qty), "revenue": float(revenue)}
        for name, qty, revenue in top_products_raw
    ]

    recent = (
        db.query(Sale)
        .options(
            joinedload(Sale.items).joinedload(SaleItem.product),
            joinedload(Sale.cashier),
        )
        .order_by(Sale.created_at.desc())
        .limit(5)
        .all()
    )

    return DashboardStats(
        today_sales=float(today_sales or 0),
        today_transactions=int(today_transactions or 0),
        total_products=total_products,
        low_stock_count=low_stock_count,
        inventory_value=float(inventory_value or 0),
        weekly_sales=weekly_sales,
        top_products=top_products,
        recent_sales=[sale_to_response(s) for s in recent],
    )
