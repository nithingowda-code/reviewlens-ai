from pathlib import Path
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_endpoint():
    resp = client.get("/api/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["device"] in {"cpu", "mps", "cuda"}
    assert data["model_mode"] in {"zero-shot", "fine-tuned"}


def test_metrics_endpoint():
    resp = client.get("/api/metrics")
    assert resp.status_code == 200
    data = resp.json()
    assert 0.0 <= data["accuracy"] <= 1.0
    assert 0.0 <= data["macro_f1"] <= 1.0
    assert len(data["labels"]) == len(data["confusion_matrix"])
    assert len(data["per_class"]) == len(data["labels"])


def test_sample_endpoint():
    resp = client.get("/api/sample")
    assert resp.status_code == 200
    data = resp.json()
    assert len(data["products"]) >= 3
    assert len(data["reviews"]) >= 3


def test_analyze_product_multiple_inputs():
    cases = [
        ("Sony WH-1000XM5 Wireless Headphones", "Noise canceling over-ear Bluetooth headphones.", {"Electronics"}, "Sony"),
        ("Instant Pot Duo 7-in-1 Pressure Cooker", "Stainless steel kitchen pressure cooker, slow cooker, and rice cooker for home meals.", {"Home & Kitchen"}, "Instant Pot"),
        ("CeraVe Foaming Facial Cleanser", "Daily face wash with ceramides and hyaluronic acid for oily skin.", {"Beauty", "Health"}, "CeraVe"),
        ("Nike Pegasus 40 Running Shoes", "Responsive React foam road running sneakers for marathon training.", {"Sports", "Clothing"}, "Nike"),
        ("Atomic Habits Hardcover Book", "Bestselling book on building good habits and breaking bad ones.", {"Books"}, "Generic"),
    ]
    for title, desc, expected_cats, expected_brand in cases:
        resp = client.post("/api/analyze/product", json={"title": title, "description": desc})
        assert resp.status_code == 200
        data = resp.json()
        assert data["category"]["label"] in expected_cats
        assert data["category"]["confidence"] > 0.0
        assert len(data["category"]["top5"]) > 0
        if expected_brand != "Generic":
            assert data["brand"]["label"] == expected_brand
        assert len(data["explanation"]) > 0
        assert "buyer_insights" in data
        assert 0 <= data["buyer_insights"]["clarity_score"] <= 100
        assert data["latency_ms"] > 0


def test_analyze_product_empty_validation():
    resp = client.post("/api/analyze/product", json={"title": "   ", "description": "test"})
    assert resp.status_code == 422


def test_analyze_review_sentiments_and_aspects():
    pos = client.post(
        "/api/analyze/review",
        json={
            "text": "Absolutely love this! The build quality is solid, great price, and delivery was super fast."
        },
    )
    assert pos.status_code == 200
    pos_data = pos.json()
    assert pos_data["sentiment"] == "Positive"
    assert pos_data["stars"] >= 4
    assert len(pos_data["star_probs"]) == 5
    assert len(pos_data["explanation"]) > 0
    assert len(pos_data["attention_explanation"]) > 0
    assert len(pos_data["emotions"]) > 0
    assert pos_data["helpfulness"]["score"] >= 50
    assert any(a["aspect"] in {"quality", "price", "delivery"} for a in pos_data["aspects"])

    neg = client.post(
        "/api/analyze/review",
        json={
            "text": "Terrible quality. Stopped working after two days, packaging was crushed, and customer support never replied."
        },
    )
    assert neg.status_code == 200
    neg_data = neg.json()
    assert neg_data["sentiment"] == "Negative"
    assert neg_data["stars"] <= 2
    assert neg_data["buy_recommendation"]["verdict"] == "Not Recommended to Buy"

    # Multilingual / non-English check (nlptown is multilingual!)
    es = client.post(
        "/api/analyze/review",
        json={"text": "Excelente producto, muy buena calidad y envío rápido."},
    )
    assert es.status_code == 200
    assert es.json()["sentiment"] in {"Positive", "Neutral", "Negative"}


def test_analyze_review_empty_validation():
    resp = client.post("/api/analyze/review", json={"text": ""})
    assert resp.status_code == 422


def test_batch_upload_and_error_cases():
    csv_bytes = (
        b"title,description,review\n"
        b"Sony Earbuds,Wireless Bluetooth earbuds,Amazing sound quality and fast delivery!\n"
        b"Instant Pot Cooker,Electric pressure cooker,Arrived damaged and feels cheap.\n"
    )
    resp = client.post(
        "/api/analyze/batch",
        files={"file": ("test.csv", csv_bytes, "text/csv")},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["summary"]["processed_rows"] == 2
    assert len(data["rows"]) == 2
    assert len(data["summary"]["category_distribution"]) >= 1

    # Invalid extension
    bad_ext = client.post(
        "/api/analyze/batch",
        files={"file": ("notes.txt", b"hello", "text/plain")},
    )
    assert bad_ext.status_code == 400

    # Missing recognized columns
    bad_cols = client.post(
        "/api/analyze/batch",
        files={"file": ("wrong.csv", b"col_a,col_b\n1,2\n", "text/csv")},
    )
    assert bad_cols.status_code == 400
