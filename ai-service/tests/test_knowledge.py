from src.knowledge import build_documents

SAMPLE = {
    "menus": [
        {"id": "m1", "name": "Bakmi Asin/Manis", "description": "Bakmi gurih", "price": 35000,
         "category": "Makanan", "variants": [{"name": "Pedas", "extra_price": 2000}],
         "is_featured": True, "is_available": True},
        {"id": "m2", "name": "Menu Habis", "description": "x", "price": 10000,
         "category": "Makanan", "variants": [], "is_featured": False, "is_available": False},
    ],
    "bestsellers": [{"name": "Bakmi Asin/Manis", "category": "Makanan", "total_sold": 12}],
    "events": [{"id": "e1", "title": "Live Music Night", "description": "Akustik",
                "event_date": "2026-12-12T12:00:00+00:00", "location": "Himar Coffee",
                "is_published": True}],
}


def test_dokumen():
    docs = build_documents(SAMPLE)
    ids = {d["id"] for d in docs}
    assert "produk-m1" in ids and not any(d["judul"] == "Menu Habis" for d in docs)
    assert any("Rp35.000" in d["teks"] for d in docs)
    assert any("12 Desember 2026, 19.00 WIB" in d["teks"] for d in docs if d["jenis"] == "event")
    assert {"produk", "kategori", "bestseller", "event", "kedai"} <= {d["jenis"] for d in docs}


def test_tanpa_backend():
    docs = build_documents({"menus": [], "bestsellers": [], "events": []})
    assert {d["jenis"] for d in docs} == {"kedai"}


def test_unggulan_bukan_signature():
    teks = [d["teks"] for d in build_documents(SAMPLE) if d["id"] == "produk-m1"][0]
    assert "unggulan Himar Coffee" in teks and "Signature" not in teks


MENU_CAMPUR = {"menus": [
    {"id": 1, "name": "Americano", "price": 16000, "category": "Coffee Based", "description": "Espresso dan air."},
    {"id": 2, "name": "Brown Peach", "price": 25000, "category": "Mocktail Coffee", "description": "Double Shot Espresso dipadukan dengan Peach."},
    {"id": 3, "name": "Matcha Milky", "price": 23000, "category": "Milky Based", "description": "Matcha dan susu."},
    {"id": 4, "name": "Lychee Tea", "price": 16000, "category": "Tea Based", "description": "Black tea dan lychee."},
    {"id": 5, "name": "Virgin Mojito", "price": 25000, "category": "Mixed Drink", "description": "Soda, lemon, mint."},
    {"id": 6, "name": "Nasi Goreng Himar", "price": 30000, "category": "Main Course", "description": "Nasi goreng."},
    {"id": 7, "name": "French Fries", "price": 18000, "category": "Light Bites", "description": "Kentang goreng."},
    {"id": 8, "name": "Telur", "price": 5000, "category": "Additional", "description": "Tambahan telur."},
    {"id": 9, "name": "Es Habis", "price": 9000, "category": "Tea Based", "description": "x", "is_available": False},
], "bestsellers": [], "events": []}


def _grup(docs, id_):
    return next(d for d in docs if d["id"] == id_)


def test_grup_non_kopi_dari_database():
    docs = build_documents(MENU_CAMPUR)
    t = _grup(docs, "grup-minuman-non-kopi")["teks"]
    for n in ("Matcha Milky", "Lychee Tea", "Virgin Mojito"):
        assert n in t
    # berbahan espresso walau namanya tidak menyebut kopi, makanan, tambahan, dan menu habis tidak ikut
    for n in ("Americano", "Brown Peach", "Nasi Goreng Himar", "Telur", "Es Habis"):
        assert n not in t


def test_grup_kopi_dan_makanan():
    docs = build_documents(MENU_CAMPUR)
    kopi = _grup(docs, "grup-minuman-kopi")["teks"]
    assert "Americano" in kopi and "Brown Peach" in kopi and "Matcha Milky" not in kopi
    makan = _grup(docs, "grup-makanan")["teks"]
    assert "Nasi Goreng Himar" in makan and "French Fries" in makan
    assert "Telur" not in makan and "Americano" not in makan


def test_grup_tidak_dibuat_bila_kosong():
    docs = build_documents({"menus": [MENU_CAMPUR["menus"][0]], "bestsellers": [], "events": []})
    ids = {d["id"] for d in docs}
    assert "grup-minuman-kopi" in ids and "grup-minuman-non-kopi" not in ids and "grup-makanan" not in ids
