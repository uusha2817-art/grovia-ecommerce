import secrets
from decimal import Decimal
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import delete, select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.cart import Cart, CartItem
from app.models.catalog import Product
from app.models.order import CANCELLABLE_STATUSES, Order, OrderItem
from app.models.user import User
from app.schemas.order import CreateOrderRequest, OrderOut
from app.security import get_current_customer
from app.utils import serialize_order

router = APIRouter(prefix="/api/orders", tags=["Orders"])


def _generate_order_number(db: Session) -> str:
    for _ in range(10):
        candidate = f"GRV-{secrets.randbelow(90000) + 10000}"
        if not db.scalar(select(Order.id).where(Order.order_number == candidate)):
            return candidate
    return f"GRV-{secrets.token_hex(4).upper()}"


@router.post("", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
def place_order(
    payload: CreateOrderRequest,
    current_user: User = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    if payload.idempotency_key:
        existing_order = db.scalar(
            select(Order)
            .options(joinedload(Order.items))
            .where(
                Order.idempotency_key == payload.idempotency_key,
                Order.user_id == current_user.id,
            )
        )
        if existing_order:
            return serialize_order(existing_order)

    cart = db.scalar(select(Cart).where(Cart.user_id == current_user.id))
    requested_map: dict[int, int] = {}
    if payload.items:
        for entry in payload.items:
            requested_map[entry.product_id] = (
                requested_map.get(entry.product_id, 0) + entry.quantity
            )
    elif cart:
        db_cart = db.scalars(
            select(CartItem).where(CartItem.cart_id == cart.id)
        ).all()
        for ci in db_cart:
            requested_map[ci.product_id] = (
                requested_map.get(ci.product_id, 0) + ci.quantity
            )

    if not requested_map:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Your cart is empty. Add items before placing an order.",
        )

    product_ids = sorted(requested_map.keys())
    products = db.scalars(
        select(Product)
        .where(Product.id.in_(product_ids))
        .order_by(Product.id.asc())
        .with_for_update()
    ).all()
    product_by_id = {p.id: p for p in products}

    total_mrp = Decimal("0.00")
    total_amount = Decimal("0.00")
    order_items_to_create: List[OrderItem] = []

    for pid in product_ids:
        qty = requested_map[pid]
        product = product_by_id.get(pid)
        if not product or not product.is_available:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="One or more products in your cart are unavailable.",
            )
        if product.stock_quantity <= 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"{product.name} is out of stock.",
            )
        if qty > product.stock_quantity:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Only {product.stock_quantity} left for {product.name}.",
            )

        unit_mrp = Decimal(product.mrp)
        unit_price = Decimal(product.selling_price)
        line_mrp = (unit_mrp * qty).quantize(Decimal("0.01"))
        line_total = (unit_price * qty).quantize(Decimal("0.01"))

        total_mrp += line_mrp
        total_amount += line_total

        product.stock_quantity -= qty
        product.popularity_score += qty

        order_items_to_create.append(
            OrderItem(
                product_id=product.id,
                product_name=product.name,
                product_image=product.image_url,
                unit=product.unit,
                unit_mrp=unit_mrp,
                unit_price=unit_price,
                quantity=qty,
                line_total=line_total,
            )
        )

    total_discount = max(Decimal("0.00"), total_mrp - total_amount).quantize(
        Decimal("0.01")
    )

    order = Order(
        order_number=_generate_order_number(db),
        user_id=current_user.id,
        customer_name=payload.customer_name,
        customer_phone=payload.customer_phone,
        total_mrp=total_mrp.quantize(Decimal("0.01")),
        total_discount=total_discount,
        total_amount=total_amount.quantize(Decimal("0.01")),
        status="Pending",
        idempotency_key=payload.idempotency_key,
        items=order_items_to_create,
    )
    db.add(order)
    if cart:
        db.execute(delete(CartItem).where(CartItem.cart_id == cart.id))
    db.commit()

    created = db.scalar(
        select(Order).options(joinedload(Order.items)).where(Order.id == order.id)
    )
    return serialize_order(created)


@router.get("", response_model=List[OrderOut])
def list_my_orders(
    current_user: User = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    orders = (
        db.scalars(
            select(Order)
            .options(joinedload(Order.items))
            .where(Order.user_id == current_user.id)
            .order_by(Order.created_at.desc(), Order.id.desc())
        )
        .unique()
        .all()
    )
    return [serialize_order(o) for o in orders]


@router.get("/{order_id}", response_model=OrderOut)
def get_my_order_detail(
    order_id: int,
    current_user: User = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    order = db.scalar(
        select(Order)
        .options(joinedload(Order.items))
        .where(Order.id == order_id, Order.user_id == current_user.id)
    )
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Order not found."
        )
    return serialize_order(order)


@router.post("/{order_id}/cancel", response_model=OrderOut)
def cancel_my_order(
    order_id: int,
    current_user: User = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    order = db.scalar(
        select(Order)
        .options(joinedload(Order.items))
        .where(Order.id == order_id, Order.user_id == current_user.id)
        .with_for_update()
    )
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Order not found."
        )
    if order.status not in CANCELLABLE_STATUSES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Order cannot be cancelled once it is {order.status}.",
        )

    product_ids = sorted({item.product_id for item in order.items})
    products = db.scalars(
        select(Product)
        .where(Product.id.in_(product_ids))
        .order_by(Product.id.asc())
        .with_for_update()
    ).all()
    product_map = {p.id: p for p in products}

    for item in order.items:
        p = product_map.get(item.product_id)
        if p:
            p.stock_quantity += item.quantity

    order.status = "Cancelled"
    db.commit()

    refreshed = db.scalar(
        select(Order).options(joinedload(Order.items)).where(Order.id == order.id)
    )
    return serialize_order(refreshed)
