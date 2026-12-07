from decimal import Decimal

import pymysql
from sqlalchemy import func, select
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session

from app.config import settings
from app.database import Base, SessionLocal, engine
from app.models.catalog import Category, Product
from app.models.user import User
from app.security import hash_password
from app.utils import compute_discount_percent

CATEGORIES_DATA = [
    {
        "name": "Fruits",
        "slug": "fruits",
        "description": "Orchard-fresh seasonal picks",
        "image_url": "/images/strawberries.jpg",
        "accent_bg": "#E3F2EA",
        "display_order": 1,
    },
    {
        "name": "Vegetables",
        "slug": "vegetables",
        "description": "Crisp farm greens & roots",
        "image_url": "/images/broccoli.jpg",
        "accent_bg": "#EAF6CE",
        "display_order": 2,
    },
    {
        "name": "Dairy & Breakfast",
        "slug": "dairy-breakfast",
        "description": "Farm milk, eggs & yogurt",
        "image_url": "/images/milk.jpg",
        "accent_bg": "#FFF3D6",
        "display_order": 3,
    },
    {
        "name": "Snacks",
        "slug": "snacks",
        "description": "Crunch, nuts & dark cocoa",
        "image_url": "/images/chips.jpg",
        "accent_bg": "#F1F4EE",
        "display_order": 4,
    },
    {
        "name": "Beverages",
        "slug": "beverages",
        "description": "Cold-pressed & iced brews",
        "image_url": "/images/orange_juice.jpg",
        "accent_bg": "#EAF6CE",
        "display_order": 5,
    },
    {
        "name": "Bakery",
        "slug": "bakery",
        "description": "Warm sourdough & pastries",
        "image_url": "/images/sourdough.jpg",
        "accent_bg": "#FFF3D6",
        "display_order": 6,
    },
    {
        "name": "Personal Care",
        "slug": "personal-care",
        "description": "Gentle daily body care",
        "image_url": "/images/hand_wash.jpg",
        "accent_bg": "#E3F2EA",
        "display_order": 7,
    },
    {
        "name": "Household Essentials",
        "slug": "household-essentials",
        "description": "Clean home & laundry",
        "image_url": "/images/detergent.jpg",
        "accent_bg": "#EAF0E6",
        "display_order": 8,
    },
]

