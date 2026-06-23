from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.core.database import get_db
from app.repositories.repositories import ProjectRepository, AuditLogRepository
from app.schemas.schemas import Project, ProjectCreate
from app.models.models import Project as ProjectModel, User as UserModel, AuditLog
from app.api.deps import get_current_user

router = APIRouter()

@router.get("/", response_model=List[Project])
def read_projects(
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user)
):
    return ProjectRepository.get_all_by_owner(db, owner_id=current_user.id)

@router.post("/", response_model=Project)
def create_project(
    project_in: ProjectCreate,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user)
):
    project = ProjectModel(
        name=project_in.name,
        description=project_in.description,
        owner_id=current_user.id
    )
    new_project = ProjectRepository.create(db, project)
    
    # Audit log
    AuditLogRepository.create(db, AuditLog(
        user_id=current_user.id,
        action="CREATE_PROJECT",
        details=f"Created project: {new_project.name} (ID: {new_project.id})"
    ))
    return new_project

@router.get("/{project_id}", response_model=Project)
def read_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user)
):
    project = ProjectRepository.get_by_id(db, project_id=project_id)
    if not project or project.owner_id != current_user.id:
        raise HTTPException(status_code=404, detail="Project not found")
    return project

@router.delete("/{project_id}")
def delete_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user)
):
    project = ProjectRepository.get_by_id(db, project_id=project_id)
    if not project or project.owner_id != current_user.id:
        raise HTTPException(status_code=404, detail="Project not found")
    
    ProjectRepository.delete(db, project)
    
    AuditLogRepository.create(db, AuditLog(
        user_id=current_user.id,
        action="DELETE_PROJECT",
        details=f"Deleted project: {project.name} (ID: {project_id})"
    ))
    return {"status": "success", "message": "Project deleted successfully"}
