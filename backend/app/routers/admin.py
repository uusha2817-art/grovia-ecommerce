import uuid
from decimal import Decimal
from pathlib import Path
from typing import List, Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.config import settings
from app.database import get_db
from app.models.catalog import Category, Product
from app.models.order import Order, OrderItem
from app.models.user import User
from app.schemas.catalog import (
    CategoryCreate,
    CategoryOut,
    CategoryUpdate,
    ProductCreate,
    ProductOut,
    ProductUpdate,
)
from app.schemas.order import OrderOut, OrderStatusUpdateRequest
from app.security import get_current_admin
from app.utils import (
    compute_discount_percent,
    serialize_category,
    serialize_order,
    serialize_product,
    slugify,
)

router = APIRouter(prefix="/api/admin", tags=["Admin"])

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}


@router.get("/dashboard")
def get_dashboard_stats(
    _admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    total_products = db.scalar(select(func.count(Product.id))) or 0
    total_categories = db.scalar(select(func.count(Category.id))) or 0
    total_customers = (
        db.scalar(select(func.count(User.id)).where(User.role == "customer")) or 0
    )
    total_orders = db.scalar(select(func.count(Order.id))) or 0
    total_revenue = (
        db.scalar(
            select(func.coalesce(func.sum(Order.total_amount), 0)).where(
                Order.status != "Cancelled"
            )
        )
        or 0
    )
    low_stock_products = db.scalars(
        select(Product)
        .options(joinedload(Product.category))
        .where(Product.stock_quantity <= 5, Product.is_available.is_(True))
        .order_by(Product.stock_quantity.asc())
        .limit(10)
    ).all()
    recent_orders = (
        db.scalars(
            select(Order)
            .options(joinedload(Order.items))
            .order_by(Order.created_at.desc(), Order.id.desc())
            .limit(5)
        )
        .unique()
        .all()
    )

    return {
        "total_products": total_products,
        "total_categories": total_categories,
        "total_customers": total_customers,
        "total_orders": total_orders,
        "total_revenue": float(total_revenue),
        "low_stock_products": [serialize_product(p) for p in low_stock_products],
        "recent_orders": [serialize_order(o) for o in recent_orders],
    }


@router.post("/upload-image")
async def upload_product_image(
    file: UploadFile = File(...),
    _admin: User = Depends(get_current_admin),
):
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported image format. Use JPG, PNG, WEBP, or GIF.",
        )

    content = await file.read()
    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty."
        )
    if len(content) > settings.MAX_UPLOAD_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Image exceeds maximum allowed size.",
        )

    filename = f"{uuid.uuid4().hex}{ext}"
    dest = settings.UPLOAD_DIR / filename
    dest.write_bytes(content)
    return {"image_url": f"/uploads/{filename}"}


