from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.database import get_db
from app.repositories.repositories import (
    UserStoryRepository, EpicRepository, RequirementRepository,
    ProjectRepository, AcceptanceCriteriaRepository, TaskRepository,
    CommentRepository, AuditLogRepository
)
from app.schemas.schemas import (
    UserStory, UserStoryCreate, UserStoryBase, Epic, Comment, CommentCreate,
    RefinementRequest, RefineStoryResponse, Task, TaskCreate,
    AcceptanceCriteria, AcceptanceCriteriaCreate
)
from app.models.models import (
    UserStory as StoryModel, Epic as EpicModel, Comment as CommentModel,
    Task as TaskModel, AcceptanceCriteria as ACModel, User as UserModel, AuditLog
)
from app.api.deps import get_current_user
from app.services.ai_service import ai_service
from app.tasks import process_requirement_task

router = APIRouter()

# --- EPICS ---
@router.get("/epics", response_model=List[Epic])
def get_epics(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user)
):
    project = ProjectRepository.get_by_id(db, project_id=project_id)
    if not project or project.owner_id != current_user.id:
        raise HTTPException(status_code=404, detail="Project not found")
    return EpicRepository.get_all_by_project(db, project_id=project_id)


# --- STORIES ---
@router.get("/", response_model=List[UserStory])
def get_stories(
    project_id: int,
    epic_id: Optional[int] = None,
    requirement_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user)
):
    project = ProjectRepository.get_by_id(db, project_id=project_id)
    if not project or project.owner_id != current_user.id:
        raise HTTPException(status_code=404, detail="Project not found")
        
    if requirement_id:
        return UserStoryRepository.get_all_by_requirement(db, req_id=requirement_id)
        
    stories = UserStoryRepository.get_all_by_project(db, project_id=project_id)
    if epic_id:
        stories = [s for s in stories if s.epic_id == epic_id]
    return stories

from app.core.config import settings

@router.post("/generate-stories")
def generate_stories_endpoint(
    requirement_id: int,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user)
):
    # Validate requirement
    req = RequirementRepository.get_by_id(db, req_id=requirement_id)
    if not req:
        raise HTTPException(status_code=404, detail="Requirement not found")
        
    project = ProjectRepository.get_by_id(db, project_id=req.project_id)
    if not project or project.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Forbidden")

    # Queue background Celery task or run synchronously if in local eager mode
    if settings.CELERY_TASK_ALWAYS_EAGER:
        process_requirement_task(requirement_id)
        task_id = "eager-sync-task"
    else:
        task = process_requirement_task.delay(requirement_id)
        task_id = task.id
    
    AuditLogRepository.create(db, AuditLog(
        user_id=current_user.id,
        action="TRIGGER_AI_GENERATION",
        details=f"Queued story generation for requirement: {req.title} (ID: {requirement_id})"
    ))
    
    return {"status": "processing", "task_id": task_id}

@router.post("/refine-story", response_model=UserStory)
def refine_story_endpoint(
    ref_req: RefinementRequest,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user)
):
    story = UserStoryRepository.get_by_id(db, story_id=ref_req.story_id)
    if not story:
        raise HTTPException(status_code=404, detail="Story not found")

    # Call AI refinement
    original_dict = {
        "role": story.role,
        "goal": story.goal,
        "benefit": story.benefit,
        "priority": story.priority,
        "story_points": story.story_points,
        "effort_estimation": story.effort_estimation,
        "risk_estimation": story.risk_estimation,
        "acceptance_criteria": [ac.criteria for ac in story.acceptance_criteria],
        "tasks": [t.description for t in story.tasks]
    }
    
    refined_data = ai_service.refine_story(original_dict, ref_req.feedback)

    # Update story properties
    story.role = refined_data.get("role", story.role)
    story.goal = refined_data.get("goal", story.goal)
    story.benefit = refined_data.get("benefit", story.benefit)
    story.priority = refined_data.get("priority", story.priority)
    story.story_points = refined_data.get("story_points", story.story_points)
    story.effort_estimation = refined_data.get("effort_estimation", story.effort_estimation)
    story.risk_estimation = refined_data.get("risk_estimation", story.risk_estimation)
    
    # Refresh criteria and tasks
    AcceptanceCriteriaRepository.delete_by_story(db, story_id=story.id)
    TaskRepository.delete_by_story(db, story_id=story.id)

    for ac_text in refined_data.get("acceptance_criteria", []):
        ACModel(story_id=story.id, criteria=ac_text)
        AcceptanceCriteriaRepository.create(db, ACModel(story_id=story.id, criteria=ac_text))

    for t_text in refined_data.get("tasks", []):
        TaskRepository.create(db, TaskModel(story_id=story.id, description=t_text, status="Todo"))

    updated_story = UserStoryRepository.update(db, story)

    AuditLogRepository.create(db, AuditLog(
        user_id=current_user.id,
        action="REFINE_STORY",
        details=f"Refined Story ID {story.id}. Feedback: {ref_req.feedback}"
    ))

    return updated_story