PRODUCTS_DATA = [
    ("GRV-FRT-01", "fruits", "Organic Strawberries", "250 g pack", "Sweet, sun-ripened red strawberries harvested at peak freshness.", "/images/strawberries.jpg", "4.99", "3.99", 28, True, 98),
    ("GRV-FRT-02", "fruits", "Hass Avocados", "2 pcs (350 g)", "Creamy, hand-selected Hass avocados ready for toast and salads.", "/images/avocado.jpg", "4.50", "3.49", 22, True, 95),
    ("GRV-FRT-03", "fruits", "Cavendish Bananas", "6 pcs (~750 g)", "Naturally sweet yellow bananas packed with potassium.", "/images/bananas.jpg", "2.40", "1.79", 45, False, 92),
    ("GRV-FRT-04", "fruits", "Crisp Red Apples", "4 pcs (600 g)", "Juicy orchard-picked red apples with balanced sweetness.", "/images/apples.jpg", "3.99", "3.29", 19, False, 84),
    ("GRV-VEG-01", "vegetables", "Vine Cherry Tomatoes", "300 g punnet", "Bursting with sweet, tangy flavor for roasting and salads.", "/images/tomatoes.jpg", "3.49", "2.69", 30, True, 91),
    ("GRV-VEG-02", "vegetables", "Fresh Green Broccoli", "1 crown (~400 g)", "Tender, vibrant green florets trimmed straight from local farms.", "/images/broccoli.jpg", "2.79", "2.19", 18, False, 82),
    ("GRV-VEG-03", "vegetables", "Sweet Baby Carrots", "500 g bag", "Crunchy washed carrots ready for dipping and stir-fries.", "/images/carrots.jpg", "2.29", "1.89", 34, False, 79),
    ("GRV-VEG-04", "vegetables", "Tender Baby Spinach", "200 g pack", "Triple-washed baby spinach leaves with delicate texture.", "/images/spinach.jpg", "2.99", "2.49", 4, False, 86),
    ("GRV-DAI-01", "dairy-breakfast", "Grass-Fed Whole Milk", "1 Litre bottle", "Rich, creamy whole milk from pasture-raised dairy cows.", "/images/milk.jpg", "3.29", "2.79", 36, True, 96),
    ("GRV-DAI-02", "dairy-breakfast", "Free-Range Brown Eggs", "12 eggs carton", "Grade-A large brown eggs with deep golden yolks.", "/images/eggs.jpg", "5.49", "4.39", 25, True, 94),
    ("GRV-DAI-03", "dairy-breakfast", "Thick Greek Yogurt", "400 g tub", "High-protein strained plain Greek yogurt with live cultures.", "/images/yogurt.jpg", "4.20", "3.49", 14, False, 87),
    ("GRV-DAI-04", "dairy-breakfast", "Cultured Sea Salt Butter", "200 g block", "Slow-churned creamy butter lightly finished with sea salt.", "/images/butter.jpg", "4.50", "3.79", 16, False, 77),
    ("GRV-SNK-01", "snacks", "Kettle Sea Salt Chips", "150 g bag", "Small-batch kettle-cooked potato crisps with pure sea salt.", "/images/chips.jpg", "3.49", "2.59", 32, True, 89),
    ("GRV-SNK-02", "snacks", "Roasted California Almonds", "200 g pouch", "Dry-roasted whole almonds with zero added oil.", "/images/almonds.jpg", "6.49", "4.99", 20, False, 83),
    ("GRV-SNK-03", "snacks", "70% Dark Chocolate Bar", "100 g bar", "Single-origin dark chocolate crafted with roasted cocoa beans.", "/images/chocolate.jpg", "3.99", "2.99", 0, False, 85),
    ("GRV-BEV-01", "beverages", "Cold-Pressed Orange Juice", "750 ml bottle", "100% pure Valencia oranges cold-pressed daily.", "/images/orange_juice.jpg", "4.99", "3.89", 24, True, 90),
    ("GRV-BEV-02", "beverages", "Smooth Cold Brew Coffee", "330 ml bottle", "18-hour slow-steeped Arabica cold brew with cocoa notes.", "/images/coffee.jpg", "3.79", "2.99", 27, False, 88),
    ("GRV-BEV-03", "beverages", "Organic Matcha Green Tea", "500 ml bottle", "Unsweetened chilled Japanese green tea.", "/images/green_tea.jpg", "2.99", "2.49", 19, False, 76),
    ("GRV-BAK-01", "bakery", "Artisan Country Sourdough", "500 g loaf", "Naturally leavened crusty sourdough loaf baked fresh daily.", "/images/sourdough.jpg", "4.99", "4.19", 12, True, 93),
    ("GRV-BAK-02", "bakery", "All-Butter Croissants", "2 pcs pack", "Flaky, golden-layered French butter croissants.", "/images/croissant.jpg", "3.99", "3.19", 15, False, 86),
    ("GRV-BAK-03", "bakery", "Toasted Sesame Bagels", "4 pcs pack", "Boiled and hearth-baked chewy sesame bagels.", "/images/bagels.jpg", "3.80", "3.29", 17, False, 74),
    ("GRV-PER-01", "personal-care", "Botanical Hand Wash", "300 ml pump", "Aloe and eucalyptus foaming hand cleanser.", "/images/hand_wash.jpg", "5.49", "4.29", 21, False, 80),
    ("GRV-PER-02", "personal-care", "Herbal Daily Shampoo", "400 ml bottle", "Sulfate-free botanical shampoo with rosemary and mint.", "/images/shampoo.jpg", "7.99", "6.49", 14, False, 75),
    ("GRV-HOU-01", "household-essentials", "Plant-Based Laundry Liquid", "1.5 Litre bottle", "Concentrated biodegradable laundry detergent.", "/images/detergent.jpg", "9.99", "7.99", 16, True, 81),
    ("GRV-HOU-02", "household-essentials", "Citrus Dishwashing Liquid", "500 ml bottle", "Grease-cutting lemon verbena dish soap.", "/images/dish_soap.jpg", "3.99", "3.19", 29, False, 78),
    ("GRV-HOU-03", "household-essentials", "2-Ply Bamboo Paper Towels", "2 mega rolls", "Strong, absorbent, tree-free bamboo paper towels.", "/images/paper_towels.png", "4.99", "4.19", 23, False, 73),
]


