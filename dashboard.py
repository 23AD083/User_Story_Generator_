from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.repositories.repositories import ProjectRepository, RequirementRepository, UserStoryRepository
from app.models.models import User as UserModel, Task as TaskModel
from app.schemas.schemas import DashboardStats
from app.api.deps import get_current_user

router = APIRouter()

@router.get("/", response_model=DashboardStats)
def get_dashboard_statistics(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user)
):
    project = ProjectRepository.get_by_id(db, project_id=project_id)
    if not project or project.owner_id != current_user.id:
        raise HTTPException(status_code=404, detail="Project not found")

    requirements = RequirementRepository.get_all_by_project(db, project_id=project_id)
    stories = UserStoryRepository.get_all_by_project(db, project_id=project_id)
    
    # Calculate completed stories: where all tasks are completed (if tasks exist) or just a subset
    completed_stories_count = 0
    total_velocity = 0
    priority_counts = {"Must Have": 0, "Should Have": 0, "Nice to Have": 0}
    
    for story in stories:
        # Group by priority
        p_val = story.priority if story.priority in priority_counts else "Should Have"
        priority_counts[p_val] += 1
        
        # Check tasks completion
        tasks = story.tasks
        if tasks and all(t.status == "Done" for t in tasks):
            completed_stories_count += 1
            total_velocity += (story.story_points or 0)
            
    # Simple default velocity if database is brand new
    sprint_velocity = total_velocity if total_velocity > 0 else 13
    
    # Sprint progress mockup
    sprint_progress = [
        {"name": "Sprint 1", "capacity": 20, "allocated": min(18, total_velocity)},
        {"name": "Sprint 2 (Current)", "capacity": 20, "allocated": min(15, total_velocity // 2 + 5)}
    ]

    return {
        "total_requirements": len(requirements),
        "generated_stories": len(stories),
        "completed_stories": completed_stories_count,
        "sprint_velocity": sprint_velocity,
        "stories_by_priority": priority_counts,
        "sprint_progress": sprint_progress
    }