@router.post("/estimate-story", response_model=UserStory)
def estimate_story_endpoint(
    story_id: int,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user)
):
    story = UserStoryRepository.get_by_id(db, story_id=story_id)
    if not story:
        raise HTTPException(status_code=404, detail="Story not found")

    story_dict = {
        "role": story.role,
        "goal": story.goal,
        "benefit": story.benefit,
        "tasks": [t.description for t in story.tasks]
    }
    estimations = ai_service.estimate_story(story_dict)
    
    story.story_points = estimations.get("story_points")
    story.effort_estimation = estimations.get("effort_estimation")
    story.risk_estimation = estimations.get("risk_estimation")
    
    return UserStoryRepository.update(db, story)

@router.post("/generate-tasks", response_model=List[Task])
def generate_tasks_endpoint(
    story_id: int,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user)
):
    story = UserStoryRepository.get_by_id(db, story_id=story_id)
    if not story:
        raise HTTPException(status_code=404, detail="Story not found")

    # Simple heuristic task generator
    generated_tasks = [
        f"Design structural API payload for {story.goal[:40]}",
        f"Implement database schemas and migration queries",
        f"Build functional React client component",
        f"Perform edge-case functional test suites",
        f"Verify access restrictions and visual alignment"
    ]
    
    # Save tasks
    TaskRepository.delete_by_story(db, story_id=story.id)
    db_tasks = []
    for t_desc in generated_tasks:
        db_tasks.append(TaskRepository.create(db, TaskModel(story_id=story.id, description=t_desc, status="Todo")))
        
    return db_tasks


# --- STORY MANAGEMENT (CRUD) ---
@router.put("/{story_id}", response_model=UserStory)
def update_story(
    story_id: int,
    story_in: UserStoryBase,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user)
):
    story = UserStoryRepository.get_by_id(db, story_id=story_id)
    if not story:
        raise HTTPException(status_code=404, detail="Story not found")
        
    story.role = story_in.role
    story.goal = story_in.goal
    story.benefit = story_in.benefit
    story.priority = story_in.priority
    story.story_points = story_in.story_points
    story.effort_estimation = story_in.effort_estimation
    story.risk_estimation = story_in.risk_estimation
    
    return UserStoryRepository.update(db, story)

@router.delete("/{story_id}")
def delete_story(
    story_id: int,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user)
):
    story = UserStoryRepository.get_by_id(db, story_id=story_id)
    if not story:
        raise HTTPException(status_code=404, detail="Story not found")
        
    UserStoryRepository.delete(db, story)
    return {"status": "success", "message": "User story deleted successfully"}


# --- COMMENTS ---
@router.post("/comments", response_model=Comment)
def create_comment(
    comment_in: CommentCreate,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user)
):
    comment = CommentModel(
        story_id=comment_in.story_id,
        author_id=current_user.id,
        text=comment_in.text
    )
    new_comment = CommentRepository.create(db, comment)
    new_comment.author = current_user
    return new_comment


# --- TASK STATUS TOGGLE ---
@router.put("/tasks/{task_id}", response_model=Task)
def update_task_status(
    task_id: int,
    status: str,  # Todo, In Progress, Done
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user)
):
    task = db.query(TaskModel).filter(TaskModel.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
        
    task.status = status
    db.commit()
    db.refresh(task)
    return task