def ensure_mysql_database():
    if not settings.database_url.startswith("mysql"):
        return
    parsed = make_url(settings.database_url)
    db_name = parsed.database or settings.DB_NAME
    connect_kwargs = {
        "host": parsed.host or settings.DB_HOST,
        "port": parsed.port or settings.DB_PORT,
        "user": parsed.username or settings.DB_USER,
        "password": parsed.password if parsed.password is not None else settings.DB_PASSWORD,
        "charset": "utf8mb4",
    }
    ssl_args = settings.mysql_ssl_args()
    if ssl_args:
        connect_kwargs["ssl"] = ssl_args

    try:
        conn = pymysql.connect(**connect_kwargs)
        try:
            with conn.cursor() as cursor:
                cursor.execute(
                    f"CREATE DATABASE IF NOT EXISTS `{db_name}` "
                    "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
                )
            conn.commit()
        finally:
            conn.close()
    except pymysql.err.OperationalError:
        # Managed databases (e.g. TiDB Cloud) may pre-create the database without CREATE privilege
        pass


def seed_database(db: Session) -> None:
    slug_to_id: dict[str, int] = {}
    for entry in CATEGORIES_DATA:
        cat = db.scalar(select(Category).where(Category.slug == entry["slug"]))
        if not cat:
            cat = Category(**entry, is_active=True)
            db.add(cat)
            db.flush()
        slug_to_id[cat.slug] = cat.id

    for (
        sku,
        cat_slug,
        name,
        unit,
        desc,
        image_url,
        mrp_str,
        price_str,
        stock,
        is_featured,
        popularity,
    ) in PRODUCTS_DATA:
        existing = db.scalar(select(Product).where(Product.sku == sku))
        if not existing:
            mrp = Decimal(mrp_str)
            selling_price = Decimal(price_str)
            db.add(
                Product(
                    sku=sku,
                    category_id=slug_to_id[cat_slug],
                    name=name,
                    unit=unit,
                    description=desc,
                    image_url=image_url,
                    mrp=mrp,
                    selling_price=selling_price,
                    discount_percent=compute_discount_percent(mrp, selling_price),
                    stock_quantity=stock,
                    is_available=True,
                    is_featured=is_featured,
                    popularity_score=popularity,
                )
            )

    admin_email = settings.SEED_ADMIN_EMAIL.strip().lower()
    if not db.scalar(select(User).where(User.email == admin_email)):
        db.add(
            User(
                full_name="Grovia Store Admin",
                email=admin_email,
                phone="+1 415 000 0000",
                password_hash=hash_password(settings.SEED_ADMIN_PASSWORD),
                role="admin",
            )
        )

    demo_email = "maya@grovia.app"
    if not db.scalar(select(User).where(User.email == demo_email)):
        db.add(
            User(
                full_name="Maya Patel",
                email=demo_email,
                phone="+1 415 890 2314",
                password_hash=hash_password("Customer@123"),
                role="customer",
            )
        )

    db.commit()


def seed_if_empty() -> bool:
    """Populate initial categories, products, and users only when categories table is empty."""
    db = SessionLocal()
    try:
        cat_count = db.scalar(select(func.count(Category.id))) or 0
        if cat_count > 0:
            return False
        seed_database(db)
        return True
    finally:
        db.close()


def init_and_seed() -> None:
    ensure_mysql_database()
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()


if __name__ == "__main__":
    init_and_seed()
    print("Grovia database initialized and seeded successfully.")
