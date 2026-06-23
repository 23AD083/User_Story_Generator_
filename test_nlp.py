from app.services.nlp_service import nlp_service

def test_nlp_processing_functional():
    text = "Build a fitness application where users can track daily workouts, log meal plans, and view progress report charts so that they can achieve their fitness goals."
    data = nlp_service.process_text(text)
    
    assert "actors" in data
    assert "features" in data
    assert "benefits" in data
    assert "keywords" in data
    assert data["classification"] == "Functional"
    
    # Check that it extracted the actors and features
    assert any(actor.lower() == "user" or actor.lower() == "users" for actor in data["actors"])
    assert len(data["features"]) > 0
    assert len(data["keywords"]) > 0

def test_nlp_processing_non_functional():
    text = "The application must be highly secure and scale to support 10000 concurrent requests with low latency latency."
    data = nlp_service.process_text(text)
    
    assert data["classification"] == "Non-Functional"
    assert any(c in data["constraints"] for c in data["constraints"])
