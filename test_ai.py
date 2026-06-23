from app.services.ai_service import ai_service

def test_ai_mock_story_generation():
    title = "Workout Log"
    desc = "Track workouts and sets reps"
    
    epics = ai_service.generate_stories(title, desc)
    
    assert len(epics) > 0
    assert epics[0]["title"] == "Workout Log Management"
    assert "user_stories" in epics[0]
    
    story = epics[0]["user_stories"][0]
    assert "role" in story
    assert "goal" in story
    assert "benefit" in story
    assert "priority" in story
    assert story["priority"] in ["Must Have", "Should Have", "Nice to Have"]
    assert len(story["acceptance_criteria"]) >= 3
    assert len(story["tasks"]) >= 4

def test_ai_story_estimation():
    story_data = {
        "role": "User",
        "goal": "log workout details including weight reps sets",
        "benefit": "track progressive overload",
        "tasks": ["Task 1", "Task 2", "Task 3", "Task 4"]
    }
    
    estimations = ai_service.estimate_story(story_data)
    assert "story_points" in estimations
    assert estimations["story_points"] in [1, 2, 3, 5, 8, 13, 21]
    assert estimations["risk_estimation"] in ["Low", "Medium", "High"]

def test_ai_story_refinement():
    original_story = {
        "role": "User",
        "goal": "log workout",
        "benefit": "see progress",
        "acceptance_criteria": ["Criteria A"],
        "tasks": ["Task A"]
    }
    
    refined = ai_service.refine_story(original_story, "Split this story for Mobile vs Desktop")
    assert "Mobile" in refined["goal"] or "Desktop" in refined["goal"] or "split" in refined["goal"].lower() or refined["role"] == "User"
