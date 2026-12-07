from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import and_, func, select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.catalog import Category, Product
from app.schemas.catalog import CategoryOut, ProductOut
from app.utils import serialize_category, serialize_product

router = APIRouter(prefix="/api/categories", tags=["Categories"])


@router.get("", response_model=List[CategoryOut])
def list_categories(db: Session = Depends(get_db)):
    stmt = (
        select(
            Category,
            func.count(Product.id).label("product_count"),
        )
        .outerjoin(
            Product,
            and_(Product.category_id == Category.id, Product.is_available.is_(True)),
        )
        .where(Category.is_active.is_(True))
        .group_by(Category.id)
        .order_by(Category.display_order.asc(), Category.name.asc())
    )
    rows = db.execute(stmt).all()
    return [serialize_category(cat, count or 0) for cat, count in rows]


@router.get("/{slug}", response_model=CategoryOut)
def get_category(slug: str, db: Session = Depends(get_db)):
    cat = db.scalar(
        select(Category).where(Category.slug == slug, Category.is_active.is_(True))
    )
    if not cat:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Category not found."
        )
    count = db.scalar(
        select(func.count(Product.id)).where(
            Product.category_id == cat.id, Product.is_available.is_(True)
        )
    )
    return serialize_category(cat, count or 0)


@router.get("/{slug}/products", response_model=List[ProductOut])
def list_category_products(slug: str, db: Session = Depends(get_db)):
    cat = db.scalar(
        select(Category).where(Category.slug == slug, Category.is_active.is_(True))
    )
    if not cat:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Category not found."
        )
    products = db.scalars(
        select(Product)
        .options(joinedload(Product.category))
        .where(Product.category_id == cat.id, Product.is_available.is_(True))
        .order_by(Product.popularity_score.desc(), Product.id.asc())
    ).all()
    return [serialize_product(p) for p in products]
