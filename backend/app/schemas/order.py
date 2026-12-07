from datetime import datetime
from typing import List, Literal, Optional

from pydantic import BaseModel, Field, field_validator


OrderStatusLiteral = Literal[
    "Pending", "Confirmed", "Processing", "Delivered", "Cancelled"
]


class CheckoutItemInput(BaseModel):
    product_id: int = Field(..., gt=0)
    quantity: int = Field(..., ge=1, le=99)


class CreateOrderRequest(BaseModel):
    customer_name: str = Field(..., min_length=2, max_length=120)
    customer_phone: str = Field(..., min_length=7, max_length=25)
    items: Optional[List[CheckoutItemInput]] = None
    idempotency_key: Optional[str] = Field(None, max_length=64)

    @field_validator("customer_name", "customer_phone")
    @classmethod
    def clean_str(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty")
        return cleaned


class OrderItemOut(BaseModel):
    id: int
    product_id: int
    product_name: str
    product_image: str
    unit: str
    unit_mrp: float
    unit_price: float
    quantity: int
    line_total: float

    model_config = {"from_attributes": True}


class OrderOut(BaseModel):
    id: int
    order_number: str
    user_id: int
    customer_name: str
    customer_phone: str
    total_mrp: float
    total_discount: float
    total_amount: float
    status: OrderStatusLiteral
    created_at: datetime
    updated_at: datetime
    items: List[OrderItemOut] = Field(default_factory=list)

    model_config = {"from_attributes": True}


class OrderStatusUpdateRequest(BaseModel):
    status: OrderStatusLiteral
