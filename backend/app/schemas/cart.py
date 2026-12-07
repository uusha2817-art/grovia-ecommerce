from typing import List

from pydantic import BaseModel, Field


class CartItemInput(BaseModel):
    product_id: int = Field(..., gt=0)
    quantity: int = Field(1, ge=1, le=99)


class CartItemUpdate(BaseModel):
    quantity: int = Field(..., ge=0, le=99)


class CartMergeRequest(BaseModel):
    items: List[CartItemInput] = Field(default_factory=list)


class CartItemOut(BaseModel):
    id: int
    product_id: int
    name: str
    unit: str
    image_url: str
    mrp: float
    selling_price: float
    discount_percent: int
    stock_quantity: int
    quantity: int
    line_total: float
    line_mrp: float


class CartSummaryOut(BaseModel):
    items: List[CartItemOut]
    total_items: int
    subtotal_mrp: float
    total_discount: float
    total_amount: float
