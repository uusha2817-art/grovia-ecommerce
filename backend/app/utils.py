import re
from decimal import Decimal, ROUND_HALF_UP
from typing import Iterable

from app.models.catalog import Category, Product
from app.models.order import Order
from app.schemas.cart import CartItemOut, CartSummaryOut
from app.schemas.catalog import CategoryOut, ProductOut
from app.schemas.order import OrderItemOut, OrderOut


def slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.strip().lower()).strip("-")
    return slug or "item"


def compute_discount_percent(mrp: Decimal, selling_price: Decimal) -> int:
    if mrp <= 0 or selling_price >= mrp:
        return 0
    pct = ((mrp - selling_price) / mrp) * Decimal("100")
    return int(pct.quantize(Decimal("1"), rounding=ROUND_HALF_UP))


def serialize_category(cat: Category, product_count: int = 0) -> CategoryOut:
    return CategoryOut(
        id=cat.id,
        name=cat.name,
        slug=cat.slug,
        description=cat.description,
        image_url=cat.image_url,
        accent_bg=cat.accent_bg,
        display_order=cat.display_order,
        is_active=cat.is_active,
        product_count=product_count,
        created_at=cat.created_at,
    )


def serialize_product(product: Product) -> ProductOut:
    return ProductOut(
        id=product.id,
        sku=product.sku,
        category_id=product.category_id,
        category_name=product.category.name if product.category else "",
        category_slug=product.category.slug if product.category else "",
        name=product.name,
        unit=product.unit,
        description=product.description,
        image_url=product.image_url,
        mrp=float(product.mrp),
        selling_price=float(product.selling_price),
        discount_percent=product.discount_percent,
        stock_quantity=product.stock_quantity,
        is_available=product.is_available,
        is_featured=product.is_featured,
        popularity_score=product.popularity_score,
        created_at=product.created_at,
    )


def serialize_cart(cart_items: Iterable) -> CartSummaryOut:
    items_out = []
    total_items = 0
    subtotal_mrp = Decimal("0.00")
    total_amount = Decimal("0.00")

    for ci in cart_items:
        p = ci.product
        if not p or not p.is_available:
            continue
        qty = ci.quantity
        line_mrp = Decimal(p.mrp) * qty
        line_total = Decimal(p.selling_price) * qty
        total_items += qty
        subtotal_mrp += line_mrp
        total_amount += line_total
        items_out.append(
            CartItemOut(
                id=ci.id,
                product_id=p.id,
                name=p.name,
                unit=p.unit,
                image_url=p.image_url,
                mrp=float(p.mrp),
                selling_price=float(p.selling_price),
                discount_percent=p.discount_percent,
                stock_quantity=p.stock_quantity,
                quantity=qty,
                line_total=float(line_total.quantize(Decimal("0.01"))),
                line_mrp=float(line_mrp.quantize(Decimal("0.01"))),
            )
        )

    total_discount = max(Decimal("0.00"), subtotal_mrp - total_amount)
    return CartSummaryOut(
        items=items_out,
        total_items=total_items,
        subtotal_mrp=float(subtotal_mrp.quantize(Decimal("0.01"))),
        total_discount=float(total_discount.quantize(Decimal("0.01"))),
        total_amount=float(total_amount.quantize(Decimal("0.01"))),
    )


def serialize_order(order: Order) -> OrderOut:
    return OrderOut(
        id=order.id,
        order_number=order.order_number,
        user_id=order.user_id,
        customer_name=order.customer_name,
        customer_phone=order.customer_phone,
        total_mrp=float(order.total_mrp),
        total_discount=float(order.total_discount),
        total_amount=float(order.total_amount),
        status=order.status,
        created_at=order.created_at,
        updated_at=order.updated_at,
        items=[
            OrderItemOut(
                id=item.id,
                product_id=item.product_id,
                product_name=item.product_name,
                product_image=item.product_image,
                unit=item.unit,
                unit_mrp=float(item.unit_mrp),
                unit_price=float(item.unit_price),
                quantity=item.quantity,
                line_total=float(item.line_total),
            )
            for item in order.items
        ],
    )
