import os
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

TEST_DB_PATH = BACKEND_DIR / "tests" / "test_grovia.db"
if TEST_DB_PATH.exists():
    TEST_DB_PATH.unlink()

os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB_PATH.as_posix()}"
os.environ["JWT_SECRET"] = "test-secret-key-grovia"

from fastapi.testclient import TestClient

from app.database import Base, SessionLocal, engine
from app.main import app
from app.seed import seed_database


def setup_module(_module):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()


def teardown_module(_module):
    engine.dispose()
    if TEST_DB_PATH.exists():
        TEST_DB_PATH.unlink()


client = TestClient(app)


def test_health_and_catalog_apis():
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"

    cats = client.get("/api/categories")
    assert cats.status_code == 200
    cat_list = cats.json()
    assert len(cat_list) == 8

    prods = client.get("/api/products")
    assert prods.status_code == 200
    assert len(prods.json()) == 26

    # Search, filter, sort
    search_res = client.get("/api/products?q=Avocado")
    assert search_res.status_code == 200
    assert len(search_res.json()) == 1
    assert search_res.json()[0]["name"] == "Hass Avocados"

    filtered = client.get("/api/products?category_slug=fruits&in_stock=true&sort=price_asc")
    assert filtered.status_code == 200
    prices = [p["selling_price"] for p in filtered.json()]
    assert prices == sorted(prices)
    assert all(p["stock_quantity"] > 0 for p in filtered.json())


def test_auth_cart_order_cancel_and_admin_rbac():
    # Register customer
    reg = client.post(
        "/api/auth/register",
        json={
            "full_name": "Alex Rivera",
            "email": "alex@example.com",
            "phone": "+1 415 555 0199",
            "password": "Password123",
        },
    )
    assert reg.status_code == 201
    cust_token = reg.json()["access_token"]
    cust_headers = {"Authorization": f"Bearer {cust_token}"}

    # Customer cannot access admin routes
    forbidden = client.get("/api/admin/dashboard", headers=cust_headers)
    assert forbidden.status_code == 403

    # Merge guest cart
    prods = client.get("/api/products?q=Organic%20Strawberries").json()
    strawberry = prods[0]
    initial_stock = strawberry["stock_quantity"]

    merge = client.post(
        "/api/cart/merge",
        headers=cust_headers,
        json={"items": [{"product_id": strawberry["id"], "quantity": 2}]},
    )
    assert merge.status_code == 200
    assert merge.json()["total_items"] == 2

    # Place order (stock must decrement atomically)
    order_res = client.post(
        "/api/orders",
        headers=cust_headers,
        json={
            "customer_name": "Alex Rivera",
            "customer_phone": "+1 415 555 0199",
            "idempotency_key": "idem-key-1",
        },
    )
    assert order_res.status_code == 201
    order = order_res.json()
    assert order["status"] == "Pending"
    assert order["total_amount"] == round(strawberry["selling_price"] * 2, 2)

    # Verify stock decremented
    after_order = client.get(f"/api/products/{strawberry['id']}").json()
    assert after_order["stock_quantity"] == initial_stock - 2

    # Cancel eligible order (Pending -> Cancelled) and verify stock restored
    cancel_res = client.post(
        f"/api/orders/{order['id']}/cancel", headers=cust_headers
    )
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "Cancelled"
    after_cancel = client.get(f"/api/products/{strawberry['id']}").json()
    assert after_cancel["stock_quantity"] == initial_stock

    # Admin login & CRUD + status update
    adm_login = client.post(
        "/api/auth/admin/login",
        json={"email": "admin@grovia.app", "password": "Admin@123"},
    )
    assert adm_login.status_code == 200
    adm_headers = {"Authorization": f"Bearer {adm_login.json()['access_token']}"}

    dash = client.get("/api/admin/dashboard", headers=adm_headers)
    assert dash.status_code == 200
    assert dash.json()["total_products"] == 26
    assert dash.json()["total_categories"] == 8

    # Create product as admin
    cats = client.get("/api/categories").json()
    created_prod = client.post(
        "/api/admin/products",
        headers=adm_headers,
        json={
            "category_id": cats[0]["id"],
            "name": "Fresh Blueberries",
            "unit": "125 g pack",
            "description": "Sweet blueberries",
            "image_url": "/images/strawberries.jpg",
            "mrp": 4.99,
            "selling_price": 3.49,
            "stock_quantity": 10,
            "is_available": True,
            "is_featured": False,
        },
    )
    assert created_prod.status_code == 201
    new_pid = created_prod.json()["id"]
    assert created_prod.json()["discount_percent"] == 30

    # Delete newly created product
    del_res = client.delete(f"/api/admin/products/{new_pid}", headers=adm_headers)
    assert del_res.status_code == 204


if __name__ == "__main__":
    setup_module(None)
    try:
        test_health_and_catalog_apis()
        test_auth_cart_order_cancel_and_admin_rbac()
        print("ALL BACKEND API TESTS PASSED")
    finally:
        teardown_module(None)
