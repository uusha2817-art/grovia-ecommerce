from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import delete, select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.cart import Cart, CartItem
from app.models.catalog import Product
from app.models.user import User
from app.schemas.cart import (
    CartItemInput,
    CartItemUpdate,
    CartMergeRequest,
    CartSummaryOut,
)
from app.security import get_current_customer
from app.utils import serialize_cart

router = APIRouter(prefix="/api/cart", tags=["Cart"])


def _get_or_create_cart(db: Session, user_id: int) -> Cart:
    cart = db.scalar(select(Cart).where(Cart.user_id == user_id))
    if not cart:
        cart = Cart(user_id=user_id)
        db.add(cart)
        db.flush()
    return cart


def _load_user_cart(db: Session, user_id: int) -> CartSummaryOut:
    cart = db.scalar(select(Cart).where(Cart.user_id == user_id))
    if not cart:
        return serialize_cart([])
    items = db.scalars(
        select(CartItem)
        .options(joinedload(CartItem.product))
        .where(CartItem.cart_id == cart.id)
        .order_by(CartItem.id.asc())
    ).all()
    return serialize_cart(items)


@router.get("", response_model=CartSummaryOut)
def get_cart(
    current_user: User = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    return _load_user_cart(db, current_user.id)


@router.post("/items", response_model=CartSummaryOut)
def add_to_cart(
    payload: CartItemInput,
    current_user: User = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    product = db.scalar(
        select(Product).where(
            Product.id == payload.product_id, Product.is_available.is_(True)
        )
    )
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Product not found."
        )
    if product.stock_quantity <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"{product.name} is currently out of stock.",
        )

    cart = _get_or_create_cart(db, current_user.id)
    existing = db.scalar(
        select(CartItem).where(
            CartItem.cart_id == cart.id,
            CartItem.product_id == payload.product_id,
        )
    )
    new_qty = (existing.quantity if existing else 0) + payload.quantity
    if new_qty > product.stock_quantity:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Only {product.stock_quantity} left in stock for {product.name}.",
        )

    if existing:
        existing.quantity = new_qty
    else:
        db.add(
            CartItem(
                cart_id=cart.id,
                product_id=payload.product_id,
                quantity=new_qty,
            )
        )
    db.commit()
    return _load_user_cart(db, current_user.id)


@router.patch("/items/{product_id}", response_model=CartSummaryOut)
def update_cart_item(
    product_id: int,
    payload: CartItemUpdate,
    current_user: User = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    cart = _get_or_create_cart(db, current_user.id)
    existing = db.scalar(
        select(CartItem).where(
            CartItem.cart_id == cart.id,
            CartItem.product_id == product_id,
        )
    )
    if not existing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Item not found in cart."
        )

    if payload.quantity == 0:
        db.delete(existing)
        db.commit()
        return _load_user_cart(db, current_user.id)

    product = db.get(Product, product_id)
    if not product or not product.is_available or product.stock_quantity <= 0:
        db.delete(existing)
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Product is no longer available.",
        )
    if payload.quantity > product.stock_quantity:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Only {product.stock_quantity} available for {product.name}.",
        )

    existing.quantity = payload.quantity
    db.commit()
    return _load_user_cart(db, current_user.id)


@router.delete("/items/{product_id}", response_model=CartSummaryOut)
def remove_cart_item(
    product_id: int,
    current_user: User = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    cart = db.scalar(select(Cart).where(Cart.user_id == current_user.id))
    if cart:
        db.execute(
            delete(CartItem).where(
                CartItem.cart_id == cart.id,
                CartItem.product_id == product_id,
            )
        )
        db.commit()
    return _load_user_cart(db, current_user.id)


@router.post("/merge", response_model=CartSummaryOut)
def merge_guest_cart(
    payload: CartMergeRequest,
    current_user: User = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    cart = _get_or_create_cart(db, current_user.id)
    for item in payload.items:
        product = db.scalar(
            select(Product).where(
                Product.id == item.product_id, Product.is_available.is_(True)
            )
        )
        if not product or product.stock_quantity <= 0:
            continue

        existing = db.scalar(
            select(CartItem).where(
                CartItem.cart_id == cart.id,
                CartItem.product_id == item.product_id,
            )
        )
        desired_qty = (existing.quantity if existing else 0) + item.quantity
        capped_qty = min(desired_qty, product.stock_quantity)
        if capped_qty <= 0:
            continue

        if existing:
            existing.quantity = capped_qty
        else:
            db.add(
                CartItem(
                    cart_id=cart.id,
                    product_id=item.product_id,
                    quantity=capped_qty,
                )
            )
    db.commit()
    return _load_user_cart(db, current_user.id)


@router.delete("", response_model=CartSummaryOut)
def clear_cart(
    current_user: User = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    cart = db.scalar(select(Cart).where(Cart.user_id == current_user.id))
    if cart:
        db.execute(delete(CartItem).where(CartItem.cart_id == cart.id))
        db.commit()
    return _load_user_cart(db, current_user.id)
