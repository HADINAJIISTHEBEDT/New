from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

from app.auth import get_current_user, require_roles
from app.database import get_db
from app.models import Product, StockMovement, StockMovementType, User, UserRole
from app.schemas import PaginatedResponse, StockAdjustment, StockMovementResponse

router = APIRouter(prefix="/inventory", tags=["Inventory"])


def movement_to_response(movement: StockMovement) -> StockMovementResponse:
    return StockMovementResponse(
        id=movement.id,
        product_id=movement.product_id,
        product_name=movement.product.name,
        movement_type=movement.movement_type,
        quantity=movement.quantity,
        previous_stock=movement.previous_stock,
        new_stock=movement.new_stock,
        reference=movement.reference,
        notes=movement.notes,
        created_at=movement.created_at,
    )


@router.get("/movements", response_model=PaginatedResponse[StockMovementResponse])
def list_movements(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    product_id: int | None = None,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    query = db.query(StockMovement).options(joinedload(StockMovement.product))
    if product_id:
        query = query.filter(StockMovement.product_id == product_id)

    total = query.count()
    movements = (
        query.order_by(StockMovement.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return PaginatedResponse(
        items=[movement_to_response(m) for m in movements],
        total=total,
        page=page,
        page_size=page_size,
        pages=max(1, (total + page_size - 1) // page_size),
    )


@router.get("/low-stock")
def low_stock_products(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    products = (
        db.query(Product)
        .filter(Product.is_active.is_(True), Product.stock_quantity <= Product.reorder_level)
        .order_by(Product.stock_quantity)
        .all()
    )
    return [
        {
            "id": p.id,
            "name": p.name,
            "sku": p.sku,
            "stock_quantity": p.stock_quantity,
            "reorder_level": p.reorder_level,
            "category": p.category.name if p.category else None,
        }
        for p in products
    ]


@router.post("/adjust", response_model=StockMovementResponse)
def adjust_stock(
    payload: StockAdjustment,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN, UserRole.MANAGER)),
):
    product = db.query(Product).filter(Product.id == payload.product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    previous = product.stock_quantity
    if payload.movement_type in (StockMovementType.SALE, StockMovementType.DAMAGE):
        new_stock = previous - abs(payload.quantity)
        quantity = -abs(payload.quantity)
    else:
        new_stock = previous + abs(payload.quantity)
        quantity = abs(payload.quantity)

    if new_stock < 0:
        raise HTTPException(status_code=400, detail="Stock cannot go below zero")

    product.stock_quantity = new_stock
    movement = StockMovement(
        product_id=product.id,
        movement_type=payload.movement_type,
        quantity=quantity,
        previous_stock=previous,
        new_stock=new_stock,
        reference=payload.reference,
        notes=payload.notes,
        user_id=current_user.id,
    )
    db.add(movement)
    db.commit()
    db.refresh(movement)
    movement = (
        db.query(StockMovement)
        .options(joinedload(StockMovement.product))
        .filter(StockMovement.id == movement.id)
        .first()
    )
    return movement_to_response(movement)
