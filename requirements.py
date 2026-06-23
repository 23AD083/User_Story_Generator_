from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.database import get_db
from app.repositories.repositories import RequirementRepository, ProjectRepository, AuditLogRepository
from app.schemas.schemas import Requirement
from app.models.models import Requirement as RequirementModel, User as UserModel, AuditLog
from app.api.deps import get_current_user
from app.services.storage_service import storage_service

router = APIRouter()

@router.get("/project/{project_id}", response_model=List[Requirement])
def read_requirements(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user)
):
    # Verify project ownership
    project = ProjectRepository.get_by_id(db, project_id=project_id)
    if not project or project.owner_id != current_user.id:
        raise HTTPException(status_code=404, detail="Project not found")
        
    return RequirementRepository.get_all_by_project(db, project_id=project_id)

@router.post("/", response_model=Requirement)
def create_requirement(
    project_id: int = Form(...),
    title: str = Form(...),
    description: str = Form(...),
    file: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user)
):
    project = ProjectRepository.get_by_id(db, project_id=project_id)
    if not project or project.owner_id != current_user.id:
        raise HTTPException(status_code=404, detail="Project not found")
    
    file_url = None
    processed_desc = description
    
    # Process document upload
    if file:
        file_url = storage_service.save_file(file)
        extracted_text = storage_service.extract_text(file_url)
        if extracted_text:
            processed_desc = f"{description}\n\n[Uploaded Document Content]:\n{extracted_text}"

    requirement = RequirementModel(
        title=title,
        description=processed_desc,
        project_id=project_id,
        creator_id=current_user.id,
        status="Draft",
        file_url=file_url
    )
    new_req = RequirementRepository.create(db, requirement)

    AuditLogRepository.create(db, AuditLog(
        user_id=current_user.id,
        action="CREATE_REQUIREMENT",
        details=f"Created requirement: {new_req.title} (ID: {new_req.id}) under Project: {project.name}"
    ))

    return new_req

@router.delete("/{req_id}")
def delete_requirement(
    req_id: int,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user)
):
    req = RequirementRepository.get_by_id(db, req_id=req_id)
    if not req:
        raise HTTPException(status_code=404, detail="Requirement not found")
        
    # Verify owner
    project = ProjectRepository.get_by_id(db, project_id=req.project_id)
    if not project or project.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Forbidden")

    RequirementRepository.delete(db, req)
    
    AuditLogRepository.create(db, AuditLog(
        user_id=current_user.id,
        action="DELETE_REQUIREMENT",
        details=f"Deleted requirement ID: {req_id}"
    ))
    return {"status": "success", "message": "Requirement deleted successfully"}
