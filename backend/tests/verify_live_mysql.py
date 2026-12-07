import json
import sys
import urllib.error
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from app.config import settings

BASE = "http://127.0.0.1:8000"


def req(method: str, path: str, body=None, token: str | None = None):
    data = json.dumps(body).encode() if body is not None else None
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    r = urllib.request.Request(BASE + path, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(r, timeout=10) as resp:
            raw = resp.read().decode()
            return resp.status, json.loads(raw) if raw else None
    except urllib.error.HTTPError as e:
        raw = e.read().decode()
        return e.code, json.loads(raw) if raw else None


def main():
    st, h = req("GET", "/api/health")
    assert st == 200 and h["status"] == "ok", (st, h)
    print("HEALTH:", st, h)

    st, cats = req("GET", "/api/categories")
    assert st == 200 and len(cats) == 8, (st, len(cats))
    print("CATEGORIES:", st, len(cats))

    st, prods = req("GET", "/api/products")
    assert st == 200 and len(prods) == 26, (st, len(prods))
    print("PRODUCTS:", st, len(prods))

    st, search = req("GET", "/api/products?q=Avocado")
    assert st == 200 and len(search) == 1 and search[0]["name"] == "Hass Avocados"
    print("SEARCH Avocado:", st, search[0]["name"])

    st, cust = req(
        "POST",
        "/api/auth/login",
        {"email": "maya@grovia.app", "password": "Customer@123"},
    )
    assert st == 200 and "access_token" in cust, (st, cust)
    cust_tok = cust["access_token"]
    print("CUSTOMER LOGIN:", st)

    st, _ = req("GET", "/api/admin/dashboard", token=cust_tok)
    assert st == 403, st
    print("CUSTOMER BLOCKED ON ADMIN:", st)

    target = prods[0]
    orig_stock = target["stock_quantity"]
    st, merged = req(
        "POST",
        "/api/cart/merge",
        {"items": [{"product_id": target["id"], "quantity": 2}]},
        token=cust_tok,
    )
    assert st == 200 and merged["total_items"] >= 2, (st, merged)
    print("CART MERGE:", st, merged["total_items"])

    st, ord_res = req(
        "POST",
        "/api/orders",
        {"customer_name": "Maya Patel", "customer_phone": "+1 415 890 2314"},
        token=cust_tok,
    )
    assert st == 201 and ord_res["status"] == "Pending", (st, ord_res)
    print("ORDER PLACED:", st, ord_res["order_number"], "total:", ord_res["total_amount"])

    st, after = req("GET", f"/api/products/{target['id']}")
    assert after["stock_quantity"] == orig_stock - 2
    print("STOCK DECREMENTED:", orig_stock, "->", after["stock_quantity"])

    st, canc = req("POST", f"/api/orders/{ord_res['id']}/cancel", {}, token=cust_tok)
    assert st == 200 and canc["status"] == "Cancelled", (st, canc)
    st, restored = req("GET", f"/api/products/{target['id']}")
    assert restored["stock_quantity"] == orig_stock
    print("ORDER CANCELLED & STOCK RESTORED:", restored["stock_quantity"])

    st, adm = req(
        "POST",
        "/api/auth/admin/login",
        {"email": settings.SEED_ADMIN_EMAIL, "password": settings.SEED_ADMIN_PASSWORD},
    )
    assert st == 200 and "access_token" in adm, (st, adm)
    adm_tok = adm["access_token"]
    print("ADMIN LOGIN:", st)

    st, dash = req("GET", "/api/admin/dashboard", token=adm_tok)
    assert st == 200 and dash["total_products"] == 26 and dash["total_categories"] == 8
    print(
        "ADMIN DASHBOARD:",
        st,
        "products=",
        dash["total_products"],
        "categories=",
        dash["total_categories"],
        "orders=",
        dash["total_orders"],
    )
    print("LIVE MYSQL API VERIFICATION PASSED")


if __name__ == "__main__":
    main()