@router.get("/categories", response_model=List[CategoryOut])
def admin_list_categories(
    _admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    rows = db.execute(
        select(Category, func.count(Product.id))
        .outerjoin(Product, Product.category_id == Category.id)
        .group_by(Category.id)
        .order_by(Category.display_order.asc(), Category.name.asc())
    ).all()
    return [serialize_category(cat, count or 0) for cat, count in rows]


@router.post(
    "/categories", response_model=CategoryOut, status_code=status.HTTP_201_CREATED
)
def admin_create_category(
    payload: CategoryCreate,
    _admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    name = payload.name.strip()
    slug = slugify(payload.slug or name)
    if db.scalar(
        select(Category).where((Category.name == name) | (Category.slug == slug))
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Category name or slug already exists.",
        )

    cat = Category(
        name=name,
        slug=slug,
        description=payload.description.strip(),
        image_url=payload.image_url.strip(),
        accent_bg=payload.accent_bg.strip() or "#E3F2EA",
        display_order=payload.display_order,
        is_active=payload.is_active,
    )
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return serialize_category(cat, 0)


@router.put("/categories/{category_id}", response_model=CategoryOut)
def admin_update_category(
    category_id: int,
    payload: CategoryUpdate,
    _admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    cat = db.get(Category, category_id)
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found.")

    if payload.name is not None:
        cat.name = payload.name.strip()
    if payload.slug is not None:
        cat.slug = slugify(payload.slug)
    if payload.description is not None:
        cat.description = payload.description.strip()
    if payload.image_url is not None:
        cat.image_url = payload.image_url.strip()
    if payload.accent_bg is not None:
        cat.accent_bg = payload.accent_bg.strip()
    if payload.display_order is not None:
        cat.display_order = payload.display_order
    if payload.is_active is not None:
        cat.is_active = payload.is_active

    db.commit()
    db.refresh(cat)
    count = (
        db.scalar(select(func.count(Product.id)).where(Product.category_id == cat.id))
        or 0
    )
    return serialize_category(cat, count)


@router.delete("/categories/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_category(
    category_id: int,
    _admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    cat = db.get(Category, category_id)
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found.")
    product_count = db.scalar(
        select(func.count(Product.id)).where(Product.category_id == category_id)
    )
    if product_count:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot delete category with existing products. Reassign or remove products first.",
        )
    db.delete(cat)
    db.commit()


@router.get("/products", response_model=List[ProductOut])
def admin_list_products(
    q: Optional[str] = Query(None),
    category_id: Optional[int] = Query(None),
    _admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    stmt = (
        select(Product)
        .options(joinedload(Product.category))
        .order_by(Product.id.desc())
    )
    if q and q.strip():
        stmt = stmt.where(Product.name.ilike(f"%{q.strip()}%"))
    if category_id:
        stmt = stmt.where(Product.category_id == category_id)
    products = db.scalars(stmt).all()
    return [serialize_product(p) for p in products]


@router.post("/products", response_model=ProductOut, status_code=status.HTTP_201_CREATED)
def admin_create_product(
    payload: ProductCreate,
    _admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    cat = db.get(Category, payload.category_id)
    if not cat:
        raise HTTPException(status_code=404, detail="Selected category does not exist.")

    sku = (payload.sku or f"GRV-{uuid.uuid4().hex[:6].upper()}").strip().upper()
    if db.scalar(select(Product).where(Product.sku == sku)):
        raise HTTPException(status_code=409, detail="Product SKU already exists.")

    discount_percent = compute_discount_percent(payload.mrp, payload.selling_price)
    product = Product(
        sku=sku,
        category_id=payload.category_id,
        name=payload.name.strip(),
        unit=payload.unit.strip(),
        description=payload.description.strip(),
        image_url=payload.image_url.strip(),
        mrp=payload.mrp,
        selling_price=payload.selling_price,
        discount_percent=discount_percent,
        stock_quantity=payload.stock_quantity,
        is_available=payload.is_available,
        is_featured=payload.is_featured,
        popularity_score=payload.popularity_score,
    )
    db.add(product)
    db.commit()
    created = db.scalar(
        select(Product)
        .options(joinedload(Product.category))
        .where(Product.id == product.id)
    )
    return serialize_product(created)


@router.put("/products/{product_id}", response_model=ProductOut)
def admin_update_product(
    product_id: int,
    payload: ProductUpdate,
    _admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    product = db.scalar(
        select(Product)
        .options(joinedload(Product.category))
        .where(Product.id == product_id)
    )
    if not product:
        raise HTTPException(status_code=404, detail="Product not found.")

    if payload.category_id is not None:
        if not db.get(Category, payload.category_id):
            raise HTTPException(status_code=404, detail="Category not found.")
        product.category_id = payload.category_id
    if payload.sku is not None:
        product.sku = payload.sku.strip().upper()
    if payload.name is not None:
        product.name = payload.name.strip()
    if payload.unit is not None:
        product.unit = payload.unit.strip()
    if payload.description is not None:
        product.description = payload.description.strip()
    if payload.image_url is not None:
        product.image_url = payload.image_url.strip()
    if payload.mrp is not None:
        product.mrp = payload.mrp
    if payload.selling_price is not None:
        product.selling_price = payload.selling_price

    if Decimal(product.selling_price) > Decimal(product.mrp):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Selling price cannot exceed MRP.",
        )

    product.discount_percent = compute_discount_percent(
        Decimal(product.mrp), Decimal(product.selling_price)
    )

    if payload.stock_quantity is not None:
        product.stock_quantity = payload.stock_quantity
    if payload.is_available is not None:
        product.is_available = payload.is_available
    if payload.is_featured is not None:
        product.is_featured = payload.is_featured
    if payload.popularity_score is not None:
        product.popularity_score = payload.popularity_score

    db.commit()
    updated = db.scalar(
        select(Product)
        .options(joinedload(Product.category))
        .where(Product.id == product.id)
    )
    return serialize_product(updated)


@router.delete("/products/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_product(
    product_id: int,
    _admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found.")

    has_orders = db.scalar(
        select(OrderItem.id).where(OrderItem.product_id == product_id).limit(1)
    )
    if has_orders:
        product.is_available = False
        db.commit()
        return

    db.delete(product)
    db.commit()


@router.get("/orders", response_model=List[OrderOut])
def admin_list_orders(
    status_filter: Optional[str] = Query(None, alias="status"),
    _admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    stmt = (
        select(Order)
        .options(joinedload(Order.items))
        .order_by(Order.created_at.desc(), Order.id.desc())
    )
    if status_filter and status_filter != "All":
        stmt = stmt.where(Order.status == status_filter)
    orders = db.scalars(stmt).unique().all()
    return [serialize_order(o) for o in orders]


@router.get("/orders/{order_id}", response_model=OrderOut)
def admin_get_order(
    order_id: int,
    _admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    order = db.scalar(
        select(Order).options(joinedload(Order.items)).where(Order.id == order_id)
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")
    return serialize_order(order)


@router.patch("/orders/{order_id}/status", response_model=OrderOut)
def admin_update_order_status(
    order_id: int,
    payload: OrderStatusUpdateRequest,
    _admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    order = db.scalar(
        select(Order)
        .options(joinedload(Order.items))
        .where(Order.id == order_id)
        .with_for_update()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")

    previous_status = order.status
    next_status = payload.status
    if previous_status == next_status:
        return serialize_order(order)

    product_ids = sorted({item.product_id for item in order.items})
    products = db.scalars(
        select(Product)
        .where(Product.id.in_(product_ids))
        .order_by(Product.id.asc())
        .with_for_update()
    ).all()
    product_map = {p.id: p for p in products}

    if previous_status != "Cancelled" and next_status == "Cancelled":
        for item in order.items:
            p = product_map.get(item.product_id)
            if p:
                p.stock_quantity += item.quantity
    elif previous_status == "Cancelled" and next_status != "Cancelled":
        for item in order.items:
            p = product_map.get(item.product_id)
            if not p or p.stock_quantity < item.quantity:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Insufficient stock to reactivate order for {item.product_name}.",
                )
            p.stock_quantity -= item.quantity

    order.status = next_status
    db.commit()
    refreshed = db.scalar(
        select(Order).options(joinedload(Order.items)).where(Order.id == order.id)
    )
    return serialize_order(refreshed)
