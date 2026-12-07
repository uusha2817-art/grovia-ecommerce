from typing import List, Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.catalog import Category, Product
from app.schemas.catalog import ProductOut
from app.utils import serialize_product

router = APIRouter(prefix="/api/products", tags=["Products"])


@router.get("", response_model=List[ProductOut])
def list_products(
    q: Optional[str] = Query(None, description="Search by product name or category"),
    category_id: Optional[int] = Query(None, gt=0),
    category_slug: Optional[str] = Query(None),
    min_price: Optional[float] = Query(None, ge=0),
    max_price: Optional[float] = Query(None, ge=0),
    min_discount: Optional[int] = Query(None, ge=0, le=95),
    in_stock: Optional[bool] = Query(None),
    featured: Optional[bool] = Query(None),
    sort: Literal["popularity", "price_asc", "price_desc", "newest"] = Query(
        "popularity"
    ),
    limit: int = Query(100, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    stmt = (
        select(Product)
        .options(joinedload(Product.category))
        .join(Category, Product.category_id == Category.id)
        .where(Product.is_available.is_(True), Category.is_active.is_(True))
    )

    if q and q.strip():
        term = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                Product.name.ilike(term),
                Product.description.ilike(term),
                Category.name.ilike(term),
            )
        )
    if category_id is not None:
        stmt = stmt.where(Product.category_id == category_id)
    if category_slug:
        stmt = stmt.where(Category.slug == category_slug.strip().lower())
    if min_price is not None:
        stmt = stmt.where(Product.selling_price >= min_price)
    if max_price is not None:
        stmt = stmt.where(Product.selling_price <= max_price)
    if min_discount is not None:
        stmt = stmt.where(Product.discount_percent >= min_discount)
    if in_stock is True:
        stmt = stmt.where(Product.stock_quantity > 0)
    elif in_stock is False:
        stmt = stmt.where(Product.stock_quantity == 0)
    if featured is not None:
        stmt = stmt.where(Product.is_featured.is_(featured))

    if sort == "price_asc":
        stmt = stmt.order_by(Product.selling_price.asc(), Product.id.asc())
    elif sort == "price_desc":
        stmt = stmt.order_by(Product.selling_price.desc(), Product.id.asc())
    elif sort == "newest":
        stmt = stmt.order_by(Product.created_at.desc(), Product.id.desc())
    else:
        stmt = stmt.order_by(Product.popularity_score.desc(), Product.id.asc())

    products = db.scalars(stmt.offset(offset).limit(limit)).all()
    return [serialize_product(p) for p in products]


@router.get("/{product_id}", response_model=ProductOut)
def get_product(product_id: int, db: Session = Depends(get_db)):
    product = db.scalar(
        select(Product)
        .options(joinedload(Product.category))
        .where(Product.id == product_id, Product.is_available.is_(True))
    )
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Product not found."
        )
    return serialize_product(product)
