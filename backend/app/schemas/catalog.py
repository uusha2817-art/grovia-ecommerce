from datetime import datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, Field, model_validator


class CategoryBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    slug: Optional[str] = Field(None, max_length=120)
    description: str = Field("", max_length=255)
    image_url: str = Field("", max_length=500)
    accent_bg: str = Field("#E3F2EA", max_length=20)
    display_order: int = Field(0, ge=0)
    is_active: bool = True


class CategoryCreate(CategoryBase):
    pass


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=100)
    slug: Optional[str] = Field(None, max_length=120)
    description: Optional[str] = Field(None, max_length=255)
    image_url: Optional[str] = Field(None, max_length=500)
    accent_bg: Optional[str] = Field(None, max_length=20)
    display_order: Optional[int] = Field(None, ge=0)
    is_active: Optional[bool] = None


class CategoryOut(BaseModel):
    id: int
    name: str
    slug: str
    description: str
    image_url: str
    accent_bg: str
    display_order: int
    is_active: bool
    product_count: int = 0
    created_at: datetime

    model_config = {"from_attributes": True}


class ProductBase(BaseModel):
    sku: Optional[str] = Field(None, max_length=40)
    category_id: int = Field(..., gt=0)
    name: str = Field(..., min_length=2, max_length=160)
    unit: str = Field("1 pack", min_length=1, max_length=60)
    description: str = Field("", max_length=3000)
    image_url: str = Field("", max_length=500)
    mrp: Decimal = Field(..., gt=0)
    selling_price: Decimal = Field(..., gt=0)
    stock_quantity: int = Field(0, ge=0)
    is_available: bool = True
    is_featured: bool = False
    popularity_score: int = Field(0, ge=0)

    @model_validator(mode="after")
    def validate_prices(self):
        if self.selling_price > self.mrp:
            raise ValueError("Selling price cannot exceed MRP")
        return self


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    sku: Optional[str] = Field(None, max_length=40)
    category_id: Optional[int] = Field(None, gt=0)
    name: Optional[str] = Field(None, min_length=2, max_length=160)
    unit: Optional[str] = Field(None, min_length=1, max_length=60)
    description: Optional[str] = Field(None, max_length=3000)
    image_url: Optional[str] = Field(None, max_length=500)
    mrp: Optional[Decimal] = Field(None, gt=0)
    selling_price: Optional[Decimal] = Field(None, gt=0)
    stock_quantity: Optional[int] = Field(None, ge=0)
    is_available: Optional[bool] = None
    is_featured: Optional[bool] = None
    popularity_score: Optional[int] = Field(None, ge=0)


class ProductOut(BaseModel):
    id: int
    sku: str
    category_id: int
    category_name: str = ""
    category_slug: str = ""
    name: str
    unit: str
    description: str
    image_url: str
    mrp: float
    selling_price: float
    discount_percent: int
    stock_quantity: int
    is_available: bool
    is_featured: bool
    popularity_score: int
    created_at: datetime

    model_config = {"from_attributes": True}
