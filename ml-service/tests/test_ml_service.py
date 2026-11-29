from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_health_endpoint():
    resp = client.get("/api/v1/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["modelVersion"] == "sklearn-logreg-hybrid-v1"
    assert len(data["features"]) == 7
    assert data["validationSamples"] > 0


def test_recommend_ranks_strong_skill_and_nearby_job_higher():
    payload = {
        "candidate": {
            "skills": ["React Native", "JavaScript", "Expo"],
            "experience_years": 2,
            "education": "B.Tech",
            "expected_salary_min": 25000,
            "preferred_categories": ["job"],
        },
        "opportunities": [
            {
                "id": "weak-far",
                "title": "Dairy Equipment Operator",
                "category": "gig",
                "city": "Amritsar",
                "skills": ["Mechanics"],
                "distanceKm": 195.0,
                "min_experience_years": 4,
                "salary_max": 18000,
            },
            {
                "id": "strong-near",
                "title": "React Native Mobile Developer",
                "category": "job",
                "city": "Mohali",
                "skills": ["React Native", "JavaScript"],
                "distanceKm": 2.4,
                "min_experience_years": 1,
                "salary_max": 42000,
            },
        ],
    }

    resp = client.post("/api/v1/recommend", json=payload)
    assert resp.status_code == 200
    body = resp.json()
    assert body["modelVersion"] == "sklearn-logreg-hybrid-v1"
    assert len(body["ranked"]) == 2
    assert body["ranked"][0]["id"] == "strong-near"
    assert body["ranked"][0]["totalScore"] > body["ranked"][1]["totalScore"]
    assert body["ranked"][0]["mlProbability"] > body["ranked"][1]["mlProbability"]
    assert "React Native" in body["ranked"][0]["matchedSkills"]


def test_evaluate_offline_benchmark_and_custom_samples():
    bench = client.post("/api/v1/evaluate", json={"k": 5})
    assert bench.status_code == 200
    bdata = bench.json()
    assert bdata["isOfflineBenchmark"] is True
    assert 0.5 <= bdata["rocAuc"] <= 1.0
    assert 0.0 <= bdata["ndcgAtK"] <= 1.0
    assert 0.0 <= bdata["precisionAtK"] <= 1.0

    custom = client.post(
        "/api/v1/evaluate",
        json={
            "k": 2,
            "samples": [
                {"relevant": 1, "predicted_score": 0.92},
                {"relevant": 1, "predicted_score": 0.85},
                {"relevant": 0, "predicted_score": 0.2},
            ],
        },
    )
    assert custom.status_code == 200
    cdata = custom.json()
    assert cdata["isOfflineBenchmark"] is False
    assert cdata["precisionAtK"] == 1.0
    assert cdata["ndcgAtK"] == 1.0


def test_analytics_demand_endpoint():
    resp = client.post(
        "/api/v1/analytics/demand",
        json={
            "opportunities": [
                {"id": "1", "city": "Mohali", "category": "job", "skills": ["React Native", "SQL"]},
                {"id": "2", "city": "Mohali", "category": "job", "skills": ["React Native"]},
                {"id": "3", "city": "Ludhiana", "category": "skill", "skills": ["CNC Machining"]},
            ]
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["totalOpportunities"] == 3
    assert data["topSkills"][0]["skill"] == "React Native"
    assert data["topSkills"][0]["count"] == 2
