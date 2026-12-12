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
